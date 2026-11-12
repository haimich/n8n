<script setup lang="ts">
import { useI18n } from '@n8n/i18n';
import { computed } from 'vue';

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
}>();

const i18n = useI18n();

const bounds = computed(() => getLaneBounds(props.lanes));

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
			:class="{ [$style.lane]: true, [$style.selected]: b.lane.id === selectedLaneId }"
			:style="{
				'--lane-color': laneColorVar(b.lane.color),
				left: `${b.x}px`,
				width: `${b.width}px`,
				height: `${height}px`,
			}"
		>
			<button
				type="button"
				:class="$style.header"
				:style="{ height: `${LANE_HEADER_HEIGHT}px` }"
				data-test-id="diagram-lane-header"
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
	cursor: pointer;
	pointer-events: all;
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
