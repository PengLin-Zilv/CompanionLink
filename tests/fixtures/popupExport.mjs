// Run the real popup modules with only browser/network boundaries replaced.
// Usage: popupExport.mjs [close | malformed | repeat | badid | servererror | raw]; the
// last three put a synthetic account ID and token where a raw error would quote them.
const NativeDate = Date;
const scenario = process.argv[2];
const SECRET = "synthetic-account-id-zz synthetic-auth-token";
globalThis.Date = class extends NativeDate {
  constructor(...args) {
    super(...(args.length ? args : ["2026-09-09T12:00:00Z"]));
  }
};

let submit;
let downloadedBlob;
let filename;
const elements = new Map([
  ["#participant-id", { value: "040" }],
  ["#from-date", { value: "2026-09-07" }],
  ["#to-date", { value: "2026-09-07" }],
  ["#api-key", { value: "" }],
  ["#export-button", {}],
  // As in the DOM, the status reads as the text of the parts it is given; the code part
  // is kept to check it is the one that does not wrap.
  ["#status", { dataset: {}, replaceChildren(...parts) {
    this.textContent = parts.map((part) => part.textContent ?? part).join("");
    this.code = parts.find((part) => part.className === "code")?.textContent;
  } }],
  // Replika never scrolls the status into view (the reveal is Kindroid-only).
  ["#progress", { reveals: 0, scrollIntoView() { this.reveals += 1; } }],
  ["#export-form", { addEventListener(_event, listener) { submit = listener; } }]
]);
globalThis.document = {
  querySelector: (selector) => elements.get(selector),
  body: { append() {} },
  createElement: () => ({
    click() { filename = this.download; },
    remove() {}
  })
};
URL.createObjectURL = (blob) => { downloadedBlob = blob; return "blob:test"; };
URL.revokeObjectURL = () => {};

globalThis.chrome = {
  tabs: {
    query: async () => [{ id: 1, url: "https://my.replika.com/chat" }],
    sendMessage: (_id, _message, callback) => callback({ initMessage: JSON.stringify({
      event_name: "init", payload: {}, token: "fixture",
      auth: { user_id: scenario === "badid" ? SECRET : "10", auth_token: "fixture", device_id: "fixture" }
    }) })
  },
  scripting: { executeScript: async () => {} },
  runtime: {}
};

const message = (id, timestamp) => ({
  id, meta: { timestamp, nature: "Customer" }, content: { text: "Example" }
});
const batches = [
  [message("midday", "2026-09-07T12:00:00Z"), message("late", "2026-09-07T23:59:00Z")],
  [message("before", "2026-09-06T15:59:59Z"), message("early", "2026-09-07T06:59:59Z"),
    message("boundary", "2026-09-07T07:00:00Z")]
];
globalThis.WebSocket = class {
  constructor() {
    if (scenario === "raw") throw new Error(`Socket failed for ${SECRET}`);
    this.historyRequests = 0;
    queueMicrotask(() => this.onopen());
  }
  send(raw) {
    const request = JSON.parse(raw);
    let payload = {};
    if (request.event_name === "history" && scenario === "servererror") {
      queueMicrotask(() => this.onmessage({ data: JSON.stringify({
        event_name: "error", token: "fixture", payload: { error_message: SECRET }
      }) }));
      return;
    }
    if (request.event_name === "history") {
      this.historyRequests++;
      if (this.historyRequests === 2 && ["close", "malformed", "repeat"].includes(scenario)) {
        if (scenario === "close") {
          queueMicrotask(() => this.onclose?.());
          return;
        }
        payload = scenario === "repeat"
          ? { messages: [message("midday", "2026-09-07T12:00:00Z")] }
          : {};
        queueMicrotask(() => this.onmessage({ data: JSON.stringify({
          event_name: "history", token: "fixture", payload
        }) }));
        return;
      }
      // A setting change mid-export must not mix zones between batches.
      process.env.TZ = "America/New_York";
      payload = { messages: batches.shift() ?? [], message_reactions: [] };
    }
    queueMicrotask(() => this.onmessage({ data: JSON.stringify({
      event_name: request.event_name, token: "fixture", payload
    }) }));
  }
  close() {}
};

await import("../../extension/export.js");
await submit({ preventDefault() {} });
console.log(JSON.stringify({
  filename, csv: downloadedBlob ? await downloadedBlob.text() : null,
  status: elements.get("#status").textContent,
  code: elements.get("#status").code,
  tone: elements.get("#status").dataset.tone,
  disabled: ["#participant-id", "#from-date", "#to-date", "#export-button"]
    .map((selector) => elements.get(selector).disabled),
  progress: elements.get("#progress").textContent,
  reveals: elements.get("#progress").reveals
}));
