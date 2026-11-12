<script setup lang="ts">
import type { Connection, Edge, Node, NodeDragEvent } from '@vue-flow/core';
import { ConnectionMode, useVueFlow, VueFlow } from '@vue-flow/core';
import { Controls } from '@vue-flow/controls';
import { useEventListener } from '@vueuse/core';
import { computed } from 'vue';

import { DIAGRAM_FLOW_ID, GRID_SIZE } from '../diagrams.constants';
import { useDiagramsStore } from '../diagrams.store';
import type { FlowEdgeData, StepNodeData } from '../diagrams.types';
import { isHandleSide } from '../diagrams.utils';
import DiagramEdge from './edges/DiagramEdge.vue';
import LaneLayer from './LaneLayer.vue';
import EventNode from './nodes/EventNode.vue';
import GatewayNode from './nodes/GatewayNode.vue';
import TaskNode from './nodes/TaskNode.vue';

const store = useDiagramsStore();
const { viewport } = useVueFlow(DIAGRAM_FLOW_ID);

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

useEventListener(document, 'keydown', (event: KeyboardEvent) => {
	if (event.key !== 'Delete' && event.key !== 'Backspace') return;
	if (isEditableTarget(event.target) || !store.selection) return;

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
		:snap-to-grid="true"
		:snap-grid="[GRID_SIZE, GRID_SIZE]"
		:min-zoom="0.2"
		:max-zoom="2"
		:select-nodes-on-drag="false"
		:elevate-edges-on-select="true"
		fit-view-on-init
		data-test-id="diagram-canvas"
		@node-drag-stop="onNodeDragStop"
		@node-click="({ node }) => store.select({ type: 'step', id: node.id })"
		@edge-click="({ edge }) => store.select({ type: 'flow', id: edge.id })"
		@pane-click="store.select(null)"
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
