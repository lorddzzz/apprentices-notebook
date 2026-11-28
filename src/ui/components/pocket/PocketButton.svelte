<script lang="ts">
  /** FT-24. The header's notebook icon. The parent decides what a tap does (toggle its controller). */
  interface Props {
    onclick: () => void;
    label?: string;
    disabled?: boolean;
  }

  let { onclick, label = 'Pocket notebook', disabled = false }: Props = $props();
</script>

<button
  type="button"
  class="pocket-button"
  aria-label={label}
  {disabled}
  data-testid="pocket-button"
  {onclick}
>
  <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false">
    <path
      d="M5.5 3.5h13v17h-13zM9 3.5v17M12 8h4"
      fill="none"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
</button>

<style>
  .pocket-button {
    display: grid;
    flex: none;
    place-items: center;
    min-width: var(--tap);
    min-height: var(--tap);
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    cursor: pointer;
  }
  .pocket-button:focus-visible {
    outline: 3px solid var(--select);
    outline-offset: 1px;
  }
  .pocket-button:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .pocket-button:active:not(:disabled) {
    transform: translateY(1px);
  }
</style>
