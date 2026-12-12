// Opens the real popup on a tab and reports what the participant sees before
// submitting. Usage: popupOpen.mjs <tab url>; --query-fails as the URL makes
// chrome.tabs.query reject.
const [url] = process.argv.slice(2);
const elements = new Map([
  ["#participant-id", {}],
  ["#from-date", {}],
  ["#to-date", {}],
  ["#api-key", {}],
  ["#export-button", {}],
  // As in the DOM, the status reads as the text of the parts it is given.
  ["#status", { dataset: {}, replaceChildren(...parts) { this.textContent = parts.map((part) => part.textContent ?? part).join(""); } }],
  ["#progress", {}],
  ["#kindroid-key", { hidden: true }],
  ["#export-form", { addEventListener() {}, dataset: {} }]
]);
globalThis.document = { querySelector: (selector) => elements.get(selector), createElement: () => ({}) };
globalThis.chrome = { tabs: { query: async () => {
  if (url === "--query-fails") throw new Error("No tab with id");
  return [{ id: 1, url }];
} } };

await import("../../extension/export.js");
await new Promise((resolve) => setTimeout(resolve, 0));
const element = (selector) => elements.get(selector);
console.log(JSON.stringify({
  keyHidden: element("#kindroid-key").hidden,
  platform: element("#export-form").dataset.platform ?? "",
  status: element("#status").textContent ?? "",
  tone: element("#status").dataset.tone ?? "",
  disabled: ["#participant-id", "#from-date", "#to-date", "#export-button"].map((s) => Boolean(element(s).disabled))
}));
