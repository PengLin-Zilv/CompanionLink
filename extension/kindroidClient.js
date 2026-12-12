// Kindroid history through its documented, read-only endpoint, with the participant's
// own API key. Facts from the 2026-09-30 live checks: the cursor is strictly after
// and accepts any value, timestamps are integer epoch milliseconds, and messages
// come oldest first.

import { ExportError } from "./errors.js";

const ENDPOINT = "https://api.kindroid.ai/v1/get-chat-messages";
const PAGE_SIZE = 100;
// Live check, October 13, 2026: one response took 25.4 s.
const RESPONSE_TIMEOUT_MS = 60000;
// Rejects a timestamp in seconds, which would otherwise read as 1970.
const EARLIEST_PLAUSIBLE_MS = Date.UTC(2020, 0, 1);
// Kindroid allows 10 requests per 30 s per account and sends no Retry-After. We use 9,
// leaving one for the participant's other apps or a request counted twice.
const REQUESTS_PER_WINDOW = 9;
const WINDOW_MS = 31000;

// Paces requests made one at a time: each waits until the request nine back ended over
// 31 s ago. The server counts a request somewhere between its send and its end, so
// anchoring on the end keeps any 30 s at the server to nine of ours, however slow a
// response is. Every request ends here, whatever its outcome.
export function createPacer({
  now = () => performance.now(),
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
} = {}) {
  const ends = [];
  return {
    async run(task, onWait) {
      let waitMs;
      while (ends.length === REQUESTS_PER_WINDOW && (waitMs = ends[0] + WINDOW_MS - now()) > 0) {
        onWait(waitMs);
        await sleep(waitMs);
      }
      try {
        return await task();
      } finally {
        ends.push(now());
        if (ends.length > REQUESTS_PER_WINDOW) ends.shift();
      }
    },
    // After a 429 the window is full, whatever we counted.
    markFull() {
      ends.splice(0, ends.length, ...Array(REQUESTS_PER_WINDOW).fill(now()));
    }
  };
}

// One pacer for the page, so a hand retry in the same popup shares the window.
const pagePacer = createPacer();

