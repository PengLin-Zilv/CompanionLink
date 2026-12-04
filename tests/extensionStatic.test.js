import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import { getReplikaInitMessage, isReplikaTabUrl } from "../extension/sessionBridge.js";

test("extension manifest declares only activeTab and scripting, with no host permissions", async () => {
  const manifest = JSON.parse(await readFile("extension/manifest.json", "utf8"));

  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.name, "CompanionLink");
  assert.equal(manifest.action.default_popup, "export.html");
  assert.deepEqual(manifest.permissions, ["activeTab", "scripting"]);
  assert.deepEqual(manifest.host_permissions ?? [], []);
  assert.deepEqual(manifest.optional_host_permissions ?? [], []);
});

test("session capture is registered only on the Replika chat host", async () => {
  const manifest = JSON.parse(await readFile("extension/manifest.json", "utf8"));

  assert.deepEqual(manifest.content_scripts, [{
    matches: ["https://my.replika.com/*"],
    js: ["contentScript.js"],
    run_at: "document_start"
  }]);
});

test("page bridge is exposed only to the Replika chat host", async () => {
  const manifest = JSON.parse(await readFile("extension/manifest.json", "utf8"));

  assert.deepEqual(manifest.web_accessible_resources, [{
    resources: ["pageBridge.js"],
    matches: ["https://my.replika.com/*"]
  }]);
});

test("manifest and package versions match and are valid for Chrome", async () => {
  const manifest = JSON.parse(await readFile("extension/manifest.json", "utf8"));
  const pkg = JSON.parse(await readFile("package.json", "utf8"));

  assert.equal(
    manifest.version,
    pkg.version,
    "extension/manifest.json and package.json must declare the same version"
  );

  const parts = manifest.version.split(".");
  assert.ok(parts.length >= 1 && parts.length <= 4, "version needs one to four parts");
  assert.ok(parts.some((part) => part !== "0"), "version must not be all zero");

  for (const part of parts) {
    assert.match(part, /^(0|[1-9][0-9]*)$/, `"${part}" must be an integer without leading zeros`);
    assert.ok(Number(part) <= 65535, `"${part}" must not exceed 65535`);
  }
});

