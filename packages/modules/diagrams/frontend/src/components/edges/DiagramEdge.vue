<script setup lang="ts">
import type { EdgeProps } from '@vue-flow/core';
import {
	BaseEdge,
	EdgeLabelRenderer,
	getBezierPath,
	getSmoothStepPath,
	Position,
} from '@vue-flow/core';
import { computed } from 'vue';

import type { FlowEdgeData } from '../../diagrams.types';

const props = defineProps<EdgeProps<FlowEdgeData>>();
const emit = defineEmits<{ select: [id: string] }>();

const isReminder = computed(() => props.data.flow.kind === 'reminder');

const path = computed(() => {
	const params = {
		sourceX: props.sourceX,
		sourceY: props.sourceY,
		sourcePosition: props.sourcePosition,
		targetX: props.targetX,
		targetY: props.targetY,
		targetPosition: props.targetPosition,
	};
	return isReminder.value
		? getBezierPath(params)
		: getSmoothStepPath({ ...params, borderRadius: 0, offset: 24 });
});

const DIRECTIONS: Record<Position, { x: number; y: number }> = {
	[Position.Top]: { x: 0, y: -1 },
	[Position.Right]: { x: 1, y: 0 },
	[Position.Bottom]: { x: 0, y: 1 },
	[Position.Left]: { x: -1, y: 0 },
};

/** BPMN marks the default flow of a gateway with a short slash near its source. */
const defaultMarker = computed(() => {
	if (!props.data.isDefault) return undefined;
	const d = DIRECTIONS[props.sourcePosition];
	const cx = props.sourceX + d.x * 14;
	const cy = props.sourceY + d.y * 14;
	const px = -d.y;
	const py = d.x;
	const ox = px * 6 + d.x * 4;
	const oy = py * 6 + d.y * 4;
	return `M ${cx - ox} ${cy - oy} L ${cx + ox} ${cy + oy}`;
});

// Our own marker, because Vue Flow writes the marker colour into an attribute, where a CSS
// variable does not resolve.
const markerId = computed(() => `diagram-arrow-${props.id}`);

// `fill` is inline, not only in Vue Flow's stylesheet, so that the PNG export keeps it.
const edgeStyle = computed(() => ({
	fill: 'none',
	stroke: props.data.selected ? 'var(--color--text)' : 'var(--color--text--tint-1)',
	strokeWidth: props.data.selected ? 2 : 1.5,
	strokeDasharray: isReminder.value ? '4 4' : undefined,
	opacity: isReminder.value ? 0.8 : 1,
}));

const showLabel = computed(() => !isReminder.value && props.data.flow.label.length > 0);
</script>

<template>
	<g>
		<defs>
			<marker
				:id="markerId"
				viewBox="0 0 10 10"
				refX="9"
				refY="5"
				markerWidth="7"
				markerHeight="7"
				orient="auto-start-reverse"
			>
				<path d="M 0 0 L 10 5 L 0 10 z" :style="{ fill: edgeStyle.stroke }" />
			</marker>
		</defs>
		<BaseEdge
			:id="id"
			:path="path[0]"
			:marker-end="`url(#${markerId})`"
			:style="edgeStyle"
			:interaction-width="16"
		/>
		<path
			v-if="defaultMarker"
			:d="defaultMarker"
			:style="{ stroke: edgeStyle.stroke, strokeWidth: 1.5 }"
			fill="none"
		/>
		<EdgeLabelRenderer v-if="showLabel">
			<div
				:class="{ [$style.label]: true, [$style.selected]: data.selected }"
				:style="{ transform: `translate(-50%, -50%) translate(${path[1]}px, ${path[2]}px)` }"
				data-test-id="diagram-edge-label"
				@click="emit('select', id)"
			>
				{{ data.flow.label }}
			</div>
		</EdgeLabelRenderer>
	</g>
</template>

<style module lang="scss">
.label {
	position: absolute;
	padding: var(--spacing--5xs) var(--spacing--3xs);
	border-radius: var(--radius--sm);
	background: var(--color--background--light-2);
	color: var(--color--text);
	font-size: var(--font-size--2xs);
	white-space: nowrap;
	pointer-events: all;
	cursor: pointer;
}

.selected {
	outline: 1px solid var(--color--text);
}
</style>
