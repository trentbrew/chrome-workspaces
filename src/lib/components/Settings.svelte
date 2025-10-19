<script lang="ts">
  import ThemeToggle from './ThemeToggle.svelte';
</script>

<div class="p-6">
  <h2 class="text-2xl font-bold mb-6">Settings</h2>
  
  <div class="space-y-6">
    <!-- Theme Settings -->
    <div class="card bg-base-200">
      <div class="card-body">
        <h3 class="card-title text-lg">Appearance</h3>
        <div class="flex items-center justify-between">
          <div>
            <p class="font-medium">Theme</p>
            <p class="text-sm text-base-content/60">Choose your preferred color theme</p>
          </div>
          <ThemeToggle />
        </div>
      </div>
    </div>

    <!-- Storage Info -->
    <div class="card bg-base-200">
      <div class="card-body">
        <h3 class="card-title text-lg">Storage</h3>
        <div class="space-y-2">
          <div class="flex justify-between">
            <span class="text-sm">Workspaces stored locally</span>
          </div>
          <div class="text-sm text-base-content/60">
            Your workspaces are saved in Chrome's local storage
          </div>
        </div>
      </div>
    </div>

    <!-- About -->
    <div class="card bg-base-200">
      <div class="card-body">
        <h3 class="card-title text-lg">About</h3>
        <div class="space-y-2 text-sm">
          <p><strong>SPACES</strong> - Workspace Manager</p>
          <p class="text-base-content/60">Organize your browser tabs into workspaces</p>
        </div>
      </div>
    </div>
  </div>
</div>