// GitHub's "Cite this repository" reads CITATION.cff, so a stale version there is cited.
test("CITATION.cff cites the same version as the manifest", async () => {
  const manifest = JSON.parse(await readFile("extension/manifest.json", "utf8"));
  const citation = await readFile("CITATION.cff", "utf8");

  const versions = [...citation.matchAll(/^version:[ \t]*(["']?)([^"'\s#]+)\1[ \t]*(?:#.*)?$/gm)].map((match) => match[2]);
  assert.deepEqual(
    versions,
    [manifest.version],
    "CITATION.cff must have one top-level version line matching extension/manifest.json"
  );
});

test("session bridge accepts HTTPS pages on the exact Replika chat host", () => {
  for (const url of [
    "https://my.replika.com/",
    "https://my.replika.com/chat?view=messages#latest",
    "https://my.replika.com/login",
    "https://MY.REPLIKA.COM/"
  ]) {
    assert.equal(isReplikaTabUrl(url), true, url);
  }
});

test("session bridge rejects non-chat hosts, lookalikes and non-HTTPS URLs", () => {
  for (const url of [
    "https://replika.com/",
    "https://help.replika.com/",
    "https://other.my.replika.com/",
    "https://replika.ai/",
    "https://my.replika.ai/",
    "https://ws.replika.ai/v17",
    "https://my.replika.com.example.com/",
    "https://my.replika.com@example.com/",
    "https://example.com/my.replika.com",
    "http://my.replika.com/",
    "wss://my.replika.com/",
    "chrome://extensions",
    "not a URL",
    undefined
  ]) {
    assert.equal(isReplikaTabUrl(url), false, String(url));
  }
});

test("session lookup refuses other Replika pages before injection or messaging", async (t) => {
  const originalChrome = globalThis.chrome;
  t.after(() => {
    if (originalChrome === undefined) delete globalThis.chrome;
    else globalThis.chrome = originalChrome;
  });
  const calls = [];
  globalThis.chrome = {
    tabs: {
      query: async () => [{ id: 1, url: "https://help.replika.com/" }],
      sendMessage: (_tabId, _message, respond) => {
        calls.push("sendMessage");
        respond({ initMessage: "test-session" });
      }
    },
    scripting: { executeScript: async () => calls.push("executeScript") },
    runtime: {}
  };

  await assert.rejects(getReplikaInitMessage(), /Open Replika in the active tab.* \[REP-PAGE\]$/);
  assert.deepEqual(calls, []);
});

// Chrome's own error, as for a tab opened before the extension was installed, is not
// written for participants.
test("session lookup names a page that does not answer, or no captured session, with fixed messages", async (t) => {
  const originalChrome = globalThis.chrome;
  t.after(() => {
    if (originalChrome === undefined) delete globalThis.chrome;
    else globalThis.chrome = originalChrome;
  });
  const signedIn = "If this repeats while you are signed in, send this message to the research team.";
  for (const [answer, message] of [
    [{ lastError: { message: "Could not establish connection. Receiving end does not exist." } },
      `Could not reach the Replika page. Refresh it, wait until your chat appears, then try again. ${signedIn} [REP-BRIDGE]`],
    [{ response: { initMessage: null } },
      `Replika session was not captured. Refresh the Replika tab, then try again. ${signedIn} [REP-INIT]`]
  ]) {
    globalThis.chrome = {
      tabs: {
        query: async () => [{ id: 1, url: "https://my.replika.com/" }],
        sendMessage: (_tabId, _message, respond) => {
          globalThis.chrome.runtime.lastError = answer.lastError;
          respond(answer.response);
          delete globalThis.chrome.runtime.lastError;
        }
      },
      scripting: { executeScript: async () => {} },
      runtime: {}
    };
    await assert.rejects(getReplikaInitMessage(), { message });
  }
});

test("extension UI and bridge files are present", async () => {
  const requiredFiles = [
    "extension/export.html",
    "extension/export.js",
    "extension/chatgptClient.js",
    "extension/claudeClient.js",
    "extension/geminiClient.js",
    "extension/sessionBridge.js",
    "extension/contentScript.js",
    "extension/pageBridge.js",
    "extension/v17Client.js",
    "extension/studyWindow.js",
    "extension/csvWriter.js"
  ];

  for (const file of requiredFiles) {
    const content = await readFile(file, "utf8");
    assert.ok(content.length > 0, `${file} should not be empty`);
  }
});

test("the ChatGPT client never stores, logs or forwards the session", async () => {
  const client = await readFile("extension/chatgptClient.js", "utf8");
  const script = await readFile("extension/export.js", "utf8");

  // The access token stays inside the injected function; the popup never handles it.
  assert.doesNotMatch(client, /console\.|localStorage|sessionStorage|indexedDB|chrome\.storage|document\.cookie|sessionToken|postMessage|sendMessage|debugger/);
  assert.doesNotMatch(script, /accessToken|Authorization/);
});

test("the Gemini client never stores, logs or forwards the page token", async () => {
  const client = await readFile("extension/geminiClient.js", "utf8");
  const script = await readFile("extension/export.js", "utf8");

  // The page values stay inside the injected function, which reads only the scripts'
  // text; the popup never handles them.
  assert.doesNotMatch(client, /console\.|localStorage|sessionStorage|indexedDB|chrome\.storage|document\.cookie|postMessage|sendMessage|debugger|innerHTML|outerHTML|innerText/);
  assert.doesNotMatch(script, /SNlM0e|cfb2h|FdrFJe|WIZ_global_data/);
});

test("extension UI uses participant-friendly wording", async () => {
  const html = await readFile("extension/export.html", "utf8");

  assert.match(html, /<title>CompanionLink<\/title>/);
  assert.match(html, /<h1>CompanionLink<\/h1>/);
  assert.match(html, /<label for="participant-id">Participant ID<\/label>/);
  assert.match(html, /placeholder="Example: 040"/);
  assert.match(html, /Enter the participant ID, for example 040\./);
  assert.match(html, /The file will download as P040\.csv\./);
  assert.match(html, />Export Chat Log<\/button>/);
  assert.doesNotMatch(html, /\bPID\b/);
});

test("the Kindroid key field is hidden by default, masked and never autofilled", async () => {
  const html = await readFile("extension/export.html", "utf8");

  // Kindroid tab titles are generic, so the popup no longer shows one.
  assert.doesNotMatch(html, /id="chat"/);
  assert.match(html, /<div id="kindroid-key" hidden>/);
  assert.match(html, /<input id="api-key"[^>]*type="password"[^>]*autocomplete="off"/);
  // A hidden required input would block every Replika submit.
  assert.doesNotMatch(html, /<input id="api-key"[^>]*required/);
  // Privacy-note wording pinned October 16, 2026.
  assert.match(html, />Used only to download your chat history from Kindroid\. Your API key is never saved and is cleared when the export ends\.</);
});

test("the dates share a row only on Kindroid, so Replika keeps its stacked layout", async () => {
  const html = await readFile("extension/export.html", "utf8");

  assert.match(html, /<div class="dates">\s*<div>\s*<label for="from-date">[\s\S]*?<\/div>\s*<div>\s*<label for="to-date">[\s\S]*?<\/div>\s*<\/div>/);
  assert.match(html, /form\[data-platform="kindroid"\] \.dates \{[^}]*grid-template-columns: 1fr 1fr;/);
  // Unscoped, the dates stay stacked: no grid outside the Kindroid rule.
  assert.doesNotMatch(html, /\n\s*\.dates[^{]*\{[^}]*display:\s*grid/);
  const order = ["participant-id", "from-date", "to-date", "api-key", "export-button"].map((id) => html.indexOf(`id="${id}"`));
  assert.ok(order.every((index) => index >= 0));
  assert.deepEqual([...order].sort((a, b) => a - b), order);
});

test("extension UI requires From and To dates and submits one study window", async () => {
  const html = await readFile("extension/export.html", "utf8");
  const script = await readFile("extension/export.js", "utf8");

  assert.match(html, /<label for="from-date">From date<\/label>/);
  assert.match(html, /<input id="from-date"[^>]*type="date"[^>]*required>/);
  assert.match(html, /<label for="to-date">To date<\/label>/);
  assert.match(html, /<input id="to-date"[^>]*type="date"[^>]*required>/);
  assert.doesNotMatch(html, /date-range-hint/);
  assert.doesNotMatch(html, /Both dates are included\./);
  assert.doesNotMatch(html, /study-start-date/);
  assert.match(script, /import \{ createStudyWindow \} from "\.\/studyWindow\.js";/);
  assert.equal(script.match(/new Date\(\)/g)?.length, 1);
  assert.match(script, /startDate: fromDateInput\.value,\s+endDate: toDateInput\.value/);
  assert.match(script, /fromDateInput\.disabled = isWorking/);
  assert.match(script, /toDateInput\.disabled = isWorking/);
  assert.match(script, /exportHistory\(\{[\s\S]*studyWindow,/);
});

// Releases are packed from extension/, so the package carries its own copy of the license.
test("the extension package carries an exact copy of the project license", async () => {
  assert.equal(await readFile("extension/LICENSE", "utf8"), await readFile("LICENSE", "utf8"));
});
