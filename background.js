async function sendToActiveTab(message) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.id) return;
  try {
    await chrome.tabs.sendMessage(tab.id, message);
  } catch (_) {
    // Ignore if no content script on the page.
  }
}

chrome.commands.onCommand.addListener((command) => {
  if (command === "fetch-cache") {
    sendToActiveTab({ type: "EASY_CACHE_RUN" });
  }
});
