<script lang="ts">
  import { MEMBERS } from '$data';
  import { compiledFor, type Profile, roomsOf, type Trip } from '$engine';
  import { DISTRICT_UI, tripLinesFor } from '../../../districts';
  import RuneGlyph from '../../RuneGlyph.svelte';
  import Gauge from './Gauge.svelte';
  import Page from './Page.svelte';
  import PortraitChip from './PortraitChip.svelte';
  import SectionHeading from './SectionHeading.svelte';

  let { trip, profile }: { trip: Trip; profile: Profile } = $props();
  const Badge = $derived(DISTRICT_UI[trip.district]?.tripBadge);
</script>

<div data-testid="trip-status">
  <Page>
    <SectionHeading stamp="party">
      <span class="depth">
        Cleared <span class="num-lining">{trip.encounter + 1} / {roomsOf(trip).length}</span>
        · <span class="num-lining">{trip.loot.length}</span> {trip.loot.length === 1 ? 'find' : 'finds'}
      </span>
    </SectionHeading>
    {#if Badge}<Badge {trip} {profile} />{/if}
    {#each tripLinesFor(trip) as term, i (i)}
      <p class="term {term.status}" data-testid="trip-term">{term.text}</p>
    {/each}
    <table class="paper-table" aria-label="Party">
      <thead><tr><th>Party</th><th>HP</th><th>Charges</th></tr></thead>
      <tbody>
        {#each trip.party as member (member)}
          <tr data-member={member}>
            <td><PortraitChip {member} /></td>
            <td><Gauge kind="HP" value={trip.hp[member] ?? 0} max={MEMBERS[member].hp} /></td>
            <td>
              <div class="spells">
                {#each compiledFor(profile, member).spells as spell (spell.key)}
                  <span class="spell" data-spell={spell.source}>
                    <RuneGlyph rune={spell.source} dir={spell.path[0]?.dir} size={24} />
                    <Gauge kind="Charge" value={trip.charges[member]?.[spell.key] ?? 0} max={spell.charges} />
                  </span>
                {/each}
              </div>
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </Page>
</div>

<style>
  .num-lining {
    font-variant-caps: normal;
    font-variant-numeric: lining-nums;
    font-size: var(--type-md);
    letter-spacing: 0.02em;
  }
  /* UF-7: a tighter party table, so the find screen fits the phone without scrolling. */
  [data-testid='trip-status'] :global(.paper-table td) {
    padding-block: 3px;
  }
  .term {
    margin: 0 0 6px;
    font-size: var(--type-sm);
    font-style: italic;
  }
  .term.broken {
    color: var(--danger);
  }
  .spells {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 4px 8px;
  }
  .spell {
    display: flex;
    align-items: center;
    gap: 3px;
  }
</style>
