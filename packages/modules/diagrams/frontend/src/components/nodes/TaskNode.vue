<script setup lang="ts">
import { N8nIcon } from '@n8n/design-system';
import { useI18n } from '@n8n/i18n';
import type { NodeProps } from '@vue-flow/core';
import { computed } from 'vue';

import { STEP_SIZES, TASK_TYPE_ICONS } from '../../diagrams.constants';
import type { StepNodeData } from '../../diagrams.types';
import { isHumanAutonomy, laneColorVar } from '../../diagrams.utils';
import AutonomyBadge from '../AutonomyBadge.vue';
import StepHandles from './StepHandles.vue';

const props = defineProps<NodeProps<StepNodeData>>();
const i18n = useI18n();

const step = computed(() => props.data.step);
const isHuman = computed(() => isHumanAutonomy(step.value.autonomy));
const style = computed(() => ({
	'--lane-color': laneColorVar(props.data.color),
	width: `${STEP_SIZES.task.width}px`,
	height: `${STEP_SIZES.task.height}px`,
}));
</script>

<template>
	<div
		:class="{
			[$style.task]: true,
			[$style.human]: isHuman,
			[$style.external]: step.external,
			[$style.selected]: data.selected,
		}"
		:data-human-checkpoint="isHuman"
		:style="style"
		data-test-id="diagram-task-node"
	>
		<div
			v-if="step.isReminder"
			:class="$style.reminder"
			:title="step.schedule || i18n.baseText('diagrams.step.reminder')"
		>
			<N8nIcon icon="clock" size="large" />
		</div>
		<div :class="$style.icons">
			<N8nIcon :icon="TASK_TYPE_ICONS[step.taskType]" size="small" />
			<N8nIcon v-if="step.external" icon="arrow-up-right" size="small" />
		</div>
		<span :class="$style.name">{{ step.name || i18n.baseText('diagrams.step.untitled') }}</span>
		<AutonomyBadge :class="$style.badge" :level="step.autonomy" />
		<StepHandles />
	</div>
</template>

<style module lang="scss">
.task {
	position: relative;
	box-sizing: border-box;
	display: flex;
	align-items: center;
	justify-content: center;
	padding: var(--spacing--xs) var(--spacing--lg);
	border: 2px solid var(--lane-color);
	border-radius: var(--radius--lg);
	background: color-mix(in srgb, var(--lane-color) 28%, var(--color--background--light-3));
	color: var(--color--text);
}

// Human checkpoints keep the lane colour on a thick border only, so they stand out from tinted agent steps.
.human {
	border-width: 4px;
	background: var(--color--background--light-3);
}

.external {
	border-style: dashed;
}

.selected {
	outline: 2px solid var(--color--text);
	outline-offset: 2px;
}

.icons {
	position: absolute;
	top: var(--spacing--3xs);
	left: var(--spacing--2xs);
	display: flex;
	gap: var(--spacing--4xs);
	color: var(--color--text--tint-1);
}

.name {
	font-size: var(--font-size--sm);
	font-weight: var(--font-weight--bold);
	text-align: center;
	line-height: 1.2;
	overflow: hidden;
	display: -webkit-box;
	-webkit-line-clamp: 2;
	-webkit-box-orient: vertical;
}

.badge {
	position: absolute;
	right: var(--spacing--2xs);
	bottom: var(--spacing--3xs);
	font-size: var(--font-size--3xs);
}

.reminder {
	position: absolute;
	top: 50%;
	right: calc(100% + var(--spacing--2xs));
	transform: translateY(-50%);
	display: flex;
	align-items: center;
	justify-content: center;
	width: var(--spacing--xl);
	height: var(--spacing--xl);
	border: 2px solid var(--color--foreground--shade-1);
	border-radius: var(--radius--full);
	background: var(--color--background--light-3);
	color: var(--color--text);
}
</style>
