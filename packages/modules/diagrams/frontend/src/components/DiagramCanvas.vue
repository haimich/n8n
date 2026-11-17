<script setup lang="ts">
import type { Connection, Edge, Node, NodeDragEvent } from '@vue-flow/core';
import { ConnectionMode, useVueFlow, VueFlow } from '@vue-flow/core';
import { Controls } from '@vue-flow/controls';
import { useEventListener } from '@vueuse/core';
import { computed } from 'vue';

import { DIAGRAM_FLOW_ID } from '../diagrams.constants';
import { useFitDiagram } from '../composables/useFitDiagram';
import { useDiagramsStore } from '../diagrams.store';
import type { FlowEdgeData, StepNodeData } from '../diagrams.types';
import { isHandleSide } from '../diagrams.utils';
import DiagramEdge from './edges/DiagramEdge.vue';
import LaneLayer from './LaneLayer.vue';
import EventNode from './nodes/EventNode.vue';
import GatewayNode from './nodes/GatewayNode.vue';
import TaskNode from './nodes/TaskNode.vue';

/**
 * Pixels the pointer can move before a press counts as a drag. A small jitter while
 * clicking must still select the step. Snapping happens on drop in the store, because
 * Vue Flow's live snapping makes a jitter either 0 or a full grid cell, never a click.
 */
const DRAG_THRESHOLD = 4;

const store = useDiagramsStore();
const { viewport } = useVueFlow(DIAGRAM_FLOW_ID);
const { fitDiagram } = useFitDiagram();

const nodes = computed<Array<Node<StepNodeData>>>(() =>
	store.steps.map((step) => ({
		id: step.id,
		type: step.kind === 'start' || step.kind === 'end' ? 'event' : step.kind,
		position: { ...step.position },
		data: {
			step,
			color: store.getLaneOfStep(step)?.color ?? 'slate',
			selected: store.selection?.type === 'step' && store.selection.id === step.id,
		},
	})),
);

const edges = computed<Array<Edge<FlowEdgeData>>>(() =>
	store.flows.map((flow) => ({
		id: flow.id,
		type: 'diagram',
		source: flow.source,
		target: flow.target,
		sourceHandle: flow.sourceHandle,
		targetHandle: flow.targetHandle,
		data: {
			flow,
			isDefault: store.getStep(flow.source)?.defaultFlowId === flow.id,
			selected: store.selection?.type === 'flow' && store.selection.id === flow.id,
		},
	})),
);

function onNodeDragStop({ nodes: dragged }: NodeDragEvent) {
	for (const node of dragged) {
		store.moveStep(node.id, node.position);
	}
}

function onConnect(connection: Connection) {
	const flow = store.connect(
		connection.source,
		connection.target,
		isHandleSide(connection.sourceHandle) ? connection.sourceHandle : undefined,
		isHandleSide(connection.targetHandle) ? connection.targetHandle : undefined,
	);
	if (flow) store.select({ type: 'flow', id: flow.id });
}

function isEditableTarget(target: EventTarget | null) {
	return (
		target instanceof HTMLElement &&
		(target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
	);
}

function hasTextSelection() {
	const selection = window.getSelection();
	return selection !== null && !selection.isCollapsed;
}

useEventListener(document, 'keydown', (event: KeyboardEvent) => {
	// Inside a field the browser's own undo and clipboard apply.
	if (isEditableTarget(event.target)) return;

	if ((event.metaKey || event.ctrlKey) && !event.altKey) {
		const key = event.key.toLowerCase();
		const handled =
			(key === 'z' && event.shiftKey && store.redo()) ||
			(key === 'z' && !event.shiftKey && store.undo()) ||
			(key === 'y' && !event.shiftKey && store.redo()) ||
			(key === 'c' && !event.shiftKey && !hasTextSelection() && store.copySelection()) ||
			(key === 'v' && !event.shiftKey && store.paste() !== undefined);
		if (handled) event.preventDefault();
		return;
	}

	if (event.key !== 'Delete' && event.key !== 'Backspace') return;
	if (!store.selection) return;

	const { type, id } = store.selection;
	if (type === 'step') store.removeStep(id);
	else if (type === 'flow') store.removeFlow(id);
	else store.removeLane(id);
});
</script>

<template>
	<VueFlow
		:id="DIAGRAM_FLOW_ID"
		:nodes="nodes"
		:edges="edges"
		:class="$style.canvas"
		:connection-mode="ConnectionMode.Loose"
		:delete-key-code="null"
		:node-drag-threshold="DRAG_THRESHOLD"
		:min-zoom="0.2"
		:max-zoom="2"
		:select-nodes-on-drag="false"
		:elevate-edges-on-select="true"
		data-test-id="diagram-canvas"
		@node-drag-start="({ node }) => store.select({ type: 'step', id: node.id })"
		@node-drag-stop="onNodeDragStop"
		@node-click="({ node }) => store.select({ type: 'step', id: node.id })"
		@edge-click="({ edge }) => store.select({ type: 'flow', id: edge.id })"
		@pane-click="store.select(null)"
		@init="fitDiagram"
		@connect="onConnect"
	>
		<template #zoom-pane>
			<LaneLayer
				:lanes="store.lanes"
				:height="store.laneHeight"
				:zoom="viewport.zoom"
				:selected-lane-id="store.selection?.type === 'lane' ? store.selection.id : undefined"
				@select="(id) => store.select({ type: 'lane', id })"
				@resize="store.resizeLane"
				@move="store.moveLane"
			/>
		</template>
		<template #node-task="nodeProps">
			<TaskNode v-bind="nodeProps" />
		</template>
		<template #node-gateway="nodeProps">
			<GatewayNode v-bind="nodeProps" />
		</template>
		<template #node-event="nodeProps">
			<EventNode v-bind="nodeProps" />
		</template>
		<template #edge-diagram="edgeProps">
			<DiagramEdge v-bind="edgeProps" @select="(id) => store.select({ type: 'flow', id })" />
		</template>
		<Controls :show-interactive="false" position="bottom-left" />
	</VueFlow>
</template>

<style module lang="scss">
.canvas {
	width: 100%;
	height: 100%;
	background: var(--color--background);

	:global(.vue-flow__node) {
		cursor: grab;
	}
}
</style>
