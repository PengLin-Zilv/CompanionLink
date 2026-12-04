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

async function sources() {
  const files = (await readdir("extension")).filter((file) => file.endsWith(".js") && file !== "errors.js");
  return Promise.all(files.map(async (file) => [file, await readFile(`extension/${file}`, "utf8")]));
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
  assert.equal(
    new ExportError("GEM-HTTP", { status: SECRET }).message,
    "Gemini returned an error (HTTP unknown). Please try again. [GEM-HTTP]"
  );
  assert.equal(participantMessage(new Error(SECRET), "GPT-INTERNAL"), new ExportError("GPT-INTERNAL").message);

  // The errors that are not ExportErrors are internal checks; the window shows them
  // only as the platform's INTERNAL code, and their own text is a plain literal.
  for (const [file, source] of await sources()) {
    for (const [call, argument] of source.matchAll(/new (?:Type)?Error\(([^)]*)\)/g)) {
      assert.match(argument, /^"[^"$`]*"$/, `${file}: ${call}`);
    }
  }
  // The window shows nothing but a coded message.
  const popup = await readFile("extension/export.js", "utf8");
  const shown = [...popup.matchAll(/showError\(([^\n]*)\);/g)].map((match) => match[1]);
  assert.ok(shown.length > 0);
  for (const argument of shown) assert.match(argument, /^(participantMessage\(error, |new ExportError\("[A-Z0-9-]+"\)\.message$)/);
});

// A message that suggests a fix says what to do when the fix does not work, so a
// website change does not send participants round in circles. The line stays off every
// other message, so it always means a fix was suggested. Kindroid, read with an API key,
// and the window's own checks have no sign-in to mention.
test("a message has its platform's escalation line exactly when it suggests a fix", () => {
  const suggestsFix = /\b(sign in|refresh|open|copy|paste|check your connection|wait for it to finish)\b/i;
  for (const [code, text] of ERROR_CODES) {
    const [line, other] = /^(KIN|FORM)-/.test(code) ? [REPEATS, SIGNED_IN] : [SIGNED_IN, REPEATS];
    assert.ok(!text.includes(other), `${code} has the escalation line meant for other codes`);
    if (suggestsFix.test(text.replace(line, ""))) {
      assert.ok(text.endsWith(` ${line}`), `${code} suggests a fix but does not end with: ${line}`);
      assert.equal(text.split(line).length, 2, code);
    } else {
      assert.ok(!text.includes(line), `${code} suggests no fix but has the escalation line`);
    }
  }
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
    ["CLA", () => claudeTabFetcher(1)("/api/organizations")]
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
    assert.doesNotMatch(child.stdout, /synthetic/);
  });
}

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
  // Written in code font, in brackets or in plain text.
  for (const file of await markdownFiles()) {
    const text = await readFile(file, "utf8");
    for (const [code] of text.matchAll(/\b(FORM|REP|KIN|CLA|GPT|GEM)-[A-Z0-9]+(-[A-Z0-9]+)*\b/g)) {
      assert.ok(TEXTS.has(code), `${file} mentions ${code}, which extension/errors.js does not list`);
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
