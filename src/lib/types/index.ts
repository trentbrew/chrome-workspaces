export interface MenuItem {
  icon: string;
  label: string;
  action?: () => void;
}

// Tab types
export interface SavedTab {
  id?: number;
  url: string;
  title: string;
  favIconUrl?: string;
  pinned?: boolean;
  groupId?: number; // Chrome tab group ID
}

// Tab group types
export interface SavedTabGroup {
  id: number;
  title?: string;
  color: 'grey' | 'blue' | 'red' | 'yellow' | 'green' | 'pink' | 'purple' | 'cyan' | 'orange';
  collapsed: boolean;
}

// Workspace types
export interface Workspace {
  id: string;
  name: string;
  tabs: SavedTab[];
  tabGroups?: SavedTabGroup[]; // Tab groups to restore
  color?: string;
  icon?: string;
  createdAt: number;
  updatedAt: number;
  folderId?: string; // Optional parent folder ID
  windowId?: number; // Window that owns this workspace (for auto-sync isolation)
}

// Folder types
export interface Folder {
  id: string;
  name: string;
  parentId?: string; // For nested folders
  workspaceIds: string[]; // Workspaces directly in this folder
  childFolderIds: string[]; // Nested folders
  isExpanded: boolean;
  createdAt: number;
  updatedAt: number;
}

// Tree node for UI rendering
export type TreeNode = {
  id: string;
  type: 'folder' | 'workspace';
  name: string;
  isExpanded?: boolean;
  children?: TreeNode[];
  workspace?: Workspace;
  folder?: Folder;
  level: number;
}

// Storage schema
export interface StorageData {
  workspaces: Record<string, Workspace>;
  folders: Record<string, Folder>;
  rootFolderIds: string[]; // Top-level folders
  rootWorkspaceIds: string[]; // Workspaces not in any folder
  activeWorkspaceId?: string;
}