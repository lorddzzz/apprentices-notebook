<script lang="ts">
  import { FIRST_EVENING } from '$data/narration';
  import Sheet from '../common/Sheet.svelte';

  /**
   * The first evening's page. Its line sits on the header's paper note (DR3-1: a row of its own
   * pushed the whole Study down); the Study opens this page from that note.
   */
  interface Props {
    open: boolean;
    onclose: () => void;
  }

  let { open, onclose }: Props = $props();
</script>

<Sheet {open} title="The Leaning House" {onclose}>
  <div class="page" data-testid="first-evening-page">
    <p class="place">{FIRST_EVENING.place}</p>
    <p class="lamp">{FIRST_EVENING.lamp}</p>
    <p>{FIRST_EVENING.notebook}</p>
    <button type="button" class="pen" onclick={onclose} data-testid="first-evening-close">
      {FIRST_EVENING.dismiss}
    </button>
  </div>
</Sheet>

<style>
  .page {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    font-family: var(--font-serif);
    font-size: 19px;
    line-height: 26px;
  }
  .page p {
    margin: 0;
  }
  .place {
    line-height: 20px;
    font-size: 14px;
    opacity: 0.75;
  }
  .page .lamp {
    font-style: italic;
  }
  .pen {
    align-self: flex-start;
    min-height: var(--tap);
    padding: 0 var(--space-3);
    border: 0;
    border-radius: var(--radius);
    background: var(--ink);
    color: var(--parchment);
    font-family: inherit;
    font-size: 17px;
  }
</style>
