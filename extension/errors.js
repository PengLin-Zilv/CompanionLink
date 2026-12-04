// Every error the extension window can show, each ending with its code in brackets. A
// code names where its check runs, then the check: FORM for the window's own checks
// before an export starts, then REP (Replika), KIN (Kindroid), CLA (Claude), GPT
// (ChatGPT) and GEM (Gemini). A check has its own code, raised at exactly one place,
// when its likely cause, the participant's fix or what a maintainer must inspect differs
// from every other check's; several codes can share one message. A code carries no
// data, and no message does: the only value ever filled in is an HTTP status.
// docs/technical-notes.md lists every code in this order, with its likely cause;
// tests/errorCodes.test.js keeps the two in step.

// A message that asks for a retry or suggests a fix also says what to do when that does
// not work, so a website change does not send participants round in circles. Only a
// rate limit, which says when to try again, goes without. The signed-in line is for
// messages that suggest signing in or refreshing the page; any other fix gets the plain
// one, since signing in has nothing to do with it.
const SIGNED_IN = "If this repeats while you are signed in, send this message to the research team.";
const REPEATS = "If this repeats, send this message to the research team.";

const signIn = (app) => `Sign in to ${app} in this tab, refresh the page, then try again. ${SIGNED_IN}`;
const tabError = (app) => `Could not read the ${app} tab. Refresh it, then try again. ${SIGNED_IN}`;
const unreadable = (app) =>
  `Could not read from ${app}. Check your connection, refresh the ${app} page, then try again. ${SIGNED_IN}`;
// A page that is not the data asked for is most often a check that the visitor is human.
const checkPage = (app) =>
  `${app} showed a page CompanionLink cannot read, such as a check that you are human. Refresh the ${app} page, complete any check it shows, then try again. ${SIGNED_IN}`;
const limited = (app) => `${app} is limiting requests. Wait a few minutes, then try again.`;
const down = (app) => `${app} is not responding. Please try again later. ${REPEATS}`;
const returned = (app, what) => `${app} returned ${what}. Please try again. ${REPEATS}`;
const httpError = (app) => returned(app, "an error (HTTP {status})");
const unsupported = (app) =>
  `${app} returned a kind of message CompanionLink cannot export yet. Please send this message to the research team.`;
const notFinished = (app, retry, then) =>
  `${app} has not finished its last reply in this chat. Wait for it to finish, or ${retry} if it stopped, then ${then}. ${REPEATS}`;
const internal = (app) =>
  `Something went wrong while exporting from ${app}. Refresh the ${app} page, then try again. ${SIGNED_IN}`;
const timedOut = `Replika response timed out. Please try again. ${REPEATS}`;

