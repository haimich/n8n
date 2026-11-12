import { generateNanoId } from '@n8n/utils/generate-nano-id';
import { isRecord } from '@n8n/utils/is-record';
import { useLocalStorage } from '@vueuse/core';
import { defineStore } from 'pinia';
import { computed, ref, toRaw } from 'vue';

import { findLaneOfStep, getCenteredStepX } from './composables/useLaneAssignment';
import {
	DEFAULT_LANE_WIDTH,
	DIAGRAM_STORAGE_KEY,
	LANE_BOTTOM_PADDING,
	LANE_COLORS,
	MIN_LANE_HEIGHT,
	STEP_SIZES,
} from './diagrams.constants';
import { createExampleDiagram } from './diagrams.example';
import type {
	DiagramDocument,
	DiagramSelection,
	Flow,
	HandleSide,
	Lane,
	Step,
	StepKind,
	XYPosition,
} from './diagrams.types';

export function createStep(kind: StepKind, position: XYPosition, overrides: Partial<Step> = {}) {
	const step: Step = {
		id: generateNanoId(),
		kind,
		name: '',
		slug: '',
		description: '',
		position,
		taskType: 'service',
		autonomy: 0,
		external: false,
		trigger: '',
		rules: '',
		implementedBy: '',
		isReminder: false,
		schedule: '',
		defaultFlowId: null,
		...overrides,
	};
	return step;
}

function isDiagramDocument(value: unknown): value is DiagramDocument {
	return (
		isRecord(value) &&
		value.version === 1 &&
		Array.isArray(value.lanes) &&
		Array.isArray(value.steps) &&
		Array.isArray(value.flows)
	);
}

