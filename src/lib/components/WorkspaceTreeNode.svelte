<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { TreeNode, Workspace, Folder } from '../types';
  import FolderIcon from './icons/FolderIcon.svelte';

  interface Props {
    node: TreeNode;
    isActive?: boolean;
    onClick: (workspace: Workspace) => void;
    onEdit: (node: TreeNode) => void;
    onDelete: (id: string) => void;
    onToggle: (node: TreeNode) => void;
  }

  let { node, isActive = false, onClick, onEdit, onDelete, onToggle }: Props = $props();

  const dispatch = createEventDispatcher<{
    contextMenu: { node: TreeNode; x: number; y: number };
  }>();

  function handleClick() {
    if (node.type === 'workspace' && node.workspace) {
      onClick(node.workspace);
    }
  }

  function handleContextMenu(e: MouseEvent) {
    e.preventDefault();
    dispatch('contextMenu', {
      node,
      x: e.clientX,
      y: e.clientY,
    });
  }

  function handleEditClick(e: MouseEvent) {
    e.stopPropagation();
    onEdit(node);
  }

  function handleDeleteClick(e: MouseEvent) {
    e.stopPropagation();
    if (node.type === 'workspace') {
      onDelete(node.id);
    } else if (node.type === 'folder') {
      onDelete(node.id);
    }
  }

  function getWorkspaceCount(node: TreeNode): number {
    if (node.type === 'workspace') {
      return 1;
    }

    if (node.children) {
      return node.children.reduce((count, child) => {
        if (child.type === 'workspace') {
          count++;
        } else {
          count += getWorkspaceCount(child);
        }
        return count;
      }, 0);
    }

    return 0;
  }
</script>

<li>
  <button
    class="w-full flex items-center gap-2 rounded-lg transition-colors p-2 {isActive
      ? 'bg-primary text-primary-content hover:bg-primary/75'
      : 'hover:bg-base-300/75'}"
    onclick={handleClick}
    oncontextmenu={handleContextMenu}
  >
    {#if node.type === 'folder'}
      <button
        class="btn btn-ghost btn-xs p-1"
        onclick={(e) => { e.stopPropagation(); onToggle(node); }}
      >
        <svg
          class="w-3 h-3 transition-transform {node.isExpanded ? 'rotate-90' : ''}"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
        </svg>
      </button>

      <FolderIcon class="h-4 w-4 flex-shrink-0" />
      <span class="flex-1 text-left font-medium">{node.name}</span>
      <span class="text-xs opacity-70">
        {getWorkspaceCount(node)} Workspaces
      </span>
    {:else if node.type === 'workspace'}
      <div class="w-3 h-3 rounded-full bg-{node.workspace?.color || 'blue'} flex-shrink-0"></div>
      <span class="flex-1 text-left font-medium">{node.name}</span>
      <span class="text-xs opacity-70">
        {node.workspace?.tabs.length || 0} tabs
      </span>
    {/if}
  </button>

  <!-- Children (if expanded and has children) -->
  {#if node.isExpanded && node.children && node.children.length > 0}
    <ul class="ml-4 space-y-1">
      {#each node.children as childNode (childNode.id)}
        <svelte:self
          node={childNode}
          {isActive}
          {onClick}
          {onEdit}
          {onDelete}
          {onToggle}
          on:contextMenu
        />
      {/each}
    </ul>
  {/if}
</li>
