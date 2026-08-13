// Service worker: handles the toolbar button and context menus, and performs
// the file downloads requested by the content script.

// Cross-browser API shim (Chrome uses `chrome`, Firefox uses `browser`).
const api = typeof browser !== "undefined" ? browser : chrome;

const MENU_SAVE_SELECTION = "ai-resume-process-save-selection";
const MENU_SAVE_PAGE = "ai-resume-process-save-page";
const MENU_SETTINGS = "ai-resume-process-settings";

api.runtime.onInstalled.addListener(() => {
  clearMenus().then(createMenus);
});

function clearMenus() {
  try {
    const result = api.contextMenus.removeAll();
    return result && typeof result.then === "function"
      ? result
      : Promise.resolve();
  } catch {
    return Promise.resolve();
  }
}

function createMenus() {
  api.contextMenus.create({
    id: MENU_SAVE_SELECTION,
    title: "Save selection as job listing (Markdown)",
    contexts: ["selection"],
  });
  api.contextMenus.create({
    id: MENU_SAVE_PAGE,
    title: "Save page as job listing (Markdown)",
    contexts: ["page"],
  });
  api.contextMenus.create({
    id: MENU_SETTINGS,
    title: "AI-Resume-Process settings…",
    contexts: ["page"],
  });
}

api.action.onClicked.addListener((tab) => {
  if (tab && tab.id != null) saveForTab(tab.id);
});

api.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === MENU_SETTINGS) {
    api.runtime.openOptionsPage();
    return;
  }
  if (tab && tab.id != null) saveForTab(tab.id);
});

async function saveForTab(tabId) {
  try {
    await api.scripting.executeScript({
      target: { tabId },
      files: ["defaults.js", "content.js"],
    });
  } catch (err) {
    // Restricted pages (chrome://, addons.mozilla.org, the Web Store, …)
    // cannot be injected into.
    console.warn("[AI-Resume-Process] Cannot read this page:", err);
    flashBadge(tabId, "!");
  }
}

api.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message && message.type === "cli-ai-download") {
    const files = Array.isArray(message.files) ? message.files : [];
    Promise.all(
      files.map((f) => downloadMarkdown(f.content, f.filename))
    )
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: String(err) }));
    return true; // keep the message channel open for the async response
  }
  return false;
});

async function downloadMarkdown(content, filename) {
  const blob = new Blob([content], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  try {
    await api.downloads.download({ url, filename, saveAs: false });
  } finally {
    // Give the browser time to start the download before revoking the blob URL.
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
}

async function flashBadge(tabId, text) {
  try {
    await api.action.setBadgeText({ tabId, text });
    setTimeout(() => api.action.setBadgeText({ tabId, text: "" }), 1500);
  } catch {
    // ignore
  }
}
