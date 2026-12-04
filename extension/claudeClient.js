// The chat open in a claude.ai tab, through the site's own undocumented web API:
// re-test after site changes. Each request runs inside that tab, so the browser attaches
// the tab's sign-in; CompanionLink never reads it. Observed behaviour this relies on
// (October 2026): a chat is read through its organization, tree=True returns every
// branch and the visible branch's leaf, and the first message's parent is a fixed root id.

import { ExportError } from "./errors.js";

const ORIGIN = "https://claude.ai";
const DETAIL_QUERY = "?tree=True&rendering_mode=messages&render_all_tools=true";
const ROOT_ID = "00000000-0000-4000-8000-000000000000";
// A hung request fails loudly instead of spinning forever.
const RESPONSE_TIMEOUT_MS = 60000;
const FROM_LABELS = new Map([["human", "Me"], ["assistant", "Claude"]]);
// A failed request's code, by request and status. Status 0 is no response or a timeout;
// json is a page that is not JSON, down a 5xx, and other any other status. The two
// requests have their own codes, since a 401 for the chat, just after the organization
// list was read, points elsewhere than one for the list. A 403 or another 4xx for the
// chat is that organization saying no, so the search goes on.
const FAILURES = {
  orgs: {
    0: "CLA-ORGS-NETWORK", 401: "CLA-ORGS-401", 403: "CLA-ORGS-403", 429: "CLA-ORGS-429",
    json: "CLA-ORGS-JSON", down: "CLA-ORGS-5XX", other: "CLA-ORGS-HTTP"
  },
  chat: { 0: "CLA-NETWORK", 401: "CLA-401", 429: "CLA-429", json: "CLA-JSON", down: "CLA-5XX", other: "CLA-HTTP" }
};

// Only a chat page: https://claude.ai/chat/<uuid>. New-chat, project and share pages
// have no chat to export, and a strict id keeps a malformed path out of every request.
export function parseClaudeChatUrl(url) {
  try {
    const { protocol, hostname, pathname } = new URL(url);
    if (protocol !== "https:" || hostname !== "claude.ai") return null;
    const match = /^\/chat\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?$/i.exec(pathname);
    return match ? match[1].toLowerCase() : null;
  } catch {
    return null;
  }
}

// Returns the visible branch's in-window messages as records for recordsToRows, newest
// first. Only created_at decides what lands in the window, so only a changed time could
// turn into a silent header-only file: it is checked on every message of the branch.
// The other fields are checked in the window only, where they fill the cells; checking
// them on old messages would only let one odd historical message block the chat forever.
export async function exportClaudeConversation({
  tabId,
  conversationId,
  studyWindow,
  getJson = claudeTabFetcher(tabId)
}) {
  const records = [];
  for (const message of visibleBranch(await findConversation(getJson, conversationId))) {
    const instantMs = messageTime(message);
    if (studyWindow.startMs <= instantMs && instantMs < studyWindow.endMs) records.push(toRecord(message, instantMs));
  }
  return records;
}

// A login can hold several organizations (say, personal and university), and the chat
// lives in one of them. Each is asked in turn; any 4xx but 401 (signed out) and 429
// (slow down) is that organization saying no.
async function findConversation(getJson, conversationId) {
  const organizations = await getJson("/api/organizations", "orgs");
  if (!Array.isArray(organizations) || !organizations.every((organization) => typeof organization?.uuid === "string")) {
    throw new ExportError("CLA-ORGS");
  }
  // A signed-in login always has one.
  if (organizations.length === 0) throw new ExportError("CLA-ORGS-EMPTY");

  for (const { uuid } of organizations) {
    let conversation;
    try {
      conversation = await getJson(
        `/api/organizations/${encodeURIComponent(uuid)}/chat_conversations/${conversationId}${DETAIL_QUERY}`,
        "chat"
      );
    } catch (error) {
      if (error.status >= 400 && error.status < 500 && error.status !== 401 && error.status !== 429) continue;
      throw error;
    }
    if (conversation?.uuid !== conversationId || !Array.isArray(conversation.chat_messages)) {
      throw new ExportError("CLA-CHAT");
    }
    return conversation;
  }
  throw new ExportError("CLA-ORG");
}

