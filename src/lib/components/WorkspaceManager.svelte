<script lang="ts">
  import { onMount } from 'svelte';
  import type { Workspace, Folder, TreeNode, StorageData } from '../types';
  import { storage } from '../services/storage';
  import { tabsService } from '../services/tabs';

  import WorkspaceHeader from './WorkspaceHeader.svelte';
  import WorkspaceTreeNode from './WorkspaceTreeNode.svelte';
  import CreateWorkspaceModal from './CreateWorkspaceModal.svelte';
  import CreateFolderModal from './CreateFolderModal.svelte';
  import ContextMenu from './ContextMenu.svelte';

  // State management
  let storageData = $state<StorageData>({
    workspaces: {},
    folders: {},
    rootFolderIds: [],
    rootWorkspaceIds: [],
    activeWorkspaceId: undefined,
  });

  let treeNodes = $state<TreeNode[]>([]);
  let isLoading = $state(true);
  let showCreateModal = $state(false);
  let showFolderModal = $state(false);
  let showContextMenu = $state(false);
  let contextMenuData = $state<{ node: TreeNode; x: number; y: number } | null>(null);
  let isBlank = $state(false);

  // Form states
  let newWorkspaceName = $state('');
  let newWorkspaceColor = $state('blue');
  let newFolderName = $state('');
  let selectedFolderId = $state<string | null>(null);

  // Load data on mount
  onMount(async () => {
    await loadStorageData();
    isLoading = false;
  });

  async function loadStorageData() {
    storageData = await storage.get();
    buildTreeNodes();
  }

  function buildTreeNodes() {
    const nodes: TreeNode[] = [];

    // Add root folders
    storageData.rootFolderIds.forEach(folderId => {
      const folder = storageData.folders[folderId];
      if (folder) {
        nodes.push(createFolderNode(folder, 0));
      }
    });

    // Add root workspaces
    storageData.rootWorkspaceIds.forEach(workspaceId => {
      const workspace = storageData.workspaces[workspaceId];
      if (workspace) {
        nodes.push(createWorkspaceNode(workspace, 0));
      }
    });

    treeNodes = nodes;
  }

  function createFolderNode(folder: Folder, level: number): TreeNode {
    const children: TreeNode[] = [];

    // Add child folders
    folder.childFolderIds.forEach(childFolderId => {
      const childFolder = storageData.folders[childFolderId];
      if (childFolder) {
        children.push(createFolderNode(childFolder, level + 1));
      }
    });

    // Add workspaces in this folder
    folder.workspaceIds.forEach(workspaceId => {
      const workspace = storageData.workspaces[workspaceId];
      if (workspace) {
        children.push(createWorkspaceNode(workspace, level + 1));
      }
    });

    return {
      id: folder.id,
      type: 'folder',
      name: folder.name,
      isExpanded: folder.isExpanded,
      children,
      folder,
      level,
    };
  }

  function createWorkspaceNode(workspace: Workspace, level: number): TreeNode {
    return {
      id: workspace.id,
      type: 'workspace',
      name: workspace.name,
      workspace,
      level,
    };
  }

  function toggleFolder(node: TreeNode) {
    if (node.type === 'folder' && node.folder) {
      node.folder.isExpanded = !node.folder.isExpanded;
      node.isExpanded = node.folder.isExpanded;

      // Update storage
      storage.update(data => {
        data.folders[node.folder!.id] = node.folder!;
        return data;
      });
    }
  }

  async function createWorkspace(name: string, isBlank: boolean) {
    if (isBlank) {
      // Create blank workspace with no tabs
      const workspace: Workspace = {
        id: crypto.randomUUID(),
        name,
        tabs: [],
        color: newWorkspaceColor,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        folderId: selectedFolderId || undefined,
      };

      await storage.update(data => {
        data.workspaces[workspace.id] = workspace;

        if (selectedFolderId) {
          // Add to folder
          const folder = data.folders[selectedFolderId];
          if (folder && !folder.workspaceIds.includes(workspace.id)) {
            folder.workspaceIds.push(workspace.id);
            folder.updatedAt = Date.now();
          }
        } else {
          // Add to root
          if (!data.rootWorkspaceIds.includes(workspace.id)) {
            data.rootWorkspaceIds.push(workspace.id);
          }
        }

        return data;
      });
    } else {
      // Capture current tabs and groups
      const tabs = await tabsService.getCurrentTabs();
      const tabGroups = await tabsService.getCurrentTabGroups();

      if (tabs.length === 0) {
        throw new Error('No tabs to capture');
      }

      const workspace: Workspace = {
        id: crypto.randomUUID(),
        name,
        tabs,
        tabGroups,
        color: newWorkspaceColor,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        folderId: selectedFolderId || undefined,
      };

      await storage.update(data => {
        data.workspaces[workspace.id] = workspace;

        if (selectedFolderId) {
          // Add to folder
          const folder = data.folders[selectedFolderId];
          if (folder && !folder.workspaceIds.includes(workspace.id)) {
            folder.workspaceIds.push(workspace.id);
            folder.updatedAt = Date.now();
          }
        } else {
          // Add to root
          if (!data.rootWorkspaceIds.includes(workspace.id)) {
            data.rootWorkspaceIds.push(workspace.id);
          }
        }

        return data;
      });
    }

    await loadStorageData();
  }

  async function createFolder() {
    if (!newFolderName.trim()) return;

    const folder: Folder = {
      id: crypto.randomUUID(),
      name: newFolderName.trim(),
      workspaceIds: [],
      childFolderIds: [],
      isExpanded: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    await storage.update(data => {
      data.folders[folder.id] = folder;

      if (!data.rootFolderIds.includes(folder.id)) {
        data.rootFolderIds.push(folder.id);
      }

      return data;
    });

    await loadStorageData();
    showFolderModal = false;
    newFolderName = '';
  }

  async function switchToWorkspace(workspace: Workspace) {
    if (workspace.tabs.length === 0) {
      alert('This workspace is empty!');
      return;
    }

    await tabsService.openWorkspaceInNewWindow(workspace.tabs, workspace.tabGroups);
    storageData.activeWorkspaceId = workspace.id;

    await storage.update(data => {
      data.activeWorkspaceId = workspace.id;
      return data;
    });
  }

  async function deleteWorkspace(workspaceId: string) {
    if (!confirm('Are you sure you want to delete this workspace?')) return;

    await storage.update(data => {
      delete data.workspaces[workspaceId];

      // Remove from folders
      Object.values(data.folders).forEach(folder => {
        folder.workspaceIds = folder.workspaceIds.filter(id => id !== workspaceId);
        folder.updatedAt = Date.now();
      });

      // Remove from root
      data.rootWorkspaceIds = data.rootWorkspaceIds.filter(id => id !== workspaceId);

      return data;
    });

    await loadStorageData();
  }

  async function deleteFolder(folderId: string) {
    if (!confirm('Are you sure you want to delete this folder and all its contents?')) return;

    await storage.update(data => {
      const folder = data.folders[folderId];
      if (!folder) return data;

      // Delete all workspaces in this folder
      folder.workspaceIds.forEach(workspaceId => {
        delete data.workspaces[workspaceId];
      });

      // Delete all child folders recursively
      const deleteFolderRecursive = (id: string) => {
        const childFolder = data.folders[id];
        if (childFolder) {
          childFolder.childFolderIds.forEach(deleteFolderRecursive);
          delete data.folders[id];
        }
      };

      folder.childFolderIds.forEach(deleteFolderRecursive);

      delete data.folders[folderId];

      // Remove from parent or root
      if (folder.parentId) {
        const parentFolder = data.folders[folder.parentId];
        if (parentFolder) {
          parentFolder.childFolderIds = parentFolder.childFolderIds.filter(id => id !== folderId);
          parentFolder.updatedAt = Date.now();
        }
      } else {
        data.rootFolderIds = data.rootFolderIds.filter(id => id !== folderId);
      }

      return data;
    });

    await loadStorageData();
  }

  function handleContextMenu(event: CustomEvent) {
    contextMenuData = event.detail;
    showContextMenu = true;
  }

  function closeContextMenu() {
    showContextMenu = false;
    contextMenuData = null;
  }

  function handleEdit(node: TreeNode) {
    // TODO: Implement edit functionality
    console.log('Edit:', node);
  }

  function handleDelete(id: string) {
    const node = findNodeById(treeNodes, id);
    if (node?.type === 'workspace') {
      deleteWorkspace(id);
    } else if (node?.type === 'folder') {
      deleteFolder(id);
    }
  }

  function findNodeById(nodes: TreeNode[], id: string): TreeNode | null {
    for (const node of nodes) {
      if (node.id === id) return node;
      if (node.children) {
        const found = findNodeById(node.children, id);
        if (found) return found;
      }
    }
    return null;
  }

  function handleNewWorkspace(event: CustomEvent) {
    const { isBlank } = event.detail;
    showCreateModal = true;
    // The modal will handle the isBlank state internally
  }

  function handleNewFolder() {
    showFolderModal = true;
  }

  async function createFolderFromEvent(folderName: string) {
    await createFolderWithName(folderName);
  }

  async function createFolderWithName(name: string) {
    if (!name.trim()) return;

    const folder: Folder = {
      id: crypto.randomUUID(),
      name: name.trim(),
      workspaceIds: [],
      childFolderIds: [],
      isExpanded: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    await storage.update(data => {
      data.folders[folder.id] = folder;

      if (!data.rootFolderIds.includes(folder.id)) {
        data.rootFolderIds.push(folder.id);
      }

      return data;
    });

    await loadStorageData();
    showFolderModal = false;
  }
</script>

<div class="h-full flex flex-col bg-base-100">
  <WorkspaceHeader on:newWorkspace={handleNewWorkspace} on:newFolder={handleNewFolder} />

  <!-- Content -->
  <div class="flex-1 overflow-auto p-4">
    {#if isLoading}
      <div class="flex items-center justify-center h-full">
        <span class="loading loading-spinner loading-lg"></span>
      </div>
    {:else if treeNodes.length === 0}
      <div class="flex flex-col items-center justify-center h-full text-base-content/60">
        <svg class="w-16 h-16 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path>
        </svg>
        <h3 class="text-lg font-semibold mb-2">No workspaces yet</h3>
        <p class="text-center mb-4">Create your first workspace or capture your current tabs to get started.</p>
        <div class="flex gap-2">
          <button class="btn btn-primary btn-sm" onclick={() => showCreateModal = true}>
            Create Workspace
          </button>
          <button class="btn btn-secondary btn-sm" onclick={() => { isBlank = false; showCreateModal = true; }}>
            Capture Current Tabs
          </button>
        </div>
      </div>
    {:else}
      <div class="space-y-2">
        {#each treeNodes as node (node.id)}
          <WorkspaceTreeNode
            {node}
            isActive={node.id === storageData.activeWorkspaceId}
            onClick={switchToWorkspace}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onToggle={toggleFolder}
            on:contextMenu={handleContextMenu}
          />
        {/each}
      </div>
    {/if}
  </div>
</div>

<!-- Modals -->
<CreateWorkspaceModal
  isOpen={showCreateModal}
  {isBlank}
  onClose={() => showCreateModal = false}
  onCreate={(name, isBlank) => createWorkspace(name, isBlank)}
/>

<CreateFolderModal
  isOpen={showFolderModal}
  onClose={() => showFolderModal = false}
  on:create={(event) => createFolderFromEvent(event.detail)}
/>

<!-- Context Menu -->
{#if showContextMenu && contextMenuData}
  <ContextMenu
    node={contextMenuData.node}
    x={contextMenuData.x}
    y={contextMenuData.y}
    onClose={closeContextMenu}
    onDelete={() => handleDelete(contextMenuData!.node.id)}
    onRename={() => handleEdit(contextMenuData!.node)}
  />
{/if}
