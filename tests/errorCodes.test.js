import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readdir, readFile } from "node:fs/promises";

import { exportChatGptConversation } from "../extension/chatgptClient.js";
import { claudeTabFetcher } from "../extension/claudeClient.js";
import { ERROR_CODES, ExportError, participantMessage } from "../extension/errors.js";
import { exportGeminiConversation } from "../extension/geminiClient.js";

const CODES = ERROR_CODES.map(([code]) => code);
const TEXTS = new Map(ERROR_CODES);
const CODE = /^(FORM|REP|KIN|CLA|GPT|GEM)-[A-Z0-9]+(-[A-Z0-9]+)*$/;
const SIGNED_IN = "If this repeats while you are signed in, send this message to the research team.";
const REPEATS = "If this repeats, send this message to the research team.";
// Synthetic values in the shapes a raw error could quote.
const SECRET = "synthetic-account-id-zz Bearer synthetic-token-0123";

async function sources({ withList = false } = {}) {
  const files = (await readdir("extension")).filter((file) => file.endsWith(".js") && (withList || file !== "errors.js"));
  return Promise.all(files.map(async (file) => [file, await readFile(`extension/${file}`, "utf8")]));
}

// The text between the bracket at `start` and the one that closes it.
function enclosed(source, start) {
  const open = source[start];
  const close = { "(": ")", "{": "}" }[open];
  let depth = 0;
  for (let at = start; at < source.length; at += 1) {
    if (source[at] === open) depth += 1;
    else if (source[at] === close && (depth -= 1) === 0) return source.slice(start + 1, at);
  }
  throw new Error(`unclosed ${open} at ${start}`);
}

async function markdownFiles() {
  const docs = (await readdir("docs", { recursive: true })).filter((file) => file.endsWith(".md")).map((file) => `docs/${file}`);
  return ["README.md", "CONTRIBUTING.md", ...docs];
}