export const useDiagramsStore = defineStore('diagrams', () => {
	const stored = useLocalStorage<DiagramDocument | null>(DIAGRAM_STORAGE_KEY, null, {
		serializer: {
			read: (raw) => {
				try {
					const parsed: unknown = JSON.parse(raw);
					return isDiagramDocument(parsed) ? parsed : null;
				} catch {
					return null;
				}
			},
			write: (value) => JSON.stringify(value),
		},
	});

	if (!stored.value) {
		stored.value = createExampleDiagram();
	}

	// After the guard above the document is always set. The getter keeps the type narrow.
	const doc = computed<DiagramDocument>(() => stored.value ?? createExampleDiagram());
	const lanes = computed(() => doc.value.lanes);
	const steps = computed(() => doc.value.steps);
	const flows = computed(() => doc.value.flows);

	const selection = ref<DiagramSelection | null>(null);

	const selectedStep = computed(() =>
		selection.value?.type === 'step'
			? steps.value.find((s) => s.id === selection.value?.id)
			: undefined,
	);
	const selectedFlow = computed(() =>
		selection.value?.type === 'flow'
			? flows.value.find((f) => f.id === selection.value?.id)
			: undefined,
	);
	const selectedLane = computed(() =>
		selection.value?.type === 'lane'
			? lanes.value.find((l) => l.id === selection.value?.id)
			: undefined,
	);

	const laneHeight = computed(() => {
		const bottom = steps.value.reduce(
			(max, step) => Math.max(max, step.position.y + STEP_SIZES[step.kind].height),
			0,
		);
		return Math.max(MIN_LANE_HEIGHT, bottom + LANE_BOTTOM_PADDING);
	});

	function update(mutator: (draft: DiagramDocument) => void) {
		const draft = structuredClone(toRaw(doc.value));
		mutator(draft);
		stored.value = draft;
	}

	function getStep(id: string) {
		return steps.value.find((s) => s.id === id);
	}

	function getLaneOfStep(step: Step) {
		return findLaneOfStep(lanes.value, step);
	}

	function getOutgoingFlows(stepId: string) {
		return flows.value.filter((f) => f.source === stepId);
	}

	function select(next: DiagramSelection | null) {
		selection.value = next;
	}

	// Lanes

	function addLane(name: string) {
		const lane: Lane = {
			id: generateNanoId(),
			name,
			color: LANE_COLORS[lanes.value.length % LANE_COLORS.length],
			width: DEFAULT_LANE_WIDTH,
		};
		update((d) => {
			d.lanes.push(lane);
		});
		return lane;
	}

	function updateLane(id: string, patch: Partial<Omit<Lane, 'id'>>) {
		update((d) => {
			const lane = d.lanes.find((l) => l.id === id);
			if (lane) Object.assign(lane, patch);
		});
	}

	/**
	 * Resizing a lane shifts every lane to its right. Steps move with their lane so that
	 * no step changes actor because a neighbour got wider.
	 */
	function resizeLane(id: string, width: number) {
		const index = lanes.value.findIndex((l) => l.id === id);
		if (index === -1) return;
		const delta = width - lanes.value[index].width;
		const shifted = new Set(stepIdsRightOfLane(index));

		update((d) => {
			d.lanes[index].width = width;
			for (const step of d.steps) {
				if (shifted.has(step.id)) step.position.x += delta;
			}
		});
	}

	function stepIdsRightOfLane(laneIndex: number) {
		return steps.value
			.filter((step) => {
				const laneId = getLaneOfStep(step)?.id;
				return lanes.value.findIndex((l) => l.id === laneId) > laneIndex;
			})
			.map((step) => step.id);
	}

	function canRemoveLane(id: string) {
		return lanes.value.length > 1 && !steps.value.some((s) => getLaneOfStep(s)?.id === id);
	}

	function removeLane(id: string) {
		if (!canRemoveLane(id)) return;
		const index = lanes.value.findIndex((l) => l.id === id);
		if (index === -1) return;
		const removedWidth = lanes.value[index].width;
		const shifted = new Set(stepIdsRightOfLane(index));

		update((d) => {
			d.lanes = d.lanes.filter((l) => l.id !== id);
			for (const step of d.steps) {
				if (shifted.has(step.id)) step.position.x -= removedWidth;
			}
		});
		if (selection.value?.id === id) select(null);
	}

	// Steps

	function addStep(kind: StepKind, laneId: string, y: number, overrides: Partial<Step> = {}) {
		const x = getCenteredStepX(lanes.value, laneId, kind) ?? 0;
		const step = createStep(kind, { x, y }, overrides);
		update((d) => {
			d.steps.push(step);
		});
		select({ type: 'step', id: step.id });
		return step;
	}

	function updateStep(id: string, patch: Partial<Omit<Step, 'id'>>) {
		update((d) => {
			const step = d.steps.find((s) => s.id === id);
			if (step) Object.assign(step, patch);
		});
	}

	function moveStep(id: string, position: XYPosition) {
		updateStep(id, { position: { x: position.x, y: position.y } });
	}

	function moveStepToLane(id: string, laneId: string) {
		const step = getStep(id);
		if (!step) return;
		const x = getCenteredStepX(lanes.value, laneId, step.kind);
		if (x === undefined) return;
		moveStep(id, { x, y: step.position.y });
	}

	function removeStep(id: string) {
		update((d) => {
			d.steps = d.steps.filter((s) => s.id !== id);
			const removedFlowIds = new Set(
				d.flows.filter((f) => f.source === id || f.target === id).map((f) => f.id),
			);
			d.flows = d.flows.filter((f) => !removedFlowIds.has(f.id));
			for (const step of d.steps) {
				if (step.defaultFlowId && removedFlowIds.has(step.defaultFlowId)) {
					step.defaultFlowId = null;
				}
			}
		});
		if (selection.value?.id === id) select(null);
	}

	// Flows

	function connect(
		source: string,
		target: string,
		sourceHandle: HandleSide = 'bottom',
		targetHandle: HandleSide = 'top',
	) {
		if (source === target) return undefined;
		const sourceStep = getStep(source);
		const targetStep = getStep(target);
		if (!sourceStep || !targetStep) return undefined;
		if (sourceStep.kind === 'end' || targetStep.kind === 'start') return undefined;
		if (flows.value.some((f) => f.source === source && f.target === target)) return undefined;

		const flow: Flow = {
			id: generateNanoId(),
			source,
			target,
			sourceHandle,
			targetHandle,
			label: '',
			kind: sourceStep.isReminder ? 'reminder' : 'sequence',
		};
		update((d) => {
			d.flows.push(flow);
			// The first outcome of a gateway is its default path.
			const gateway = d.steps.find((s) => s.id === source && s.kind === 'gateway');
			if (gateway && !gateway.defaultFlowId) gateway.defaultFlowId = flow.id;
		});
		return flow;
	}

	function updateFlow(id: string, patch: Partial<Pick<Flow, 'label' | 'kind'>>) {
		update((d) => {
			const flow = d.flows.find((f) => f.id === id);
			if (flow) Object.assign(flow, patch);
		});
	}

	function removeFlow(id: string) {
		update((d) => {
			d.flows = d.flows.filter((f) => f.id !== id);
			for (const step of d.steps) {
				if (step.defaultFlowId === id) step.defaultFlowId = null;
			}
		});
		if (selection.value?.id === id) select(null);
	}

	function setDefaultFlow(gatewayId: string, flowId: string) {
		updateStep(gatewayId, { defaultFlowId: flowId });
	}

	function clear() {
		const lane: Lane = {
			id: generateNanoId(),
			name: '',
			color: 'slate',
			width: DEFAULT_LANE_WIDTH,
		};
		stored.value = { version: 1, lanes: [lane], steps: [], flows: [] };
		select(null);
	}

	return {
		lanes,
		steps,
		flows,
		selection,
		selectedStep,
		selectedFlow,
		selectedLane,
		laneHeight,
		getStep,
		getLaneOfStep,
		getOutgoingFlows,
		select,
		addLane,
		updateLane,
		resizeLane,
		canRemoveLane,
		removeLane,
		addStep,
		updateStep,
		moveStep,
		moveStepToLane,
		removeStep,
		connect,
		updateFlow,
		removeFlow,
		setDefaultFlow,
		clear,
	};
});
