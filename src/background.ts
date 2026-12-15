chrome.runtime.onInstalled.addListener(() => {
  // Al pulsar el icono de la extensión se abre el panel lateral
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
});

// Atajo de teclado (Ctrl+Shift+K) para abrir la paleta
chrome.commands.onCommand.addListener((command, tab) => {
  if (command === "open-palette" && tab?.windowId !== undefined) {
    chrome.sidePanel.open({ windowId: tab.windowId });
  }
});