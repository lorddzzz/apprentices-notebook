<script lang="ts">
  let { ondismiss }: { ondismiss: () => void } = $props();
</script>

<div class="hint" role="status">
  <span>Hold the notebook upright</span>
  <button type="button" class="tap" aria-label="Dismiss hint" onclick={ondismiss}>×</button>
</div>

<style>
  .hint {
    position: absolute;
    left: 50%;
    bottom: var(--space-2);
    transform: translateX(-50%);
    z-index: 50;
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: 0 0 0 var(--space-3);
    background: var(--parchment);
    color: var(--ink);
    border: 1px solid var(--ink);
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3);
    font-size: 0.9rem;
  }
  button {
    border: 0;
    background: transparent;
    font-size: 1.4rem;
    line-height: 1;
    cursor: pointer;
  }
</style>
