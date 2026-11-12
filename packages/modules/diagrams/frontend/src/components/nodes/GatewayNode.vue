<script setup lang="ts">
import { N8nIcon } from '@n8n/design-system';
import type { NodeProps } from '@vue-flow/core';
import { computed } from 'vue';

import { STEP_SIZES } from '../../diagrams.constants';
import type { StepNodeData } from '../../diagrams.types';
import StepHandles from './StepHandles.vue';

const props = defineProps<NodeProps<StepNodeData>>();

const size = computed(() => ({
	width: `${STEP_SIZES.gateway.width}px`,
	height: `${STEP_SIZES.gateway.height}px`,
}));
</script>

<template>
	<div :class="$style.gateway" :style="size" data-test-id="diagram-gateway-node">
		<div :class="{ [$style.diamond]: true, [$style.selected]: props.data.selected }">
			<N8nIcon icon="x" size="large" :class="$style.icon" />
		</div>
		<span v-if="props.data.step.name" :class="$style.label">{{ props.data.step.name }}</span>
		<StepHandles />
	</div>
</template>

<style module lang="scss">
.gateway {
	position: relative;
	display: flex;
	align-items: center;
	justify-content: center;
}

.diamond {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 64%;
	height: 64%;
	transform: rotate(45deg);
	border: 2px solid var(--color--foreground--shade-1);
	background: var(--color--background--light-3);
	color: var(--color--text);
}

.icon {
	transform: rotate(-45deg);
}

.selected {
	outline: 2px solid var(--color--text);
	outline-offset: 3px;
}

.label {
	// BPMN puts the question at the top right of the gateway. There it stays clear of the
	// flow that comes in from the top and of the flows that leave to the sides.
	position: absolute;
	bottom: 75%;
	left: 75%;
	width: max-content;
	max-width: 200px;
	padding: var(--spacing--5xs) var(--spacing--3xs);
	border: var(--border-width) solid var(--color--foreground);
	border-radius: var(--radius--sm);
	background: var(--color--background--light-3);
	color: var(--color--text);
	font-size: var(--font-size--2xs);
	font-weight: var(--font-weight--medium);
	line-height: 1.3;
	pointer-events: none;
}
</style>
