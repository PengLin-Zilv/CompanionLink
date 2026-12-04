import { ExportError } from "./errors.js";

export async function getReplikaInitMessage() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab?.id) {
    throw new ExportError("REP-TAB");
  }

  if (!isReplikaTabUrl(tab.url)) {
    throw new ExportError("REP-PAGE");
  }

  await ensureContentScript(tab.id);
  const response = await sendMessageToTab(tab.id, { type: "LINKLAB_REPLIKA_GET_INIT" });

  if (!response?.initMessage) {
    throw new ExportError("REP-INIT");
  }

  return response.initMessage;
}

export function isReplikaTabUrl(url) {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === "https:" && hostname === "my.replika.com";
  } catch {
    return false;
  }
}

async function ensureContentScript(tabId) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ["contentScript.js"]
    });
  } catch {
    // The manifest content script may already be present on Replika pages.
  }
}

// Chrome's own error, such as "Receiving end does not exist." for a tab opened before
// the extension was installed or updated, is replaced by a fixed one.
function sendMessageToTab(tabId, message) {
  return new Promise((resolve, reject) => {
    chrome.tabs.sendMessage(tabId, message, (response) => {
      if (chrome.runtime.lastError) {
        reject(new ExportError("REP-BRIDGE"));
        return;
      }

      resolve(response);
    });
  });
}
