import type { StorageData, Workspace } from '../types';
import { storage } from './storage';
import { tabsService } from './tabs';

export interface TabSyncService {
  start(): Promise<void>;
  stop(): Promise<void>;
  isRunning(): boolean;
}

class TabSyncServiceImpl implements TabSyncService {
  private isRunningFlag = false;
  private currentWorkspace: Workspace | null = null;
  private tabUpdateListener?: () => void;
  private windowFocusListener?: () => void;

  async start(): Promise<void> {
    if (this.isRunningFlag) {
      console.log('Tab sync service is already running');
      return;
    }

    try {
      console.log('Starting tab sync service...');

      // Load current storage data
      const data = await storage.get();
      this.currentWorkspace = data.activeWorkspaceId
        ? data.workspaces[data.activeWorkspaceId] || null
        : null;

      // Listen for tab updates
      if (chrome.tabs?.onUpdated) {
        this.tabUpdateListener = () => this.handleTabUpdate();
        chrome.tabs.onUpdated.addListener(this.tabUpdateListener);
      }

      // Listen for window focus changes (to detect when user switches workspaces)
      if (chrome.windows?.onFocusChanged) {
        this.windowFocusListener = () => this.handleWindowFocusChange();
        chrome.windows.onFocusChanged.addListener(this.windowFocusListener);
      }

      this.isRunningFlag = true;
      console.log('Tab sync service started successfully');
    } catch (error) {
      console.error('Failed to start tab sync service:', error);
      throw error;
    }
  }

  async stop(): Promise<void> {
    if (!this.isRunningFlag) {
      console.log('Tab sync service is not running');
      return;
    }

    try {
      console.log('Stopping tab sync service...');

      // Remove listeners
      if (this.tabUpdateListener && chrome.tabs?.onUpdated) {
        chrome.tabs.onUpdated.removeListener(this.tabUpdateListener);
        this.tabUpdateListener = undefined;
      }

      if (this.windowFocusListener && chrome.windows?.onFocusChanged) {
        chrome.windows.onFocusChanged.removeListener(this.windowFocusListener);
        this.windowFocusListener = undefined;
      }

      this.isRunningFlag = false;
      this.currentWorkspace = null;

      console.log('Tab sync service stopped successfully');
    } catch (error) {
      console.error('Failed to stop tab sync service:', error);
      throw error;
    }
  }

  isRunning(): boolean {
    return this.isRunningFlag;
  }

  private async handleTabUpdate(): Promise<void> {
    if (!this.currentWorkspace) {
      return;
    }

    try {
      // Get current tabs
      const currentTabs = await tabsService.getCurrentTabs();
      const currentTabGroups = await tabsService.getCurrentTabGroups();

      // Update workspace if tabs have changed significantly
      const workspaceTabsChanged = this.hasTabsChanged(this.currentWorkspace.tabs, currentTabs);
      const workspaceGroupsChanged = this.haveGroupsChanged(this.currentWorkspace.tabGroups || [], currentTabGroups);

      if (workspaceTabsChanged || workspaceGroupsChanged) {
        console.log('Tabs changed, updating workspace...');

        await storage.update(data => {
          const workspace = data.workspaces[this.currentWorkspace!.id];
          if (workspace) {
            workspace.tabs = currentTabs;
            workspace.tabGroups = currentTabGroups;
            workspace.updatedAt = Date.now();
          }
          return data;
        });

        // Update local reference
        this.currentWorkspace.tabs = currentTabs;
        this.currentWorkspace.tabGroups = currentTabGroups;
        this.currentWorkspace.updatedAt = Date.now();
      }
    } catch (error) {
      console.error('Failed to handle tab update:', error);
    }
  }

  private async handleWindowFocusChange(): Promise<void> {
    try {
      // Check if we need to switch active workspace based on the current window
      const data = await storage.get();
      const currentWindow = await chrome.windows.getCurrent();

      // Find workspace that matches this window
      for (const workspace of Object.values(data.workspaces)) {
        if (workspace.windowId === currentWindow.id) {
          if (data.activeWorkspaceId !== workspace.id) {
            console.log(`Switching active workspace to ${workspace.name} for window ${currentWindow.id}`);

            await storage.update(storageData => {
              storageData.activeWorkspaceId = workspace.id;
              return storageData;
            });

            this.currentWorkspace = workspace;
          }
          break;
        }
      }
    } catch (error) {
      console.error('Failed to handle window focus change:', error);
    }
  }

  private hasTabsChanged(oldTabs: any[], newTabs: any[]): boolean {
    if (oldTabs.length !== newTabs.length) {
      return true;
    }

    // Simple comparison - in a real implementation, you'd want more sophisticated diffing
    for (let i = 0; i < oldTabs.length; i++) {
      if (oldTabs[i].url !== newTabs[i].url || oldTabs[i].title !== newTabs[i].title) {
        return true;
      }
    }

    return false;
  }

  private haveGroupsChanged(oldGroups: any[], newGroups: any[]): boolean {
    if (oldGroups.length !== newGroups.length) {
      return true;
    }

    // Simple comparison
    for (let i = 0; i < oldGroups.length; i++) {
      if (oldGroups[i].title !== newGroups[i].title || oldGroups[i].color !== newGroups[i].color) {
        return true;
      }
    }

    return false;
  }
}

// Export singleton instance
export const tabSyncService = new TabSyncServiceImpl();
