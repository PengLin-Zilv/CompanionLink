import { messagesToRows } from "./csvWriter.js";
import { ExportError } from "./errors.js";

const REPLIKA_WS_URL = "wss://ws.replika.ai/v17";
const HISTORY_LIMIT = 1000;
const RESPONSE_TIMEOUT_MS = 30000;

export function exportHistory({
  initMessage,
  WebSocketCtor = globalThis.WebSocket,
  chatId,
  studyWindow,
  onProgress = () => {}
}) {
  let auth;
  let resolvedChatId;
  try {
    auth = readAuth(initMessage);
    resolvedChatId = chatId || deriveChatId(auth.user_id);
  } catch (error) {
    return Promise.reject(error);
  }
  if (!WebSocketCtor) {
    return Promise.reject(new ExportError("REP-WEBSOCKET"));
  }

  const timeZone = studyWindow?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const rows = [];

  return new Promise((resolve, reject) => {
    let settled = false;
    let timeout;
    // The step the export waits on, as the code a timeout there shows: Replika answers
    // each event with one of the same name.
    let waiting = "REP-TIMEOUT-OPEN";
    let historyRequested = false;
    const seenMessageIds = new Set();
    const socket = new WebSocketCtor(REPLIKA_WS_URL);

    function finish(error, alreadyClosed = false) {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      if (error) reject(error);
      else resolve(rows);
      if (!alreadyClosed) socket.close();
    }

    function resetTimeout() {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        finish(new ExportError(waiting));
      }, RESPONSE_TIMEOUT_MS);
    }

    resetTimeout();

    socket.onopen = () => {
      if (settled) return;
      try {
        resetTimeout();
        socket.send(initMessage);
        waiting = "REP-TIMEOUT-INIT";
      } catch (error) {
        finish(error);
      }
    };

    socket.onmessage = (event) => {
      if (settled) return;
      let serverEvent;
      try {
        serverEvent = JSON.parse(event.data);
      } catch {
        return; // Keepalives and binary frames are not export responses.
      }
      try {
        const token = serverEvent.token;

        // Only export-related responses extend the wait, not background events.
        if (["init", "chat_screen", "application_started", "app_foreground", "history"]
          .includes(serverEvent.event_name)) {
          resetTimeout();
        }

        // Replika's own error text is not shown: it is not written for participants,
        // and nothing says what it may quote. The code says which part of the export
        // Replika refused.
        if (serverEvent.event_name === "error") {
          throw new ExportError(historyRequested ? "REP-ERROR-HISTORY" : "REP-ERROR-SETUP");
        }

        if (serverEvent.event_name === "init") {
          sendEvent(socket, "chat_screen", {}, token, auth);
          waiting = "REP-TIMEOUT-CHAT-SCREEN";
          return;
        }

        if (serverEvent.event_name === "chat_screen") {
          sendEvent(socket, "application_started", {}, token, auth);
          waiting = "REP-TIMEOUT-APP-STARTED";
          return;
        }

        if (serverEvent.event_name === "application_started") {
          sendEvent(socket, "app_foreground", {}, token, auth);
          waiting = "REP-TIMEOUT-APP-FOREGROUND";
          return;
        }

        if (serverEvent.event_name === "app_foreground") {
          sendHistoryRequest(socket, token, auth, resolvedChatId);
          waiting = "REP-TIMEOUT-HISTORY";
          historyRequested = true;
          return;
        }

        if (serverEvent.event_name === "history") {
          const messages = serverEvent.payload?.messages;
          if (!Array.isArray(messages)) {
            throw new ExportError("REP-HISTORY");
          }

          const fresh = [];
          // Validate even filtered-out records: their IDs drive pagination.
          for (const message of messages) {
            const rawId = message?.id;
            const rawTimestamp = message?.meta?.timestamp;
            const id = isStringOrNumber(rawId) ? String(rawId).trim() : "";
            const timestampMs = isStringOrNumber(rawTimestamp)
              ? new Date(rawTimestamp).getTime()
              : Number.NaN;

            if (!id || !Number.isFinite(timestampMs)) {
              throw new ExportError("REP-MESSAGE");
            }

            if (seenMessageIds.has(id)) continue;
            seenMessageIds.add(id);
            fresh.push(message);
          }

          if (fresh.length === 0) {
            finish();
            return;
          }

          const includedMessages = studyWindow
            ? fresh.filter((message) => studyWindow.includes(message.meta.timestamp))
            : fresh;
          rows.push(...messagesToRows({
            ...serverEvent,
            payload: {
              ...serverEvent.payload,
              messages: includedMessages
            }
          }, timeZone));
          onProgress(rows.length);

          if (studyWindow?.isOlderThanStart(fresh[0].meta.timestamp)) {
            finish();
            return;
          }

          sendHistoryRequest(socket, token, auth, resolvedChatId, fresh[0].id);
        }
      } catch (error) {
        finish(error);
      }
    };

    socket.onerror = () => {
      finish(new ExportError("REP-SOCKET"));
    };

    socket.onclose = () => {
      finish(new ExportError("REP-CLOSED"), true);
    };
  });
}

function isStringOrNumber(value) {
  return typeof value === "string" || typeof value === "number";
}

function sendEvent(socket, eventName, payload, token, auth) {
  socket.send(JSON.stringify({
    event_name: eventName,
    payload,
    token,
    auth
  }));
}

function sendHistoryRequest(socket, token, auth, chatId, lastMessageId) {
  const payload = {
    chat_id: chatId,
    limit: HISTORY_LIMIT
  };

  if (lastMessageId) {
    payload.last_message_id = lastMessageId;
  }

  sendEvent(socket, "history", payload, token, auth);
}

// The init message is the page's own, captured by pageBridge.js; only its auth is used.
// A parse error would quote the message, sign-in values included, so any failure gets
// the fixed error instead.
function readAuth(initMessage) {
  try {
    const auth = JSON.parse(initMessage).auth;
    if (auth !== null && typeof auth === "object") return auth;
  } catch {
    // Falls through to the fixed error.
  }
  throw new ExportError("REP-INIT-FORMAT");
}

// BigInt's error for a user ID that is not hex would quote the ID, which is the
// account's, so it is checked first. As BigInt did, surrounding spaces and a number are
// accepted.
function deriveChatId(userId) {
  const hex = String(userId).trim();
  if (!/^[0-9a-f]+$/i.test(hex)) {
    throw new ExportError("REP-USER-ID");
  }
  return (BigInt(`0x${hex}`) - 1n).toString(16);
}
