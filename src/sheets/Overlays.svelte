<script lang="ts">
  import { type Overlay, overlays } from "../ui/overlay.svelte";
  import type { Component } from "svelte";
  import { context } from "../ui/context.svelte";
  import Pop from "../ui/Pop.svelte";
  import Ask from "./Ask.svelte";
  import Assistant from "./Assistant.svelte";
  import Command from "./Command.svelte";
  import DaySheet from "./DaySheet.svelte";
  import DoneSheet from "./DoneSheet.svelte";
  import EnergySheet from "./EnergySheet.svelte";
  import Focus from "./Focus.svelte";
  import FocusPill from "./FocusPill.svelte";
  import GoalSheet from "./GoalSheet.svelte";
  import GoalValue from "./GoalValue.svelte";
  import Fill from "./Fill.svelte";
  import HabitSheet from "./HabitSheet.svelte";
  import InboxSheet from "./InboxSheet.svelte";
  import MetricSheet from "./MetricSheet.svelte";
  import MetricsPick from "./MetricsPick.svelte";
  import Layer from "./Layer.svelte";
  import MoreSheet from "./MoreSheet.svelte";
  import OffDay from "./OffDay.svelte";
  import Phrases from "./Phrases.svelte";
  import ProfileSheet from "./ProfileSheet.svelte";
  import Settings from "./Settings.svelte";
  import SphereSheet from "./SphereSheet.svelte";
  import TaskSheet from "./TaskSheet.svelte";
  import TransferSheet from "./TransferSheet.svelte";
  import Unfinished from "./Unfinished.svelte";
  import WeekPlan from "./WeekPlan.svelte";
  import Wrapped from "./Wrapped.svelte";
  type Any = Component<{ o: any; close: () => void }>;
  const PARTS: Record<Overlay["kind"], Any> = { task: TaskSheet, habit: HabitSheet, goal: GoalSheet, goalValue: GoalValue, unfinished: Unfinished, done: DoneSheet, energy: EnergySheet, metric: MetricSheet, metrics: MetricsPick, phrases: Phrases, sphere: SphereSheet, day: DaySheet, wrapped: Wrapped, settings: Settings, assistant: Assistant, fill: Fill, inbox: InboxSheet, focus: Focus, plan: WeekPlan, command: Command, more: MoreSheet, offday: OffDay, profile: ProfileSheet, transfer: TransferSheet };
</script>
{#each overlays.list as o (o.key)}<Layer {o} Part={PARTS[o.kind]} />{/each}
{#if overlays.asking}<Ask />{/if}
{#if context.now}{#key context.now.n}<Pop items={context.now.items} at={context.now.at} place={context.now.place} focus={context.now.focus} onclose={() => (context.now = null)} />{/key}{/if}
<FocusPill />
