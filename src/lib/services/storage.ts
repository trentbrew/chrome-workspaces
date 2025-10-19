import type { StorageData } from '../types';

const STORAGE_KEY = 'spaces_data';

const defaultStorageData: StorageData = {
  workspaces: {},
  folders: {},
  rootFolderIds: [],
  rootWorkspaceIds: [],
  activeWorkspaceId: undefined,
};

// Check if chrome.storage is available
function isChromeStorageAvailable(): boolean {
  return typeof chrome !== 'undefined' && 
         chrome.storage !== undefined && 
         chrome.storage.local !== undefined;
}

export const storage = {
  /**
   * Get data from Chrome storage
   */
  async get(): Promise<StorageData> {
    if (!isChromeStorageAvailable()) {
      console.warn('Chrome storage API not available, using default data');
      return defaultStorageData;
    }

    try {
      const result = await chrome.storage.local.get(STORAGE_KEY);
      return result[STORAGE_KEY] || defaultStorageData;
    } catch (error) {
      console.error('Failed to get storage data:', error);
      return defaultStorageData;
    }
  },

  async set(data: StorageData): Promise<void> {
    if (!isChromeStorageAvailable()) {
      console.warn('Chrome storage API not available, skipping set operation');
      return;
    }

    try {
      await chrome.storage.local.set({ [STORAGE_KEY]: data });
    } catch (error) {
      console.error('Failed to set storage data:', error);
    }
  },

  async update(updater: (data: StorageData) => StorageData): Promise<void> {
    const current = await this.get();
    const updated = updater(current);
    await this.set(updated);
  },

  async clear(): Promise<void> {
    try {
      await chrome.storage.local.remove(STORAGE_KEY);
    } catch (error) {
      console.error('Failed to clear storage:', error);
    }
  },
};
