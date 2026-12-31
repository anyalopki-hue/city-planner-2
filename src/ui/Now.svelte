<script lang="ts">
  import Icon from "./Icon.svelte";
  /** The sign in a date label that a press leads back to today. It is there only while another time is shown. */
</script>
<span class="now" aria-hidden="true"><Icon name="undo" size={14} stroke={2.1} /></span>
<style>.now { display: inline-flex; vertical-align: -1px; margin-left: 7px; opacity: .72; animation: come .2s var(--ease); } @keyframes come { from { opacity: 0; } }</style>
