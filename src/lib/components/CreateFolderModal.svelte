<script lang="ts">
  import { createEventDispatcher } from 'svelte';

  interface Props {
    isOpen: boolean;
    onClose: () => void;
  }

  let { isOpen = $bindable(), onClose }: Props = $props();

  let folderName = $state('');
  let isCreating = $state(false);

  const dispatch = createEventDispatcher<{
    create: string;
  }>();

  async function handleCreate() {
    if (!folderName.trim()) return;

    isCreating = true;
    try {
      dispatch('create', folderName.trim());
      folderName = '';
      onClose();
    } catch (error) {
      console.error('Failed to create folder:', error);
    } finally {
      isCreating = false;
    }
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter' && !isCreating) {
      handleCreate();
    }
  }

  function handleClose() {
    if (!isCreating) {
      folderName = '';
      onClose();
    }
  }
</script>

<dialog class="modal" class:modal-open={isOpen}>
  <div class="modal-box">
    <h3 class="font-bold text-lg mb-4">Create New Folder</h3>
    
    <div class="form-control">
      <label class="label" for="folder-name">
        <span class="label-text">Folder Name</span>
      </label>
      <input
        id="folder-name"
        type="text"
        bind:value={folderName}
        onkeydown={handleKeydown}
        placeholder="e.g., Clients, Projects, Research"
        class="input input-bordered w-full"
        disabled={isCreating}
        autofocus
      />
      <label class="label">
        <span class="label-text-alt">Organize workspaces into folders</span>
      </label>
    </div>

    <div class="modal-action">
      <button class="btn btn-ghost" onclick={handleClose} disabled={isCreating}>
        Cancel
      </button>
      <button 
        class="btn btn-primary" 
        onclick={handleCreate} 
        disabled={!folderName.trim() || isCreating}
      >
        {#if isCreating}
          <span class="loading loading-spinner loading-sm"></span>
          Creating...
        {:else}
          Create Folder
        {/if}
      </button>
    </div>
  </div>
  <form method="dialog" class="modal-backdrop" onclick={handleClose}>
    <button>close</button>
  </form>
</dialog>
