import type { SavedTab, SavedTabGroup } from '../types';

// Check if chrome.tabs is available
function isChromeTabsAvailable(): boolean {
  return typeof chrome !== 'undefined' && 
         chrome.tabs !== undefined;
}

export const tabsService = {
  /**
   * Check if a URL is valid for saving
   */
  isValidUrl(url: string | undefined): boolean {
    if (!url) return false;
    
    // Exclude chrome:// URLs, extension URLs, and other special URLs
    const invalidPrefixes = [
      'chrome://',
      'chrome-extension://',
      'edge://',
      'about:',
      'view-source:',
    ];
    
    return !invalidPrefixes.some(prefix => url.startsWith(prefix));
  },

  /**
   * Get all currently open tabs (excluding invalid URLs)
   */
  async getCurrentTabs(): Promise<SavedTab[]> {
    if (!isChromeTabsAvailable()) {
      console.warn('Chrome tabs API not available');
      return [];
    }

    try {
      const tabs = await chrome.tabs.query({ currentWindow: true });
      return tabs
        .filter((tab) => this.isValidUrl(tab.url))
        .map((tab) => ({
          id: tab.id,
          url: tab.url || '',
          title: tab.title || 'Untitled',
          favIconUrl: tab.favIconUrl,
          pinned: tab.pinned,
          groupId: tab.groupId !== chrome.tabGroups.TAB_GROUP_ID_NONE ? tab.groupId : undefined,
        }));
    } catch (error) {
      console.error('Failed to get current tabs:', error);
      return [];
    }
  },

  /**
   * Get all current tab groups
   */
  async getCurrentTabGroups(): Promise<SavedTabGroup[]> {
    if (!isChromeTabsAvailable()) {
      console.warn('Chrome tabs API not available');
      return [];
    }

    try {
      const groups = await chrome.tabGroups.query({ windowId: chrome.windows.WINDOW_ID_CURRENT });
      return groups.map((group) => ({
        id: group.id,
        title: group.title,
        color: group.color,
        collapsed: group.collapsed,
      }));
    } catch (error) {
      console.error('Failed to get tab groups:', error);
      return [];
    }
  },

  /**
   * Open tabs from a workspace
   */
  async openTabs(tabs: SavedTab[]): Promise<void> {
    try {
      // Filter out invalid URLs before opening
      const validTabs = tabs.filter((tab) => this.isValidUrl(tab.url));
      
      for (const tab of validTabs) {
        await chrome.tabs.create({
          url: tab.url,
          pinned: tab.pinned,
          active: false,
        });
      }
    } catch (error) {
      console.error('Failed to open tabs:', error);
    }
  },

  /**
   * Close all tabs in current window
   */
  async closeAllTabs(): Promise<void> {
    try {
      const tabs = await chrome.tabs.query({ currentWindow: true });
      const tabIds = tabs.map((tab) => tab.id).filter((id) => id !== undefined) as number[];
      if (tabIds.length > 0) {
        await chrome.tabs.remove(tabIds);
      }
    } catch (error) {
      console.error('Failed to close tabs:', error);
    }
  },

  /**
   * Switch to a workspace (close current tabs and open workspace tabs)
   */
  async switchToWorkspace(tabs: SavedTab[], tabGroups?: SavedTabGroup[]): Promise<void> {
    try {
      // Filter out invalid URLs
      const validTabs = tabs.filter((tab) => this.isValidUrl(tab.url));
      
      if (validTabs.length === 0) {
        console.warn('No valid tabs to open in workspace');
        return;
      }

      // Get current tabs
      const currentTabs = await chrome.tabs.query({ currentWindow: true });
      
      // Open new tabs first
      const newTabs: chrome.tabs.Tab[] = [];
      const tabMapping: Map<number, SavedTab> = new Map();
      
      for (const savedTab of validTabs) {
        const newTab = await chrome.tabs.create({
          url: savedTab.url,
          pinned: savedTab.pinned,
          active: false,
        });
        newTabs.push(newTab);
        if (newTab.id) {
          tabMapping.set(newTab.id, savedTab);
        }
      }

      // Restore tab groups if provided
      if (tabGroups && tabGroups.length > 0) {
        await this.restoreTabGroups(newTabs, tabMapping, tabGroups);
      }

      // Activate the first new tab
      if (newTabs.length > 0 && newTabs[0].id) {
        await chrome.tabs.update(newTabs[0].id, { active: true });
      }

      // Close old tabs (except extension pages to avoid closing ourselves)
      const tabIdsToClose = currentTabs
        .filter((tab) => this.isValidUrl(tab.url))
        .map((tab) => tab.id)
        .filter((id) => id !== undefined) as number[];
      
      if (tabIdsToClose.length > 0) {
        await chrome.tabs.remove(tabIdsToClose);
      }
    } catch (error) {
      console.error('Failed to switch workspace:', error);
    }
  },

  /**
   * Open workspace in a new window
   */
  async openWorkspaceInNewWindow(tabs: SavedTab[], tabGroups?: SavedTabGroup[]): Promise<chrome.windows.Window | undefined> {
    try {
      // Filter out invalid URLs
      const validTabs = tabs.filter((tab) => this.isValidUrl(tab.url));
      
      if (validTabs.length === 0) {
        console.warn('No valid tabs to open in workspace');
        return;
      }

      // Create new window with about:blank first (we'll replace it)
      const newWindow = await chrome.windows.create({
        url: 'about:blank',
        focused: true,
        type: 'normal',
      });

      if (!newWindow || !newWindow.id) {
        throw new Error('Failed to create new window');
      }

      console.log(`Created new window ${newWindow.id}`);

      // Create all tabs in the new window (all inactive initially to avoid focus issues)
      const createdTabs: chrome.tabs.Tab[] = [];
      const tabMapping: Map<number, SavedTab> = new Map(); // Map new tab ID to saved tab data
      
      for (let i = 0; i < validTabs.length; i++) {
        const savedTab = validTabs[i];
        const newTab = await chrome.tabs.create({
          windowId: newWindow.id,
          url: savedTab.url,
          pinned: savedTab.pinned,
          active: false, // Keep all tabs inactive during creation
        });
        
        console.log(`Created tab ${newTab.id} in window ${newTab.windowId}: ${savedTab.url}`);
        
        if (newTab.id) {
          createdTabs.push(newTab);
          tabMapping.set(newTab.id, savedTab);
        }
      }

      // CRITICAL: Wait a bit for tabs to fully settle in the new window
      await new Promise(resolve => setTimeout(resolve, 100));

      // Verify tabs are in the correct window by re-querying
      const verifyTabs = await chrome.tabs.query({ windowId: newWindow.id });
      console.log(`Window ${newWindow.id} now has ${verifyTabs.length} tabs`);
      console.log('Tab IDs in window:', verifyTabs.map(t => t.id));

      // Remove the initial about:blank tab
      const blankTab = verifyTabs.find(tab => tab.url === 'about:blank');
      if (blankTab?.id) {
        console.log(`Removing blank tab ${blankTab.id}`);
        await chrome.tabs.remove(blankTab.id);
      }

      // Re-query to get fresh tab list after blank removal
      const finalTabs = await chrome.tabs.query({ windowId: newWindow.id });
      console.log(`After blank removal, window has ${finalTabs.length} tabs`);

      // Restore tab groups if provided (use fresh tab list from window)
      if (tabGroups && tabGroups.length > 0) {
        await this.restoreTabGroups(finalTabs, tabMapping, tabGroups, newWindow.id);
      }

      // NOW activate the first tab
      if (createdTabs.length > 0 && createdTabs[0].id) {
        await chrome.tabs.update(createdTabs[0].id, { active: true });
        // Ensure window has focus
        await chrome.windows.update(newWindow.id, { focused: true });
      }

      return newWindow;
    } catch (error) {
      console.error('Failed to open workspace in new window:', error);
    }
  },

  /**
   * Restore tab groups for newly created tabs
   */
  async restoreTabGroups(
    newTabs: chrome.tabs.Tab[], 
    tabMapping: Map<number, SavedTab>,
    savedGroups: SavedTabGroup[],
    targetWindowId?: number
  ): Promise<void> {
    try {
      console.log('Restoring tab groups:', savedGroups);
      console.log('Target window ID:', targetWindowId);
      console.log('Created tabs:', newTabs.length);
      console.log('Tab mapping size:', tabMapping.size);

      // Verify all tabs are in the target window
      if (targetWindowId) {
        const tabsInWrongWindow = newTabs.filter(tab => tab.windowId !== targetWindowId);
        if (tabsInWrongWindow.length > 0) {
          console.error(`WARNING: ${tabsInWrongWindow.length} tabs are in wrong window!`);
          console.error('Wrong window tabs:', tabsInWrongWindow.map(t => ({ id: t.id, windowId: t.windowId })));
        }
      }

      // Process each saved group
      for (const savedGroup of savedGroups) {
        console.log(`Processing group: ${savedGroup.title} (ID: ${savedGroup.id})`);
        
        // Find all tabs that belong to this group
        const tabIdsInGroup: number[] = [];
        
        for (const newTab of newTabs) {
          if (!newTab.id) continue;
          
          // Double-check tab is in correct window if specified
          if (targetWindowId && newTab.windowId !== targetWindowId) {
            console.warn(`Skipping tab ${newTab.id} - in window ${newTab.windowId}, expected ${targetWindowId}`);
            continue;
          }
          
          const savedTab = tabMapping.get(newTab.id);
          if (savedTab && savedTab.groupId === savedGroup.id) {
            tabIdsInGroup.push(newTab.id);
          }
        }

        console.log(`Found ${tabIdsInGroup.length} tabs for group ${savedGroup.title}`);

        if (tabIdsInGroup.length === 0) {
          console.warn(`No tabs found for group ${savedGroup.title}`);
          continue;
        }
        
        // Group the tabs
        const groupOptions: chrome.tabs.GroupOptions = {
          tabIds: tabIdsInGroup.length === 1 ? tabIdsInGroup[0] : tabIdsInGroup as [number, ...number[]]
        };
        
        const newGroupId = await chrome.tabs.group(groupOptions);
        
        console.log(`Created group ${newGroupId} for ${savedGroup.title}`);

        // Verify the group was created in the correct window
        if (targetWindowId) {
          const createdGroup = await chrome.tabGroups.get(newGroupId);
          console.log(`Group ${newGroupId} is in window ${createdGroup.windowId}`);
          if (createdGroup.windowId !== targetWindowId) {
            console.error(`ERROR: Group created in wrong window! Expected ${targetWindowId}, got ${createdGroup.windowId}`);
          }
        }

        // Update the group properties
        await chrome.tabGroups.update(newGroupId, {
          title: savedGroup.title || undefined,
          color: savedGroup.color,
          collapsed: savedGroup.collapsed || false,
        });

        console.log(`Updated group ${newGroupId} properties`);
      }
      
      console.log('Tab groups restoration complete');
    } catch (error) {
      console.error('Failed to restore tab groups:', error);
    }
  },
};
