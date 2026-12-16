chrome.runtime.onInstalled.addListener(() => {
  // Clicking the extension icon opens the side panel
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
});

// Keyboard shortcut (Ctrl+Shift+K) to open the palette
chrome.commands.onCommand.addListener((command, tab) => {
  if (command === "open-palette" && tab?.windowId !== undefined) {
    chrome.sidePanel.open({ windowId: tab.windowId });
  }
});