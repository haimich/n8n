import { generateNanoId } from '@n8n/utils/generate-nano-id';
import { isRecord } from '@n8n/utils/is-record';
import { useLocalStorage } from '@vueuse/core';
import { defineStore } from 'pinia';
import { computed, ref, shallowRef, toRaw } from 'vue';

import { findLaneOfStep, getCenteredStepX, getLaneBounds } from './composables/useLaneAssignment';
import {
	DEFAULT_LANE_WIDTH,
	DIAGRAM_STORAGE_KEY,
	GRID_SIZE,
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

const PASTE_GAP = 2 * GRID_SIZE;
const HISTORY_LIMIT = 100;
const HISTORY_COALESCE_MS = 1000;

function snapToGrid(value: number) {
	return Math.round(value / GRID_SIZE) * GRID_SIZE;
}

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

	// History. Each entry is a full snapshot: diagrams are small, and snapshots cannot drift
	// out of sync the way inverse operations can. It lives in memory only.

	const undoStack = shallowRef<DiagramDocument[]>([]);
	const redoStack = shallowRef<DiagramDocument[]>([]);
	let lastCoalesceKey: string | undefined;
	let lastChangeAt = 0;

	const canUndo = computed(() => undoStack.value.length > 0);
	const canRedo = computed(() => redoStack.value.length > 0);

	function snapshot() {
		return structuredClone(toRaw(doc.value));
	}

	/**
	 * Applies a change and records the state before it. Changes with the same `coalesceKey`
	 * that follow each other quickly (typing in a field, dragging a lane edge) make one step.
	 */
	function update(mutator: (draft: DiagramDocument) => void, coalesceKey?: string) {
		const before = snapshot();
		const draft = snapshot();
		mutator(draft);

		const now = Date.now();
		const coalesce =
			coalesceKey !== undefined &&
			coalesceKey === lastCoalesceKey &&
			now - lastChangeAt < HISTORY_COALESCE_MS;
		if (!coalesce) {
			undoStack.value = [...undoStack.value, before].slice(-HISTORY_LIMIT);
		}
		redoStack.value = [];
		lastCoalesceKey = coalesceKey;
		lastChangeAt = now;

		stored.value = draft;
	}

	function restore(next: DiagramDocument) {
		stored.value = next;
		lastCoalesceKey = undefined;
		// Drop a selection that points at something the restored diagram does not have.
		const current = selection.value;
		if (!current) return;
		const exists =
			current.type === 'step'
				? next.steps.some((s) => s.id === current.id)
				: current.type === 'flow'
					? next.flows.some((f) => f.id === current.id)
					: next.lanes.some((l) => l.id === current.id);
		if (!exists) select(null);
	}

	function undo() {
		const previous = undoStack.value.at(-1);
		if (!previous) return false;
		redoStack.value = [...redoStack.value, snapshot()];
		undoStack.value = undoStack.value.slice(0, -1);
		restore(previous);
		return true;
	}

	function redo() {
		const next = redoStack.value.at(-1);
		if (!next) return false;
		undoStack.value = [...undoStack.value, snapshot()];
		redoStack.value = redoStack.value.slice(0, -1);
		restore(next);
		return true;
	}

	/** Text edits coalesce per field, other edits are one history step each. */
	function textCoalesceKey(id: string, patch: object) {
		const values = Object.values(patch);
		if (values.length === 0 || !values.every((v) => typeof v === 'string')) return undefined;
		return `${id}:${Object.keys(patch).sort().join(',')}`;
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
		update(
			(d) => {
				const lane = d.lanes.find((l) => l.id === id);
				if (lane) Object.assign(lane, patch);
			},
			textCoalesceKey(id, patch),
		);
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
		}, `resize:${id}`);
	}

	/** Moves a lane to a new position. Its steps move with it, so no step changes actor. */
	function moveLane(id: string, toIndex: number) {
		const fromIndex = lanes.value.findIndex((l) => l.id === id);
		const target = Math.max(0, Math.min(toIndex, lanes.value.length - 1));
		if (fromIndex === -1 || fromIndex === target) return;

		const order = [...lanes.value];
		const [lane] = order.splice(fromIndex, 1);
		order.splice(target, 0, lane);

		const oldX = new Map(getLaneBounds(lanes.value).map((b) => [b.lane.id, b.x]));
		const newX = new Map(getLaneBounds(order).map((b) => [b.lane.id, b.x]));
		const shiftByStep = new Map(
			steps.value.map((step) => {
				const laneId = getLaneOfStep(step)?.id ?? '';
				return [step.id, (newX.get(laneId) ?? 0) - (oldX.get(laneId) ?? 0)];
			}),
		);
		const orderIds = order.map((l) => l.id);

		update((d) => {
			d.lanes.sort((a, b) => orderIds.indexOf(a.id) - orderIds.indexOf(b.id));
			for (const step of d.steps) step.position.x += shiftByStep.get(step.id) ?? 0;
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
		update(
			(d) => {
				const step = d.steps.find((s) => s.id === id);
				if (step) Object.assign(step, patch);
			},
			textCoalesceKey(id, patch),
		);
	}

	/** Positions snap to the grid on drop, not while dragging: see the canvas drag threshold. */
	function moveStep(id: string, position: XYPosition) {
		updateStep(id, { position: { x: snapToGrid(position.x), y: snapToGrid(position.y) } });
	}

	// Clipboard. It holds a copy of one step, without its flows.

	const clipboard = shallowRef<Step | null>(null);

	function copySelection() {
		if (!selectedStep.value) return false;
		clipboard.value = structuredClone(toRaw(selectedStep.value));
		return true;
	}

	/** The first spot below `source`, in the same column, that does not overlap another step. */
	function findFreePositionBelow(source: Step): XYPosition {
		const { width, height } = STEP_SIZES[source.kind];
		const x = source.position.x;
		let y = source.position.y + height + PASTE_GAP;

		const overlapping = () =>
			steps.value.find((other) => {
				const size = STEP_SIZES[other.kind];
				return (
					other.position.x < x + width &&
					x < other.position.x + size.width &&
					other.position.y < y + height + PASTE_GAP &&
					y < other.position.y + size.height + PASTE_GAP
				);
			});

		for (let blocker = overlapping(); blocker; blocker = overlapping()) {
			y = blocker.position.y + STEP_SIZES[blocker.kind].height + PASTE_GAP;
		}
		return { x, y };
	}

	/** Pastes below the copied step. A second paste goes below the first one. */
	function paste() {
		const source = clipboard.value;
		if (!source) return undefined;
		const position = findFreePositionBelow(source);
		const step: Step = {
			...structuredClone(source),
			id: generateNanoId(),
			position,
			defaultFlowId: null,
		};
		update((d) => {
			d.steps.push(step);
		});
		clipboard.value = step;
		select({ type: 'step', id: step.id });
		return step;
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
		update(
			(d) => {
				const flow = d.flows.find((f) => f.id === id);
				if (flow) Object.assign(flow, patch);
			},
			textCoalesceKey(id, patch),
		);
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
		update((d) => {
			d.lanes = [lane];
			d.steps = [];
			d.flows = [];
		});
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
		moveLane,
		canRemoveLane,
		removeLane,
		addStep,
		updateStep,
		moveStep,
		moveStepToLane,
		copySelection,
		paste,
		removeStep,
		connect,
		updateFlow,
		removeFlow,
		setDefaultFlow,
		clear,
		canUndo,
		canRedo,
		undo,
		redo,
	};
});
