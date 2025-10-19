<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { SavedTab, SavedTabGroup } from '../types';
  import { tabsService } from '../services/tabs';
  import TabIcon from './icons/TabIcon.svelte';

  interface Props {
    isOpen: boolean;
    isBlank?: boolean;
    onClose: () => void;
    onCreate: (name: string, isBlank: boolean) => void;
  }

  let { isOpen = $bindable(), isBlank = false, onClose, onCreate }: Props = $props();

  let workspaceName = $state('');
  let isCreating = $state(false);
  let currentTabs = $state<SavedTab[]>([]);
  let currentTabGroups = $state<any[]>([]);
  let isLoadingTabs = $state(false);

  // Group tabs by their groupId
  const groupedTabs = $derived(() => {
    if (!currentTabs.length) return [];

    const ungroupedTabs = currentTabs.filter(tab => !tab.groupId || tab.groupId === -1);
    const grouped = currentTabGroups.map(group => ({
      group,
      tabs: currentTabs.filter(tab => tab.groupId === group.id)
    })).filter(g => g.tabs.length > 0);

    return [...grouped, ...(ungroupedTabs.length > 0 ? [{ group: null, tabs: ungroupedTabs }] : [])];
  });

  // Load current tabs when modal opens (only if not blank mode)
  $effect(() => {
    if (isOpen && !isBlank) {
      loadCurrentTabs();
    } else if (isOpen && isBlank) {
      currentTabs = [];
      currentTabGroups = [];
    }
  });

  async function loadCurrentTabs() {
    isLoadingTabs = true;
    try {
      currentTabs = await tabsService.getCurrentTabs();
      currentTabGroups = await tabsService.getCurrentTabGroups();
    } catch (error) {
      console.error('Failed to load current tabs:', error);
      currentTabs = [];
      currentTabGroups = [];
    } finally {
      isLoadingTabs = false;
    }
  }

  // Map Chrome group colors to hex values
  function getGroupColor(color: string): string {
    const colorMap: Record<string, string> = {
      grey: '#5F6368',
      blue: '#1A73E8',
      red: '#D93025',
      yellow: '#F9AB00',
      green: '#188038',
      pink: '#D01884',
      purple: '#9334E6',
      cyan: '#007B83',
      orange: '#E8710A'
    };
    return colorMap[color] || colorMap.grey;
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter' && workspaceName.trim()) {
      handleCreate();
    }
  }

  async function handleCreate() {
    if (!workspaceName.trim()) return;

    isCreating = true;
    try {
      await onCreate(workspaceName.trim(), isBlank);
      workspaceName = '';
      onClose();
    } catch (error) {
      console.error('Failed to create workspace:', error);
    } finally {
      isCreating = false;
    }
  }

  function handleClose() {
    if (!isCreating) {
      workspaceName = '';
      onClose();
    }
  }
</script>

<dialog class="modal" class:modal-open={isOpen}>
  <div class="modal-box max-w-2xl">
    <h3 class="font-bold text-lg mb-2">
      {isBlank ? 'Create Blank Workspace' : 'Create New Workspace'}
    </h3>
    <p class="text-sm text-base-content/70 mb-6">
      {isBlank
        ? 'Create an empty workspace that you can populate with tabs later.'
        : 'A workspace saves a collection of browser tabs that you can switch between instantly.'
      }
    </p>

    <div class="form-control mb-6">
      <label class="label" for="workspace-name">
        <span class="label-text font-semibold">Workspace Name</span>
      </label>
      <input
        id="workspace-name"
        type="text"
        bind:value={workspaceName}
        onkeydown={handleKeydown}
        placeholder="e.g., Work, Personal, Research"
        class="input input-bordered w-full"
        disabled={isCreating}
      />
    </div>

    <!-- Current tabs preview (only show for non-blank workspaces) -->
    {#if !isBlank}
      <div class="bg-base-200 rounded-lg p-4 mb-6">
        <div class="flex items-center gap-2 mb-3">
          <TabIcon class="w-5 h-5 text-primary" />
          <h4 class="font-semibold">
            {#if isLoadingTabs}
              Loading tabs...
            {:else if currentTabs.length > 0}
              {currentTabs.length} {currentTabs.length === 1 ? 'tab' : 'tabs'} will be saved
            {:else}
              No tabs to save
            {/if}
          </h4>
        </div>

        {#if !isLoadingTabs && currentTabs.length > 0}
          <div class="space-y-3 max-h-64 overflow-y-auto">
            {#each groupedTabs() as { group, tabs }, groupIndex}
              {#if groupIndex < 3 || groupIndex === groupedTabs().length - 1}
                <!-- Group header if it has a group -->
                {#if group}
                  <div class="flex items-center gap-2 mb-1">
                    <div class="w-2 h-2 rounded-full" style="background-color: {getGroupColor(group.color)}"></div>
                    <span class="text-xs font-semibold text-base-content/70">
                      {group.title || 'Unnamed Group'} ({tabs.length})
                    </span>
                  </div>
                {/if}

                <!-- Tabs in this group (show max 3 per group) -->
                <div class="space-y-1.5 {group ? 'ml-3 pl-2 border-l-2' : ''}" style={group ? `border-color: ${getGroupColor(group.color)}` : ''}>
                  {#each tabs.slice(0, 3) as tab}
                    <div class="flex items-center gap-2 text-sm bg-base-100 rounded p-2">
                      {#if tab.favIconUrl}
                        <img src={tab.favIconUrl} alt="" class="w-4 h-4 flex-shrink-0" />
                      {:else}
                        <div class="w-4 h-4 bg-base-300 rounded flex-shrink-0"></div>
                      {/if}
                      <span class="truncate flex-1">{tab.title}</span>
                    </div>
                  {/each}
                  {#if tabs.length > 3}
                    <div class="text-xs text-base-content/50 pl-2">
                      + {tabs.length - 3} more
                    </div>
                  {/if}
                </div>
              {/if}
            {/each}

            {#if groupedTabs().length > 3}
              <div class="text-sm text-base-content/60 text-center pt-2 border-t border-base-300">
                + {groupedTabs().length - 3} more {groupedTabs().length - 3 === 1 ? 'group' : 'groups'}
              </div>
            {/if}
          </div>
        {/if}
      </div>
    {/if}

    <div class="modal-action">
      <button class="btn btn-ghost" onclick={handleClose} disabled={isCreating}>
        Cancel
      </button>
      <button
        class="btn btn-primary"
        onclick={handleCreate}
        disabled={!workspaceName.trim() || isCreating || (!isBlank && currentTabs.length === 0)}
      >
        {#if isCreating}
          <span class="loading loading-spinner loading-sm"></span>
          Creating...
        {:else if isBlank}
          <TabIcon class="w-4 h-4" />
          Create Blank Workspace
        {:else}
          <TabIcon class="w-4 h-4" />
          Save {currentTabs.length} {currentTabs.length === 1 ? 'Tab' : 'Tabs'}
        {/if}
      </button>
    </div>
  </div>
  <form method="dialog" class="modal-backdrop" onclick={handleClose}>
    <button>close</button>
  </form>
</dialog>
