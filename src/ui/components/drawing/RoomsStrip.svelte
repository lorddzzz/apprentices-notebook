<script lang="ts">
  /**
   * The rooms this page will make, one thumbnail per room of the trip's length (the last is the
   * heart's). Vector only: a drawn room's real layout is made on the trip, not here.
   */
  interface Props {
    length: number;
  }

  let { length }: Props = $props();
  const rooms = $derived(Array.from({ length }, (_, i) => i));
</script>

<div class="rooms" data-testid="drawing-rooms" role="img" aria-label="{length} rooms, the last is the heart">
  {#each rooms as i (i)}
    <svg class="room" viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
      <rect x="3" y="3" width="34" height="34" class="wall" />
      {#if i === length - 1}
        <circle cx="20" cy="20" r="7" class="core" />
      {:else}
        <path d="M3 20 H37 M20 3 V37" class="grid" />
      {/if}
    </svg>
  {/each}
</div>

<style>
  .rooms {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    height: 56px;
    margin-top: var(--space-2);
    padding: 0 var(--space-2);
    border: 1px solid var(--world-line);
    border-radius: var(--radius);
    overflow-x: auto;
  }
  .room {
    flex: none;
  }
  .wall {
    fill: var(--parchment-dark);
    stroke: var(--ink);
    stroke-width: 2;
  }
  .grid {
    fill: none;
    stroke: var(--ink-faint);
    stroke-width: 1;
    stroke-dasharray: 3 3;
  }
  .core {
    fill: var(--lamp);
    stroke: var(--ink);
    stroke-width: 2;
  }
</style>
