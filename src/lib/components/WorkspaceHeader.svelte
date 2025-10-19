<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import PlusIcon from './icons/PlusIcon.svelte';

  const dispatch = createEventDispatcher<{
    newWorkspace: { isBlank?: boolean };
    newFolder: void;
  }>();

  function handleNewWorkspace(isBlank = false) {
    dispatch('newWorkspace', { isBlank });
  }

  function handleNewFolder() {
    dispatch('newFolder');
  }
</script>

<div class="p-4 border-b border-base-300">
  <div class="flex items-center justify-between">
    <h1 class="text-2xl font-bold">Workspaces</h1>

    <div class="dropdown dropdown-end">
      <button
        tabindex="0"
        role="button"
        class="btn btn-sm btn-primary gap-2"
        aria-label="Create new workspace or folder"
      >
        <PlusIcon class="w-4 h-4" />
        New
      </button>

      <ul
        tabindex="0"
        class="dropdown-content menu bg-base-100 rounded-box z-[1] w-64 p-2 shadow"
      >
        <!-- Regular Workspace -->
        <li>
          <button
            class="flex flex-col items-start p-3 hover:bg-base-200 transition-colors"
            onclick={() => handleNewWorkspace(false)}
          >
            <div class="font-semibold flex items-center gap-2">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
              </svg>
              New Workspace
            </div>
            <div class="text-xs text-base-content/60 mt-1">
              From current tabs
            </div>
          </button>
        </li>

        <!-- Blank Workspace -->
        <li>
          <button
            class="flex flex-col items-start p-3 hover:bg-base-200 transition-colors"
            onclick={() => handleNewWorkspace(true)}
          >
            <div class="font-semibold flex items-center gap-2">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path>
              </svg>
              Blank Workspace
            </div>
            <div class="text-xs text-base-content/60 mt-1">
              Start fresh
            </div>
          </button>
        </li>

        <!-- Divider -->
        <li class="divider my-1"></li>

        <!-- New Folder -->
        <li>
          <button
            class="flex flex-col items-start p-3 hover:bg-base-200 transition-colors"
            onclick={handleNewFolder}
          >
            <div class="font-semibold flex items-center gap-2">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path>
              </svg>
              New Folder
            </div>
            <div class="text-xs text-base-content/60 mt-1">
              Organize workspaces
            </div>
          </button>
        </li>
      </ul>
    </div>
  </div>
</div>