test("every code is unique and well formed, and every message ends with its code", () => {
  assert.equal(new Set(CODES).size, CODES.length, "duplicate code");
  for (const [code, text] of ERROR_CODES) {
    assert.match(code, CODE);
    assert.doesNotMatch(text, /[[\]]/, code);
    const { message } = new ExportError(code, { status: 500 });
    assert.ok(message.endsWith(` [${code}]`), code);
    assert.equal(message.match(/\[/g).length, 1, code);
  }
  assert.throws(() => new ExportError("GEM-MADE-UP"), TypeError);
});

// One place per code is what lets a pasted message name the check that failed. Any
// quotes count, so a second raise is caught however it is written.
test("every code is raised at exactly one place, and every raised code is listed", async () => {
  const counts = new Map();
  for (const [file, source] of await sources()) {
    for (const [, code] of source.matchAll(/["'`]((?:FORM|REP|KIN|CLA|GPT|GEM)-[A-Z0-9-]+)["'`]/g)) {
      assert.ok(TEXTS.has(code), `${file} raises ${code}, which errors.js does not list`);
      counts.set(code, (counts.get(code) ?? 0) + 1);
    }
  }
  for (const code of CODES) assert.equal(counts.get(code), 1, `${code} must appear in exactly one place`);
});

test("no message can carry data: fixed texts, and only an integer status filled in", async () => {
  for (const [code, text] of ERROR_CODES) {
    assert.equal(text.includes("{status}"), code.endsWith("-HTTP"), code);
    // UUIDs, hex and numeric IDs, keys, tokens and email addresses.
    assert.doesNotMatch(text, /[0-9a-f]{8}-[0-9a-f]{4}|\b[0-9a-f]{8,}\b|\d{5,}|kn_\w|Bearer|@|\$\{/i, code);
  }
  // Only a status a server could send is shown.
  const http = (status) => new ExportError("GEM-HTTP", { status }).message;
  assert.equal(http(503), `Gemini returned an error (HTTP 503). Please try again. ${REPEATS} [GEM-HTTP]`);
  assert.match(http(100), /HTTP 100\)/);
  assert.match(http(599), /HTTP 599\)/);
  for (const status of [SECRET, "503", 99, 600, 1.5, -1, NaN, null, undefined, 503n]) {
    assert.equal(http(status), `Gemini returned an error (HTTP unknown). Please try again. ${REPEATS} [GEM-HTTP]`, String(status));
  }
  assert.equal(participantMessage(new Error(SECRET), "GPT-INTERNAL"), new ExportError("GPT-INTERNAL").message);
});

// Participants read these; a word only a developer knows tells them nothing.
test("no message uses developer words", () => {
  for (const [code, text] of ERROR_CODES) assert.doesNotMatch(text, /\b(v17|WebSocket|JSON|BigInt|token)\b/i, code);
});

// The errors that are not ExportErrors are internal checks: the window shows them only
// as the platform's INTERNAL code, so each is listed here with its whole, fixed text.
const PLAIN_ERRORS = [
  'csvWriter.js: new Error("Invalid message timestamp.")',
  'csvWriter.js: new Error("Missing time zone.")',
  'csvWriter.js: new Error("Invalid message time.")',
  'errors.js: new TypeError("Unknown error code.")',
  'studyWindow.js: new Error("Invalid timestamp.")'
];

test("every error is an ExportError with a listed code, or one of the listed plain errors", async () => {
  const plain = [];
  for (const [file, source] of await sources({ withList: true })) {
    for (const match of source.matchAll(/new (\w*Error)\(/g)) {
      if (match[1] === "ExportError") continue;
      plain.push(`${file}: new ${match[1]}(${enclosed(source, match.index + match[0].length - 1)})`);
    }
  }
  assert.deepEqual(plain.sort(), [...PLAIN_ERRORS].sort());
});

// A code put together while running would escape the checks above, which read codes as
// whole literals. The two allowed fragments only test a code from the tab.
test("no code is put together from pieces", async () => {
  const allowed = {
    "chatgptClient.js": 'const known = typeof error === "string" && error.startsWith("GPT-") && isErrorCode(error);',
    "geminiClient.js": 'const known = typeof error === "string" && error.startsWith("GEM-") && isErrorCode(error);'
  };
  for (const [file, source] of await sources({ withList: true })) {
    const lines = source.split("\n");
    for (const match of source.matchAll(/["'`](?:FORM|REP|KIN|CLA|GPT|GEM)-?(?![A-Za-z0-9-])/g)) {
      const line = lines[source.slice(0, match.index).split("\n").length - 1].trim();
      assert.equal(line, allowed[file], `${file} builds a code from ${match[0]}`);
    }
  }
});

// The window shows nothing but a coded message, and only through showError; showStatus
// is for the window's own progress text.
test("the window shows an error only as a coded message", async () => {
  const popup = await readFile("extension/export.js", "utf8");
  const code = popup.replace(/^\s*\/\/.*$/gm, "");
  const body = (name) => {
    const start = code.indexOf(`function ${name}(message) {`);
    assert.ok(start >= 0, name);
    return enclosed(code, code.indexOf("{", start));
  };
  const calls = (name) => [...code.matchAll(new RegExp(`\\b${name}\\(`, "g"))]
    .filter((match) => !code.slice(0, match.index).endsWith("function "))
    .map((match) => enclosed(code, match.index + match[0].length - 1).replace(/\s+/g, " ").trim());

  // Every mention of showError is a call or the definition, and every call passes a
  // coded message, however it is laid out.
  const shown = calls("showError");
  assert.ok(shown.length >= 3);
  assert.equal(code.match(/\bshowError\b/g).length, shown.length + 1, "showError is used other than by a call");
  const coded = shown.filter((argument) =>
    /^participantMessage\(error, [^]*\)$/.test(argument) || /^new ExportError\("[A-Z0-9-]+"\)\.message$/.test(argument));
  assert.deepEqual(coded, shown);

  // The status element is written in those two functions only.
  assert.equal(code.match(/"#status"/g).length, 1);
  assert.doesNotMatch(code, /getElementById|querySelectorAll|\.children\b|firstChild|lastChild/);
  const outside = code.replace(body("showStatus"), "").replace(body("showError"), "");
  assert.deepEqual(outside.match(/\bstatusText\b/g), ["statusText"], "statusText is used outside showStatus and showError");

  // A caught error goes nowhere but participantMessage, and no error's own text is read.
  for (const argument of calls("showStatus")) assert.doesNotMatch(argument, /\berror\b|\.message\b/, argument);
  const rest = code.replace(/"error"/g, "").replace(/catch \(error\)|participantMessage\(error, /g, "");
  assert.doesNotMatch(rest, /\berror\b/);
  assert.doesNotMatch(rest.replace(/new ExportError\("[A-Z0-9-]+"\)\.message/g, ""), /\.message\b|\.stack\b|String\(/);
});

// A message that suggests a fix or a retry says what to do when that does not work, so
// a website change does not send participants round in circles. Which line depends on
// the fix: after signing in or refreshing, a repeat means the site changed, so the line
// says "while you are signed in". The lines stay off every other message, so either one
// always means a fix was suggested.
const SUGGESTS_FIX = /\b(sign in|log in|refresh|reload|reopen|restart|open|copy|paste|check your connection|wait for it to finish|try again)\b/i;
const SUGGESTS_SIGN_IN = /\b(sign in|signed in|log in|refresh|reload)\b/i;
// A rate limit is the one fix that needs no line: waiting always works, and the message
// already says how long.
const RATE_LIMIT = /-429$/;

test("a message ends with the right escalation line exactly when it suggests a fix", () => {
  for (const [code, text] of ERROR_CODES) {
    const base = text.replace(SIGNED_IN, "").replace(REPEATS, "").trim();
    if (RATE_LIMIT.test(code)) {
      assert.match(base, /is limiting requests\. Wait a (minute|few minutes)/, code);
      assert.equal(base, text, `${code} is a rate limit and needs no escalation line`);
      continue;
    }
    if (!SUGGESTS_FIX.test(base)) {
      assert.equal(base, text, `${code} suggests no fix but has an escalation line`);
      continue;
    }
    const [line, other] = SUGGESTS_SIGN_IN.test(base) ? [SIGNED_IN, REPEATS] : [REPEATS, SIGNED_IN];
    assert.ok(!text.includes(other), `${code} has the escalation line meant for other fixes`);
    assert.equal(text, `${base} ${line}`, `${code} suggests a fix but does not end with: ${line}`);
  }
  // Only the rate limits are exempt.
  assert.deepEqual(CODES.filter((code) => RATE_LIMIT.test(code)), ["KIN-429", "CLA-ORGS-429", "CLA-429", "GPT-SESSION-429", "GPT-429", "GEM-429"]);
});

// A result from the tab is trusted only as one of the client's own codes; anything
// else, such as an error string or a status that quotes data, gives a fixed message.
test("a result from the tab that carries data never reaches a message", async (t) => {
  const originalChrome = globalThis.chrome;
  t.after(() => {
    if (originalChrome === undefined) delete globalThis.chrome;
    else globalThis.chrome = originalChrome;
  });
  const studyWindow = { startMs: 0, endMs: 1, timeZone: "UTC" };
  const clients = [
    ["GEM", () => exportGeminiConversation({ tabId: 1, chatId: "0123456789abcdef", accountPath: "", studyWindow })],
    ["GPT", () => exportChatGptConversation({ tabId: 1, conversationId: "synthetic", studyWindow })],
    ["CLA", () => claudeTabFetcher(1)("/api/organizations", "orgs")],
    ["CLA", () => claudeTabFetcher(1)("/api/organizations/synthetic/chat_conversations/synthetic", "chat")]
  ];
  for (const [prefix, run] of clients) {
    for (const result of [
      { error: SECRET, status: SECRET },
      { error: `${prefix}-HTTP`, status: SECRET },
      { status: SECRET, body: SECRET, notJson: SECRET }
    ]) {
      globalThis.chrome = { scripting: { executeScript: async () => [{ result }] } };
      await assert.rejects(run(), (error) => {
        assert.ok(error instanceof ExportError);
        assert.match(error.code, new RegExp(`^${prefix}-`));
        assert.doesNotMatch(error.message, /synthetic/);
        return true;
      });
    }
  }
});

// The Replika popup with an account ID, a token and a server error message where the
// old code quoted them.
for (const [scenario, code] of [["badid", "REP-USER-ID"], ["servererror", "REP-ERROR-HISTORY"], ["raw", "REP-INTERNAL"]]) {
  test(`popup ${scenario}: shows ${code} and nothing it was given`, () => {
    const child = spawnSync(process.execPath, ["tests/fixtures/popupExport.mjs", scenario], {
      encoding: "utf8", env: { ...process.env, TZ: "America/Los_Angeles" }, timeout: 10000
    });
    assert.equal(child.status, 0, child.stderr || child.error?.message);
    const result = JSON.parse(child.stdout);
    assert.equal(result.csv, null);
    assert.equal(result.tone, "error");
    assert.equal(result.status, new ExportError(code).message);
    assert.equal(result.code, `[${code}]`);
    assert.doesNotMatch(child.stdout, /synthetic/);
  });
}

// An in-tab client's popup, with a raw error that quotes a token where a broken download
// would throw.
test("popup raw ChatGPT error: shows GPT-INTERNAL and nothing it was given", () => {
  const child = spawnSync(process.execPath, ["tests/fixtures/chatgptExport.mjs", "raw"], {
    encoding: "utf8", env: { ...process.env, TZ: "America/Los_Angeles" }, timeout: 10000
  });
  assert.equal(child.status, 0, child.stderr || child.error?.message);
  const result = JSON.parse(child.stdout);
  assert.equal(result.bytes, null);
  assert.equal(result.tone, "error");
  assert.equal(result.status, new ExportError("GPT-INTERNAL").message);
  assert.equal(result.progress, "");
});

// errors.js is the list; the technical notes copy it for readers, so a test keeps the
// copy whole and in order.
test("the technical notes list every code once, in the same order as errors.js", async () => {
  const notes = await readFile("docs/technical-notes.md", "utf8");
  const section = notes.split(/^## Error Codes$/m)[1]?.split(/^## /m)[0];
  assert.ok(section, "docs/technical-notes.md needs an Error Codes section");
  const causes = new Set(
    [...section.matchAll(/^\| (\w+) \| [^|]+ \|$/gm)].map((match) => match[1]).filter((cause) => cause !== "Cause")
  );
  assert.deepEqual([...causes], ["Participant", "Temporary", "Site", "Either", "Bug"]);

  const listed = [];
  const prefixes = { Form: "FORM", Replika: "REP", Kindroid: "KIN", Claude: "CLA", ChatGPT: "GPT", Gemini: "GEM" };
  for (const table of section.split(/^### /m).slice(1)) {
    const prefix = prefixes[table.match(/^(\w+) Codes\n/)?.[1]];
    assert.ok(prefix, `unexpected heading: ${table.split("\n")[0]}`);
    for (const row of table.split("\n").filter((line) => line.startsWith("| `"))) {
      const [first, check, cause, inspect] = row.split(" | ");
      const codes = [...first.matchAll(/`([^`]+)`/g)].map((match) => match[1]);
      for (const code of codes) assert.ok(code.startsWith(`${prefix}-`), `${code} is under ${prefix}`);
      assert.ok(check && inspect, row);
      assert.ok(causes.has(cause), `${codes}: cause "${cause}"`);
      listed.push(...codes);
    }
  }
  assert.deepEqual(listed, CODES);
});

test("every code the docs mention exists, and every quoted message matches one", async () => {
  // Written in code font, in brackets or in plain text. A platform's guides mention only
  // its own codes and the window's.
  const prefixes = { replika: "REP", kindroid: "KIN", claude: "CLA", chatgpt: "GPT", gemini: "GEM" };
  for (const file of await markdownFiles()) {
    const text = await readFile(file, "utf8");
    const own = prefixes[file.split("/")[1]];
    for (const [code, prefix] of text.matchAll(/\b(FORM|REP|KIN|CLA|GPT|GEM)-[A-Z0-9]+(-[A-Z0-9]+)*\b/g)) {
      assert.ok(TEXTS.has(code), `${file} mentions ${code}, which extension/errors.js does not list`);
      if (file.startsWith("docs/") && own) assert.ok([own, "FORM"].includes(prefix), `${file} mentions ${code}, another platform's code`);
    }
  }
  // A guide quotes a message as it starts; "..." marks the rest.
  const messages = [...TEXTS.values()];
  for (const guide of ["participant-guide.md", "researcher-guide.md"]) {
    for (const platform of ["replika", "kindroid", "claude", "chatgpt", "gemini"]) {
      const file = `docs/${platform}/${guide}`;
      const text = await readFile(file, "utf8");
      const section = text.split(/^## (?:If something goes wrong|Troubleshooting)$/m)[1]?.split(/^## /m)[0];
      assert.ok(section, `${file} needs a troubleshooting table`);
      for (const row of section.split("\n").filter((line) => line.startsWith("| \""))) {
        for (const [, quote] of row.split(" | ")[0].matchAll(/"([^"]+)"/g)) {
          const start = quote.replace(/\.\.\.$/, "");
          assert.ok(messages.some((message) => message.startsWith(start)), `${file} quotes "${quote}"`);
        }
      }
    }
  }
});
