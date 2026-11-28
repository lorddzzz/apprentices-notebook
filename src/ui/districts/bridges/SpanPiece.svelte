<script lang="ts">
  import { bridgeArtOf } from './board';

  interface Props {
    data: unknown;
    size: number;
  }

  let { data, size }: Props = $props();
  const k = $derived(size / 100);
  const art = $derived(bridgeArtOf(data));
  /** sound = full stone; chipped = worn but standing; cracked = cut off from every pier; collapsing = broken (0 stone), about to go. */
  const state = $derived(
    art.stone <= 0 ? 'collapsing' : art.cracked ? 'cracked' : art.stone < art.max ? 'chipped' : 'sound',
  );
</script>

<!--
  A span tile (BR-14, UD-8): one slab of arch-stone laid flat over the fog. Four states, told apart by
  OUTLINE alone (greyscale-safe): sound is a closed rounded slab with an unbroken heavy edge; chipped
  keeps a solid edge but a corner is bitten off and a hairline runs in; cracked is split by a
  zig-zag fracture off the centre line into two dashed halves with a gap; collapsing is three tilted
  shards with a dotted edge and crumbs falling away. The centre of the tile is kept clear so a unit
  standing on it stays legible. Decorative: ink and parchment only (the red cracked-section outline
  is a tactical signal drawn by BridgeSignals).
-->
<g transform="scale({k})" data-piece-art="bridges:span" data-stone-state={state}>
  {#if state === 'sound'}
    <rect x="5" y="9" width="90" height="82" rx="6" fill="var(--parchment-deep)" stroke="var(--ink-soft)" stroke-width="3.5" />
    <path d="M5 50H95M50 9V50M30 50V91M72 50V91" stroke="var(--ink-soft)" stroke-width="2.2" opacity="0.55" />
    <rect x="9" y="13" width="82" height="74" rx="4" fill="none" stroke="var(--parchment)" stroke-width="2" opacity="0.7" />
  {:else if state === 'chipped'}
    <path d="M5 15Q5 9 11 9H62L70 20L84 18L95 26V85Q95 91 89 91H11Q5 91 5 85Z" fill="var(--parchment-deep)" stroke="var(--ink-soft)" stroke-width="3.5" stroke-linejoin="round" />
    <path d="M5 50H95M50 9V50M30 50V91M72 50V91" stroke="var(--ink-soft)" stroke-width="2.2" opacity="0.45" />
    <path d="M62 9L56 30L66 42L58 58" fill="none" stroke="var(--ink)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M70 20L84 18L95 26" fill="none" stroke="var(--parchment)" stroke-width="2" opacity="0.8" />
  {:else if state === 'cracked'}
    <g transform="translate(-2 1)">
      <path d="M5 15Q5 9 11 9H34L26 34L40 50L28 66L34 91H11Q5 91 5 85Z" fill="var(--parchment-dark)" stroke="var(--ink-soft)" stroke-width="3.5" stroke-linejoin="round" stroke-dasharray="9 5" />
    </g>
    <g transform="translate(2 -1)">
      <path d="M42 9H89Q95 9 95 15V85Q95 91 89 91H38L32 66L44 50L30 34Z" fill="var(--parchment-dark)" stroke="var(--ink-soft)" stroke-width="3.5" stroke-linejoin="round" stroke-dasharray="9 5" />
    </g>
    <path d="M34 8L26 34L40 50L28 66L35 93" fill="none" stroke="var(--ink)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
  {:else}
    <g transform="rotate(-9 25 50) translate(-5 3)">
      <path d="M8 18L34 10L30 48L12 86L6 84Z" fill="var(--parchment-dark)" stroke="var(--ink-soft)" stroke-width="3.5" stroke-linejoin="round" stroke-dasharray="1 6" stroke-linecap="round" />
    </g>
    <g transform="rotate(7 60 70) translate(2 6)">
      <path d="M40 40L66 34L74 60L62 88L38 80Z" fill="var(--parchment-dark)" stroke="var(--ink-soft)" stroke-width="3.5" stroke-linejoin="round" stroke-dasharray="1 6" stroke-linecap="round" />
    </g>
    <g transform="rotate(12 82 28) translate(5 -3)">
      <path d="M66 10L92 14L94 36L74 32Z" fill="var(--parchment-dark)" stroke="var(--ink-soft)" stroke-width="3.5" stroke-linejoin="round" stroke-dasharray="1 6" stroke-linecap="round" />
    </g>
    <path d="M44 54l-3 5M52 66l-2 6M26 62l-4 6M84 66l3 7" fill="none" stroke="var(--ink)" stroke-width="3.5" stroke-linecap="round" />
  {/if}
</g>