export const ERROR_CODES = Object.freeze([
  ["FORM-PAGE", `Open Replika, a one-to-one Kindroid chat, a Claude chat, a ChatGPT chat or a Gemini chat in this tab, then click the extension again. ${REPEATS}`],
  ["FORM-ID", "Participant ID must contain only letters, numbers, underscores, or hyphens."],
  ["FORM-FROM-MISSING", "From date is required."],
  ["FORM-TO-MISSING", "To date is required."],
  ["FORM-FROM-INVALID", "From date must be a valid date."],
  ["FORM-TO-INVALID", "To date must be a valid date."],
  ["FORM-DATE-ORDER", "From date cannot be after To date."],
  ["FORM-DATE-FUTURE", "To date cannot be in the future."],
  // Kindroid sets the key's form, so a key that never passes is reported too.
  ["FORM-KEY", `Paste your Kindroid API key. It starts with kn_. ${REPEATS}`],
  ["FORM-INTERNAL", `Something went wrong before the export started. Close this window, open CompanionLink again and try again. ${REPEATS}`],

  ["REP-TAB", `Could not find the Replika tab. Click on the Replika page, then try again. ${REPEATS}`],
  ["REP-PAGE", `Open Replika in the active tab before exporting. ${REPEATS}`],
  ["REP-BRIDGE", `Could not reach the Replika page. Refresh it, wait until your chat appears, then try again. ${SIGNED_IN}`],
  ["REP-INIT", `Replika session was not captured. Refresh the Replika tab, then try again. ${SIGNED_IN}`],
  ["REP-INIT-FORMAT", `Replika session could not be read. Refresh the Replika tab, then try again. ${SIGNED_IN}`],
  ["REP-USER-ID", "CompanionLink cannot read this Replika account's session yet. Please send this message to the research team."],
  ["REP-WEBSOCKET", `This browser cannot connect to Replika. Use an up-to-date Google Chrome, then try again. ${REPEATS}`],
  ["REP-TIMEOUT-OPEN", timedOut],
  ["REP-TIMEOUT-INIT", timedOut],
  ["REP-TIMEOUT-CHAT-SCREEN", timedOut],
  ["REP-TIMEOUT-APP-STARTED", timedOut],
  ["REP-TIMEOUT-APP-FOREGROUND", timedOut],
  ["REP-TIMEOUT-HISTORY", timedOut],
  ["REP-ERROR-SETUP", `Replika returned an error. Refresh the Replika page, then try again. ${SIGNED_IN}`],
  ["REP-ERROR-HISTORY", `Replika returned an error. Refresh the Replika page, then try again. ${SIGNED_IN}`],
  ["REP-HISTORY", returned("Replika", "invalid chat history")],
  ["REP-MESSAGE", returned("Replika", "an invalid chat message")],
  ["REP-SOCKET", `Could not connect to Replika. Check your connection, then try again. ${REPEATS}`],
  ["REP-CLOSED", `Replika connection closed before export completed. Please try again. ${REPEATS}`],
  ["REP-INTERNAL", internal("Replika")],

  ["KIN-NETWORK", `Could not reach Kindroid. Check your connection and try again. ${REPEATS}`],
  ["KIN-TIMEOUT", `Kindroid did not respond in time. Please try again. ${REPEATS}`],
  ["KIN-400", `Kindroid could not find this chat. Open the chat you want to export and try again. ${REPEATS}`],
  ["KIN-401", `Kindroid did not accept this API key. If you regenerated it, copy the new key. ${REPEATS}`],
  ["KIN-403", `Kindroid did not allow access to this chat. Copy the API key from the Kindroid account that has this chat, then try again. ${REPEATS}`],
  ["KIN-429", "Kindroid is limiting requests. Wait a minute and try again; if it keeps failing, try again tomorrow."],
  ["KIN-5XX", down("Kindroid")],
  ["KIN-HTTP", httpError("Kindroid")],
  ["KIN-JSON", returned("Kindroid", "an unreadable response")],
  ["KIN-RESPONSE", returned("Kindroid", "an unexpected response")],
  ["KIN-EMPTY", `No messages found for this Kindroid chat. Open the chat you want to export and try again. ${REPEATS}`],
  ["KIN-MESSAGE", returned("Kindroid", "an invalid chat message")],
  ["KIN-ORDER", returned("Kindroid", "messages out of order")],
  ["KIN-BEFORE-FROM", returned("Kindroid", "a message outside the requested dates")],
  ["KIN-REPEAT", `Kindroid kept returning the same messages. Please try again. ${REPEATS}`],
  ["KIN-INTERNAL", `Something went wrong while exporting from Kindroid. Paste your key and try again. ${REPEATS}`],

  ["CLA-TAB", tabError("Claude")],
  // The organization list, asked first.
  ["CLA-ORGS-NETWORK", unreadable("Claude")],
  ["CLA-ORGS-JSON", checkPage("Claude")],
  ["CLA-ORGS-401", signIn("Claude")],
  ["CLA-ORGS-403", signIn("Claude")],
  ["CLA-ORGS-429", limited("Claude")],
  ["CLA-ORGS-5XX", down("Claude")],
  ["CLA-ORGS-HTTP", httpError("Claude")],
  ["CLA-ORGS", returned("Claude", "an unexpected response")],
  ["CLA-ORGS-EMPTY", signIn("Claude")],
  // The chat, asked in each organization. Any other 4xx is that organization saying no.
  ["CLA-NETWORK", unreadable("Claude")],
  ["CLA-JSON", checkPage("Claude")],
  ["CLA-401", signIn("Claude")],
  ["CLA-429", limited("Claude")],
  ["CLA-5XX", down("Claude")],
  ["CLA-HTTP", httpError("Claude")],
  ["CLA-ORG", `Claude could not find this chat. Open it again from Claude's sidebar, then try again. ${REPEATS}`],
  ["CLA-CHAT", returned("Claude", "an unexpected response")],
  ["CLA-LEAF", returned("Claude", "an incomplete chat")],
  ["CLA-NOT-FINISHED", notFinished("Claude", "click Retry in Claude", "try again")],
  ["CLA-BRANCH", returned("Claude", "an incomplete chat")],
  ["CLA-TIME", returned("Claude", "an invalid chat message")],
  ["CLA-MESSAGE", returned("Claude", "an invalid chat message")],
  ["CLA-INTERNAL", internal("Claude")],

  ["GPT-TAB", tabError("ChatGPT")],
  // The session, asked first for the access token.
  ["GPT-SESSION-NETWORK", unreadable("ChatGPT")],
  ["GPT-SESSION-JSON", checkPage("ChatGPT")],
  ["GPT-SESSION-401", signIn("ChatGPT")],
  ["GPT-SESSION-403", signIn("ChatGPT")],
  ["GPT-SESSION-429", limited("ChatGPT")],
  ["GPT-SESSION-5XX", down("ChatGPT")],
  ["GPT-SESSION-HTTP", httpError("ChatGPT")],
  ["GPT-SESSION", signIn("ChatGPT")],
  // The chat's pages, asked with that token.
  ["GPT-NETWORK", unreadable("ChatGPT")],
  ["GPT-JSON", checkPage("ChatGPT")],
  ["GPT-401", signIn("ChatGPT")],
  ["GPT-403", signIn("ChatGPT")],
  ["GPT-404", `ChatGPT could not find this chat. Open it again from ChatGPT's sidebar, then try again. ${REPEATS}`],
  ["GPT-429", limited("ChatGPT")],
  ["GPT-5XX", down("ChatGPT")],
  ["GPT-HTTP", httpError("ChatGPT")],
  ["GPT-PAGE", returned("ChatGPT", "an unexpected response")],
  ["GPT-CHAT", returned("ChatGPT", "an unexpected response")],
  ["GPT-NODE", returned("ChatGPT", "an unexpected response")],
  ["GPT-NODE-LAST", notFinished("ChatGPT", "click Try again on the reply", "export again")],
  ["GPT-EMPTY", returned("ChatGPT", "an unexpected response")],
  ["GPT-OLDER-EMPTY", returned("ChatGPT", "an incomplete chat")],
  ["GPT-MESSAGE-ID", returned("ChatGPT", "an incomplete chat")],
  ["GPT-REPEAT", returned("ChatGPT", "an incomplete chat")],
  ["GPT-ROLE", returned("ChatGPT", "an invalid chat message")],
  ["GPT-TYPE", returned("ChatGPT", "an invalid chat message")],
  ["GPT-TIME", returned("ChatGPT", "an invalid chat message")],
  ["GPT-PARTS", returned("ChatGPT", "an invalid chat message")],
  ["GPT-TRANSCRIPT", returned("ChatGPT", "an invalid chat message")],
  ["GPT-PART-UNSUPPORTED", unsupported("ChatGPT")],
  ["GPT-UNSUPPORTED", unsupported("ChatGPT")],
  ["GPT-IN-PROGRESS", notFinished("ChatGPT", "click Try again on the reply", "export again")],
  ["GPT-INTERNAL", internal("ChatGPT")],

  ["GEM-TAB", tabError("Gemini")],
  ["GEM-TOKEN", signIn("Gemini")],
  ["GEM-PAGE", returned("Gemini", "an unexpected response")],
  ["GEM-NETWORK", unreadable("Gemini")],
  ["GEM-400", signIn("Gemini")],
  ["GEM-401", signIn("Gemini")],
  ["GEM-403", signIn("Gemini")],
  ["GEM-429", limited("Gemini")],
  ["GEM-5XX", down("Gemini")],
  ["GEM-HTTP", httpError("Gemini")],
  ["GEM-GUARD", checkPage("Gemini")],
  ["GEM-ROW", returned("Gemini", "an unexpected response")],
  ["GEM-PAYLOAD", returned("Gemini", "an unexpected response")],
  ["GEM-TURNS", returned("Gemini", "an unexpected response")],
  ["GEM-OLDER-EMPTY", returned("Gemini", "an incomplete chat")],
  ["GEM-CURSOR", returned("Gemini", "an unexpected response")],
  ["GEM-CHAT", returned("Gemini", "an unexpected response")],
  ["GEM-TURN-ID", returned("Gemini", "an invalid chat message")],
  ["GEM-CHAIN", returned("Gemini", "an incomplete chat")],
  ["GEM-TIME", returned("Gemini", "an invalid chat message")],
  ["GEM-ORDER", returned("Gemini", "an unexpected response")],
  ["GEM-PROMPT", returned("Gemini", "an invalid chat message")],
  ["GEM-REPLY", returned("Gemini", "an invalid chat message")],
  ["GEM-NOT-FINISHED", notFinished("Gemini", "regenerate the reply", "export again")],
  ["GEM-UNSUPPORTED", unsupported("Gemini")],
  ["GEM-END", returned("Gemini", "an incomplete chat")],
  ["GEM-INTERNAL", internal("Gemini")]
].map((entry) => Object.freeze(entry)));

const MESSAGES = new Map(ERROR_CODES);

export function isErrorCode(code) {
  return MESSAGES.has(code);
}

// The only error the window shows as it is. Its message is the code's fixed text, with
// an HTTP status filled in where the text has a place for one, then the code.
export class ExportError extends Error {
  constructor(code, { status } = {}) {
    const text = MESSAGES.get(code);
    if (text === undefined) throw new TypeError("Unknown error code.");
    // Only an HTTP status, so nothing else can reach the message this way.
    const shown = Number.isInteger(status) && status >= 100 && status <= 599 ? String(status) : "unknown";
    super(`${text.replace("{status}", shown)} [${code}]`);
    this.name = "ExportError";
    this.code = code;
    if (status !== undefined) this.status = status;
  }
}

// What the window shows for a caught error. Any other error may quote anything, data
// included, so it is replaced by the fallback code's message.
export function participantMessage(error, fallbackCode) {
  return (error instanceof ExportError ? error : new ExportError(fallbackCode)).message;
}
