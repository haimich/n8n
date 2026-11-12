<script setup lang="ts">
import type { NodeProps } from '@vue-flow/core';
import { computed } from 'vue';

import { STEP_SIZES } from '../../diagrams.constants';
import type { StepNodeData } from '../../diagrams.types';
import StepHandles from './StepHandles.vue';

const props = defineProps<NodeProps<StepNodeData>>();

const step = computed(() => props.data.step);
const size = computed(() => ({
	width: `${STEP_SIZES[step.value.kind].width}px`,
	height: `${STEP_SIZES[step.value.kind].height}px`,
}));
</script>

<template>
	<div
		:class="{
			[$style.event]: true,
			[$style.end]: step.kind === 'end',
			[$style.start]: step.kind === 'start',
			[$style.selected]: data.selected,
		}"
		:style="size"
		:data-test-id="`diagram-${step.kind}-node`"
	>
		<span v-if="step.name" :class="$style.label">{{ step.name }}</span>
		<StepHandles />
	</div>
</template>

<style module lang="scss">
.event {
	position: relative;
	box-sizing: border-box;
	border: 2px solid var(--color--foreground--shade-1);
	border-radius: var(--radius--full);
	background: var(--color--background--light-3);
}

.end {
	border-width: 4px;
}

// The flow leaves a start event downwards, so its label goes to the right.
.start .label {
	top: 50%;
	left: calc(100% + var(--spacing--2xs));
	transform: translateY(-50%);
}

.selected {
	outline: 2px solid var(--color--text);
	outline-offset: 3px;
}

.label {
	position: absolute;
	top: calc(100% + var(--spacing--4xs));
	left: 50%;
	transform: translateX(-50%);
	max-width: 240px;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
	font-size: var(--font-size--2xs);
	color: var(--color--text);
}
</style>
