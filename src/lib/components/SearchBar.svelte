<script lang="ts">
  import { workspaceStore } from '../stores/workspace.svelte';

  let searchValue = $state('');

  function handleInput(event: Event) {
    const target = event.target as HTMLInputElement;
    searchValue = target.value;
    workspaceStore.setSearchQuery(searchValue);
  }

  function clearSearch() {
    searchValue = '';
    workspaceStore.setSearchQuery('');
  }
</script>

<div class="relative px-4 py-3">
  <div class="relative">
    <div class="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        stroke-width="1.5"
        stroke="currentColor"
        class="w-5 h-5 text-base-content/50"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
        />
      </svg>
    </div>
    <input
      type="text"
      value={searchValue}
      oninput={handleInput}
      placeholder="Search workspaces..."
      class="input input-bordered w-full pl-10 pr-10"
    />
    {#if searchValue}
      <button
        onclick={clearSearch}
        class="absolute inset-y-0 right-0 flex items-center pr-3 hover:text-error"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          stroke-width="1.5"
          stroke="currentColor"
          class="w-5 h-5"
        >
          <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    {/if}
  </div>
</div>
