<script setup lang="ts">
import { useI18n } from '@n8n/i18n';
import { computed, ref } from 'vue';

import { getLaneBounds } from '../composables/useLaneAssignment';
import { LANE_HEADER_HEIGHT, LANE_WIDTH_STEP, MIN_LANE_WIDTH } from '../diagrams.constants';
import type { Lane } from '../diagrams.types';
import { laneColorVar } from '../diagrams.utils';

const props = defineProps<{
	lanes: Lane[];
	height: number;
	zoom: number;
	selectedLaneId?: string;
}>();

const emit = defineEmits<{
	select: [laneId: string];
	resize: [laneId: string, width: number];
	move: [laneId: string, toIndex: number];
}>();

/** Screen pixels the pointer moves before a press on a header counts as a drag. */
const DRAG_THRESHOLD = 4;

const i18n = useI18n();

const bounds = computed(() => getLaneBounds(props.lanes));

const drag = ref<{ laneId: string; fromIndex: number; toIndex: number; delta: number } | null>(
	null,
);

/** Where the dragged lane would land: before the lane whose left edge this returns. */
const dropX = computed(() => {
	if (!drag.value || drag.value.toIndex === drag.value.fromIndex) return undefined;
	const { laneId, toIndex } = drag.value;
	const others = bounds.value.filter((b) => b.lane.id !== laneId);
	const next = others[toIndex];
	if (next) return next.x;
	const last = others[others.length - 1];
	return last ? last.x + last.width : undefined;
});

function getDropIndex(laneId: string, delta: number) {
	const dragged = bounds.value.find((b) => b.lane.id === laneId);
	if (!dragged) return 0;
	const center = dragged.x + dragged.width / 2 + delta;
	return bounds.value.filter((b) => b.lane.id !== laneId && b.x + b.width / 2 < center).length;
}

function onHeaderPointerDown(event: PointerEvent, lane: Lane) {
	if (event.button !== 0) return;
	const startX = event.clientX;
	const fromIndex = props.lanes.findIndex((l) => l.id === lane.id);
	const header = event.currentTarget;
	if (header instanceof HTMLElement) header.setPointerCapture(event.pointerId);

	const onMove = (moveEvent: PointerEvent) => {
		if (!drag.value && Math.abs(moveEvent.clientX - startX) < DRAG_THRESHOLD) return;
		const delta = (moveEvent.clientX - startX) / props.zoom;
		drag.value = { laneId: lane.id, fromIndex, toIndex: getDropIndex(lane.id, delta), delta };
	};
	const onUp = () => {
		window.removeEventListener('pointermove', onMove);
		window.removeEventListener('pointerup', onUp);
		if (drag.value && drag.value.toIndex !== fromIndex) emit('move', lane.id, drag.value.toIndex);
		drag.value = null;
	};
	window.addEventListener('pointermove', onMove);
	window.addEventListener('pointerup', onUp);
}

function onResizeStart(event: PointerEvent, lane: Lane) {
	const startX = event.clientX;
	const startWidth = lane.width;
	const handle = event.currentTarget;
	if (handle instanceof HTMLElement) handle.setPointerCapture(event.pointerId);

	const onMove = (moveEvent: PointerEvent) => {
		const delta = (moveEvent.clientX - startX) / props.zoom;
		const width = Math.round((startWidth + delta) / LANE_WIDTH_STEP) * LANE_WIDTH_STEP;
		if (width !== lane.width) emit('resize', lane.id, Math.max(MIN_LANE_WIDTH, width));
	};
	const onUp = () => {
		window.removeEventListener('pointermove', onMove);
		window.removeEventListener('pointerup', onUp);
	};
	window.addEventListener('pointermove', onMove);
	window.addEventListener('pointerup', onUp);
}
</script>

<template>
	<div :class="$style.layer" data-test-id="diagram-lanes">
		<div
			v-for="b in bounds"
			:key="b.lane.id"
			:class="{
				[$style.lane]: true,
				[$style.selected]: b.lane.id === selectedLaneId,
				[$style.dragging]: b.lane.id === drag?.laneId,
			}"
			:style="{
				'--lane-color': laneColorVar(b.lane.color),
				left: `${b.x}px`,
				width: `${b.width}px`,
				height: `${height}px`,
				transform: b.lane.id === drag?.laneId ? `translateX(${drag.delta}px)` : undefined,
			}"
		>
			<button
				type="button"
				:class="$style.header"
				:style="{ height: `${LANE_HEADER_HEIGHT}px` }"
				:title="i18n.baseText('diagrams.lane.dragHint')"
				data-test-id="diagram-lane-header"
				@pointerdown.stop.prevent="onHeaderPointerDown($event, b.lane)"
				@click="emit('select', b.lane.id)"
			>
				{{ b.lane.name || i18n.baseText('diagrams.lane.untitled') }}
			</button>
			<div
				:class="$style.resize"
				data-test-id="diagram-lane-resize"
				@pointerdown.stop.prevent="onResizeStart($event, b.lane)"
			/>
		</div>
		<div
			v-if="dropX !== undefined"
			:class="$style.dropIndicator"
			:style="{ left: `${dropX}px`, height: `${height}px` }"
			data-test-id="diagram-lane-drop-indicator"
		/>
	</div>
</template>

<style module lang="scss">
// Sits under edges and nodes inside the zoomed pane, so lanes pan and zoom with the diagram.
.layer {
	position: absolute;
	top: 0;
	left: 0;
	z-index: -1;
	pointer-events: none;
}

.lane {
	position: absolute;
	top: 0;
	box-sizing: border-box;
	border-right: var(--border-width) solid var(--color--background);
	border-radius: var(--radius--sm);
	background: color-mix(in srgb, var(--lane-color) 14%, var(--color--background--light-2));
}

.selected {
	outline: 2px solid var(--lane-color);
	outline-offset: -2px;
}

// The dragged lane floats above its neighbours. Its steps follow on drop.
.dragging {
	z-index: 1;
	opacity: 0.8;
	box-shadow: var(--shadow--dark);
}

.dropIndicator {
	position: absolute;
	top: 0;
	width: var(--spacing--4xs);
	transform: translateX(-50%);
	border-radius: var(--radius--full);
	background: var(--color--primary);
}

.header {
	all: unset;
	box-sizing: border-box;
	display: flex;
	align-items: center;
	justify-content: center;
	width: 100%;
	color: var(--color--text);
	font-size: var(--font-size--md);
	font-weight: var(--font-weight--bold);
	cursor: grab;
	pointer-events: all;

	.dragging & {
		cursor: grabbing;
	}
}

.resize {
	position: absolute;
	top: 0;
	right: calc(-1 * var(--spacing--4xs));
	width: var(--spacing--2xs);
	height: 100%;
	cursor: col-resize;
	pointer-events: all;

	&:hover {
		background: color-mix(in srgb, var(--lane-color) 50%, transparent);
	}
}
</style>
