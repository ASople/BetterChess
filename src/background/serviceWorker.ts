import { DEFAULT_CONFIG, loadConfig, saveConfig } from '../storage/chromeStorage';
import type { ExtensionMessage } from '../types/messages';

chrome.runtime.onInstalled.addListener(async () => {
  const existing = await loadConfig();
  await saveConfig({ ...DEFAULT_CONFIG, ...existing });
});

chrome.runtime.onMessage.addListener((message: ExtensionMessage, _sender, sendResponse) => {
  if (message?.type === 'OPEN_ARENA') {
    const query = new URLSearchParams();
    if (message.botId) query.set('botId', message.botId);
    if (message.famousId) query.set('famousId', message.famousId);
    if (message.legacyId) query.set('legacyId', message.legacyId);
    if (message.tab) query.set('tab', message.tab);

    const qs = query.toString();
    const url = chrome.runtime.getURL(`arena.html${qs ? `?${qs}` : ''}`);
    chrome.tabs.create({ url });
    sendResponse({ ok: true });
    return true;
  }

  if (message?.type === 'TOGGLE_PANEL') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (!tab?.id) {
        sendResponse({ ok: false });
        return;
      }
      chrome.tabs.sendMessage(tab.id, { type: 'TOGGLE_PANEL' }, (res) => {
        if (chrome.runtime.lastError || !res?.ok) {
          sendResponse({ ok: false });
        } else {
          sendResponse({ ok: true });
        }
      });
    });
    return true;
  }

  return false;
});
