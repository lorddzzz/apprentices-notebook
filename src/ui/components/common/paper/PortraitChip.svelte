<script lang="ts">
  import { APPRENTICES, MEMBERS, type MemberId } from '$data';
  import ApprenticePortrait from '../../study/ApprenticePortrait.svelte';

  let { member }: { member: MemberId } = $props();
  const def = $derived(APPRENTICES[member]);
</script>

<span class="member" style:color="var(--hue-{def.look.hue})">
  <span class="crop"><ApprenticePortrait {def} size={32} /></span>
  {MEMBERS[member].name}
</span>

<style>
  .member {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    vertical-align: middle;
    font-size: var(--type-md);
  }
  .crop {
    display: flex;
    flex: none;
    overflow: hidden;
    border-radius: 50%;
    box-shadow: 0 0 0 1px var(--home-paper), 0 0 0 2px currentColor;
  }
</style>
