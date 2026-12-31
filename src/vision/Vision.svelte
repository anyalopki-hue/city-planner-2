<script lang="ts">
  import { store } from "../lib/store.svelte";
  import AllHabits from "./AllHabits.svelte";
  import Energy from "./Energy.svelte";
  import Goals from "./Goals.svelte";
  import Habits from "./Habits.svelte";
  import LifeBalance from "./LifeBalance.svelte";
  import Numbers from "./Numbers.svelte";
  import Quote from "./Quote.svelte";
  import Tasks from "./Tasks.svelte";
  const plain = $derived(store.s.hidden.includes("quote"));
</script>

<main class="screen vision" class:plain>
  <h1 class="sr">Vision</h1>
  {#if !plain}<Quote />{/if}
  <Numbers wide={plain} /><Tasks /><Habits /><LifeBalance /><AllHabits /><Goals /><Energy />
</main>

<style>
  .vision { display: grid; gap: var(--gap); height: 100vh; height: 100dvh; min-height: 828px; padding-bottom: 18px; grid-template-columns: 1.045fr 1.03fr 1.125fr .99fr; grid-template-rows: minmax(0, 222fr) minmax(0, 284fr) minmax(0, 331fr); grid-template-areas: "quote quote num num" "tasks habits life all" "goals energy life all"; }
  .vision.plain { grid-template-areas: "num num num num" "tasks habits life all" "goals energy life all"; grid-template-rows: auto minmax(0, 310fr) minmax(0, 350fr); }
  .vision :global(.panel) { min-width: 0; min-height: 0; padding: 22px var(--pad) var(--pad); }
  .vision :global(.a-quote) { grid-area: quote; } .vision :global(.a-num) { grid-area: num; } .vision :global(.a-tasks) { grid-area: tasks; } .vision :global(.a-habits) { grid-area: habits; } .vision :global(.a-life) { grid-area: life; } .vision :global(.a-all) { grid-area: all; } .vision :global(.a-goals) { grid-area: goals; } .vision :global(.a-energy) { grid-area: energy; }
  .vision :global(.a-num) { --at: 45ms; } .vision :global(.a-tasks) { --at: 90ms; } .vision :global(.a-habits) { --at: 135ms; } .vision :global(.a-life) { --at: 180ms; } .vision :global(.a-all) { --at: 225ms; } .vision :global(.a-goals) { --at: 270ms; } .vision :global(.a-energy) { --at: 315ms; }
  @media (max-height: 850px) and (min-width: 1101px) { .vision { min-height: 760px; grid-template-rows: 188px minmax(0, 270fr) minmax(0, 306fr); } .vision :global(.panel) { padding-top: 18px; } }
  @media (max-width: 1100px) and (min-width: 761px) { .vision, .vision.plain { height: auto; min-height: 0; grid-template-columns: 1fr 1fr; grid-template-rows: auto; grid-template-areas: "quote quote" "num num" "tasks habits" "goals energy" "life all"; } .vision.plain { grid-template-areas: "num num" "tasks habits" "goals energy" "life all"; } .vision :global(.a-quote) { min-height: 190px; } .vision :global(.a-tasks), .vision :global(.a-habits) { min-height: 290px; } .vision :global(.a-goals), .vision :global(.a-energy) { min-height: 336px; } }
  @media (max-width: 760px) { .vision, .vision.plain { display: flex; flex-direction: column; height: auto; min-height: 100dvh; gap: 12px; } .vision :global(.a-num) { order: 1; } .vision :global(.a-tasks) { order: 2; } .vision :global(.a-life) { order: 3; } .vision :global(.a-goals) { order: 4; } .vision :global(.a-energy) { order: 5; } .vision :global(.a-habits) { order: 6; } .vision :global(.a-all) { order: 7; } }
</style>
