<script lang="ts">
  interface Props {
    class?: string;
    size?: number;
  }

  let { class: className = 'w-6 h-6', size }: Props = $props();

  const sizeStyle = size ? `width: ${size}px; height: ${size}px;` : '';
</script>

<svg
  xmlns="http://www.w3.org/2000/svg"
  fill="none"
  viewBox="0 0 24 24"
  stroke-width="1.5"
  stroke="currentColor"
  class={className}
  style={sizeStyle}
>
  <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
</svg>