// Only a one-to-one chat page: https://kindroid.ai/v2/chat/<ai_id>.
// Group (/v2/chat/group/...), room and V1 pages do not match.
export function parseKindroidChatUrl(url) {
  try {
    const { protocol, hostname, pathname } = new URL(url);
    if (protocol !== "https:" || hostname !== "kindroid.ai") return null;
    const match = /^\/v2\/chat\/([A-Za-z0-9_-]+)\/?$/.exec(pathname);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

// Returns the chat's in-window messages as records for recordsToRows, newest first.
export async function exportKindroidHistory({
  apiKey,
  aiId,
  studyWindow,
  onProgress = () => {},
  onWait = () => {},
  fetchImpl = globalThis.fetch,
  pageSize = PAGE_SIZE,
  pacer = pagePacer
}) {
  // Every request goes through the pacer, and its timeout starts only after the wait.
  const request = async (params) => {
    try {
      return await pacer.run(() => requestPage(fetchImpl, apiKey, { ai_id: aiId, ...params }), onWait);
    } catch (error) {
      if (error.status === 429) pacer.markFull();
      throw error;
    }
  };

  // An unknown ai_id returns HTTP 200 with no messages, so first check the chat
  // has any message at all. This also rejects a bad key before paging.
  const first = await request({ limit: 1 });
  if (first.messages.length === 0) {
    throw new ExportError("KIN-EMPTY");
  }
  // Validate here too: if the unit ever changed, the window walk would silently
  // return nothing, because the server compares the cursor in its own unit.
  const companionName = readCompanionName(validateMessage(first.messages[0]));

  const records = [];
  const seenIds = new Set();
  let previousMs = -Infinity;
  // The cursor is strictly after, so startMs - 1 includes a message at startMs.
  let cursor = studyWindow.startMs - 1;

  while (true) {
    const page = await request({ limit: pageSize, start_after_timestamp: cursor });
    let freshCount = 0;
    let reachedEnd = false;
    let lastMs = cursor;

    for (const raw of page.messages) {
      const message = validateMessage(raw);
      lastMs = message.timestamp;
      if (seenIds.has(message.id)) continue;
      seenIds.add(message.id);
      freshCount += 1;

      if (message.timestamp < previousMs) {
        throw new ExportError("KIN-ORDER");
      }
      previousMs = message.timestamp;
      if (message.timestamp >= studyWindow.endMs) {
        reachedEnd = true;
        break;
      }
      if (message.timestamp < studyWindow.startMs) {
        throw new ExportError("KIN-BEFORE-FROM");
      }
      records.push(toRecord(message));
    }

    onProgress(records.length);
    if (reachedEnd || !page.hasMore) break;
    if (freshCount === 0) {
      throw new ExportError("KIN-REPEAT");
    }
    // Ask again from the page's last millisecond: a message sharing that exact
    // time cannot be skipped, and the repeat is dropped by its id.
    cursor = lastMs - 1;
  }

  return { records: records.reverse(), companionName };
}

async function requestPage(fetchImpl, apiKey, params) {
  const url = new URL(ENDPOINT);
  for (const [name, value] of Object.entries(params)) {
    url.searchParams.set(name, String(value));
  }

  let response;
  try {
    response = await fetchImpl(url, {
      headers: { Authorization: `Bearer ${apiKey}` },
      // Kindroid sends an ETag but no Cache-Control, so Chrome kept each page of chat
      // history in its disk cache and revalidated it (HTTP 304, live October 15).
      // no-store keeps chat text off disk and every page straight from Kindroid.
      cache: "no-store",
      signal: AbortSignal.timeout(RESPONSE_TIMEOUT_MS)
    });
  } catch (error) {
    throw new ExportError(error?.name === "TimeoutError" ? "KIN-TIMEOUT" : "KIN-NETWORK");
  }
  if (!response.ok) {
    throw new ExportError(statusCode(response.status), { status: response.status });
  }

  let body;
  try {
    body = JSON.parse(await response.text()); // served as text/plain
  } catch {
    throw new ExportError("KIN-JSON");
  }
  if (!Array.isArray(body?.messages) || typeof body?.pagination?.hasMore !== "boolean") {
    throw new ExportError("KIN-RESPONSE");
  }
  return { messages: body.messages, hasMore: body.pagination.hasMore };
}

function statusCode(status) {
  if (status === 401) return "KIN-401";
  if (status === 403) return "KIN-403";
  if (status === 400) return "KIN-400";
  // Either the 30-second or the daily limit; the status alone does not say which.
  if (status === 429) return "KIN-429";
  if (status >= 500) return "KIN-5XX";
  return "KIN-HTTP";
}

// The text may be absent (an image-only message) but never another type: a changed
// response format must fail, not export empty Text cells.
function validateMessage(raw) {
  const valid = raw &&
    typeof raw.id === "string" && raw.id.trim() !== "" &&
    Number.isInteger(raw.timestamp) && raw.timestamp >= EARLIEST_PLAUSIBLE_MS &&
    (raw.sender === "ai" || raw.sender === "user") &&
    (raw.message == null || typeof raw.message === "string");
  if (!valid) {
    throw new ExportError("KIN-MESSAGE");
  }
  return raw;
}

// From labels decided October 13, 2026; Reaction is N/A because the API returns no
// reactions (decided October 2). Text is kept as written, line breaks included.
function toRecord(message) {
  return {
    id: message.id,
    instantMs: message.timestamp,
    from: message.sender === "user" ? "Me" : "Kin",
    text: message.message ?? "",
    reaction: "N/A"
  };
}

function readCompanionName(message) {
  if (message?.sender !== "ai" || typeof message.display_name !== "string") return null;
  const name = message.display_name.trim();
  return name ? name.slice(0, 60) : null;
}
