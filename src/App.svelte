<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { theme, initializeTheme } from './lib/stores/theme';
  import { tabSyncService } from './lib/services/tabSync';

  import Nav from './lib/components/Nav.svelte';
  import WorkspaceManager from './lib/components/WorkspaceManager.svelte';
  import Settings from './lib/components/Settings.svelte';

  let currentView = $state('workspaces');

  onMount(() => {
    initializeTheme();
    // Start auto-syncing tabs with active workspace
    tabSyncService.start();
  });

  onDestroy(() => {
    // Clean up tab sync listeners
    tabSyncService.stop();
  });

  function handleViewChange(view: string) {
    currentView = view;
  }
</script>

<div class="h-screen bg-base-100" data-theme={$theme}>
  <div class="flex flex-col h-full">
    <main class="flex-1 overflow-hidden">
      {#if currentView === 'workspaces'}
        <WorkspaceManager />
      {:else if currentView === 'settings'}
        <Settings />
      {:else if currentView === 'stats'}
        <div class="flex items-center justify-center h-full">
          <div class="text-center">
            <h2 class="text-2xl font-bold mb-2">Statistics</h2>
            <p class="text-base-content/60">Coming soon...</p>
          </div>
        </div>
      {/if}
    </main>
    <!-- <Nav activeView={currentView} onViewChange={handleViewChange} /> -->
  </div>
</div>