// Edits and retries leave other branches; keep the one on screen. Walking back from its
// leaf gives it newest first, since a message is always created after its parent.
function visibleBranch({ chat_messages: messages, current_leaf_message_uuid: leaf }) {
  if (messages.length === 0) return [];
  if (typeof leaf !== "string") throw new ExportError("CLA-LEAF");
  // While Claude replies, the leaf still points at the previous reply and the
  // participant's newest message hangs below it, so the walk would drop it. A failed or
  // interrupted reply may leave the same shape, and the extension cannot tell the two
  // apart, so the text covers both.
  if (messages.some((message) => message?.parent_message_uuid === leaf)) {
    throw new ExportError("CLA-NOT-FINISHED");
  }

  const messagesById = new Map(messages.map((message) => [message?.uuid, message]));
  const branch = [];
  for (let id = leaf; id !== ROOT_ID; id = branch.at(-1).parent_message_uuid) {
    // A walk longer than the chat is a loop.
    if (!messagesById.get(id) || branch.length === messages.length) throw new ExportError("CLA-BRANCH");
    branch.push(messagesById.get(id));
  }
  return branch;
}

// Times must name their zone; without one, Date.parse would read local time. It keeps
// the millisecond of a microsecond time, so the result is an integer.
function messageTime({ created_at: createdAt }) {
  const instantMs = typeof createdAt === "string" && /(Z|[+-]\d{2}:\d{2})$/.test(createdAt)
    ? Date.parse(createdAt)
    : Number.NaN;
  if (!Number.isInteger(instantMs)) throw new ExportError("CLA-TIME");
  return instantMs;
}

function toRecord(message, instantMs) {
  const valid = typeof message.uuid === "string" && message.uuid !== "" &&
    FROM_LABELS.has(message.sender) &&
    Array.isArray(message.content) &&
    message.content.every((block) => block?.type !== "text" || typeof block.text === "string");
  if (!valid) throw new ExportError("CLA-MESSAGE");

  return {
    id: message.uuid,
    instantMs,
    from: FROM_LABELS.get(message.sender),
    text: messageText(message.content),
    reaction: "N/A"
  };
}

// Text blocks only, as written: tool calls and results, platform-injected and other
// blocks stay out. A cited answer splits one sentence across adjacent text blocks, so
// those join directly; text resuming after another block starts a new paragraph.
function messageText(content) {
  const runs = [""];
  for (const block of content) {
    if (block?.type === "text") runs[runs.length - 1] += block.text;
    else if (runs.at(-1) !== "") runs.push("");
  }
  return runs.filter((run) => run !== "").join("\n\n");
}

// Runs each request inside the claude.ai tab; request ("orgs" or "chat") picks the codes
// for a failure. Every failure carries a status for the organization search: the HTTP
// status, or 0 for no response, a timeout, a page that is not JSON (such as a check
// page) or no usable result.
export function claudeTabFetcher(tabId) {
  return async (path, request) => {
    const codes = FAILURES[request];
    let injection;
    try {
      [injection] = await chrome.scripting.executeScript({
        target: { tabId },
        func: getJsonInPage,
        args: [ORIGIN + path, RESPONSE_TIMEOUT_MS]
      });
    } catch {
      // Chrome could not run the function in the tab: no result, so CLA-TAB below.
    }

    const { status, body, notJson } = injection?.result ?? {};
    // No status: Chrome could not run the function, or it did not finish.
    if (!Number.isInteger(status)) throw new ExportError("CLA-TAB", { status: 0 });
    if (notJson) throw new ExportError(codes.json, { status: 0 });
    if (status >= 200 && status < 300) return body;
    throw new ExportError(codes[status] ?? (status >= 500 ? codes.down : codes.other), { status });
  };
}

// Runs in the tab's isolated world, where the page cannot replace fetch and same-origin
// requests still carry the tab's cookies. Chrome rebuilds it from its source, so it must
// not use anything defined outside itself. Status 0 is no response or a timeout; a
// response that is not JSON keeps its status and is marked instead.
async function getJsonInPage(url, timeoutMs) {
  let response;
  try {
    response = await fetch(url, {
      credentials: "include",
      // Keeps chat text out of Chrome's disk cache, as for Kindroid.
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs)
    });
  } catch {
    return { status: 0 };
  }
  if (!response.ok) return { status: response.status };
  try {
    return { status: response.status, body: await response.json() };
  } catch (error) {
    return error?.name === "SyntaxError" ? { status: response.status, notJson: true } : { status: 0 };
  }
}
