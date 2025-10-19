/**
 * Background service worker for SPACES extension
 * Handles extension icon clicks to auto-open side panel
 */

// Listen for extension icon clicks
chrome.action.onClicked.addListener(async (tab) => {
  try {
    // Open the side panel for the current window
    if (tab.windowId) {
      await chrome.sidePanel.open({ windowId: tab.windowId });
    }
  } catch (error) {
    console.error('Failed to open side panel:', error);
  }
});

// Set up side panel behavior on installation
chrome.runtime.onInstalled.addListener(() => {
  console.log('SPACES extension installed');
});
