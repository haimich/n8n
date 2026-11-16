import { createPinia, setActivePinia } from 'pinia';

import { DIAGRAM_STORAGE_KEY } from './diagrams.constants';
import { useDiagramsStore } from './diagrams.store';

function freshStore() {
	setActivePinia(createPinia());
	const store = useDiagramsStore();
	store.clear();
	return store;
}

describe('useDiagramsStore', () => {
	beforeEach(() => {
		localStorage.clear();
	});

	it('seeds an example diagram on first load', () => {
		setActivePinia(createPinia());
		const store = useDiagramsStore();

		expect(store.lanes.length).toBeGreaterThan(0);
		expect(store.steps.length).toBeGreaterThan(0);
		expect(store.flows.length).toBeGreaterThan(0);
	});

	it('ignores stored data with an unknown shape', () => {
		localStorage.setItem(DIAGRAM_STORAGE_KEY, JSON.stringify({ version: 99 }));
		setActivePinia(createPinia());
		const store = useDiagramsStore();

		expect(store.lanes.length).toBeGreaterThan(0);
	});

	it('keeps the diagram in localStorage across store instances', async () => {
		const store = freshStore();
		const laneId = store.lanes[0].id;
		store.addStep('task', laneId, 100, { name: 'Persisted' });
		await vi.waitFor(() => {
			expect(localStorage.getItem(DIAGRAM_STORAGE_KEY)).toContain('Persisted');
		});

		setActivePinia(createPinia());
		const reloaded = useDiagramsStore();

		expect(reloaded.steps.map((s) => s.name)).toEqual(['Persisted']);
	});

	it('adds a step centred in its lane and selects it', () => {
		const store = freshStore();
		const second = store.addLane('Bot');

		const step = store.addStep('task', second.id, 120);

		expect(store.getLaneOfStep(step)?.id).toBe(second.id);
		expect(store.selection).toEqual({ type: 'step', id: step.id });
	});

	it('updates step fields', () => {
		const store = freshStore();
		const step = store.addStep('task', store.lanes[0].id, 0);

		store.updateStep(step.id, { autonomy: 3, external: true });

		expect(store.getStep(step.id)).toMatchObject({ autonomy: 3, external: true });
	});

	it('moves a step to another lane', () => {
		const store = freshStore();
		const bot = store.addLane('Bot');
		const step = store.addStep('task', store.lanes[0].id, 0);

		store.moveStepToLane(step.id, bot.id);

		const moved = store.getStep(step.id);
		expect(moved && store.getLaneOfStep(moved)?.id).toBe(bot.id);
	});

	describe('connect', () => {
		it('creates a sequence flow', () => {
			const store = freshStore();
			const laneId = store.lanes[0].id;
			const a = store.addStep('start', laneId, 0);
			const b = store.addStep('task', laneId, 100);

			const flow = store.connect(a.id, b.id);

			expect(flow).toMatchObject({ source: a.id, target: b.id, kind: 'sequence' });
		});

		it('rejects self loops, duplicates, flows out of an end and flows into a start', () => {
			const store = freshStore();
			const laneId = store.lanes[0].id;
			const start = store.addStep('start', laneId, 0);
			const task = store.addStep('task', laneId, 100);
			const end = store.addStep('end', laneId, 200);

			store.connect(start.id, task.id);

			expect(store.connect(task.id, task.id)).toBeUndefined();
			expect(store.connect(start.id, task.id)).toBeUndefined();
			expect(store.connect(end.id, task.id)).toBeUndefined();
			expect(store.connect(task.id, start.id)).toBeUndefined();
			expect(store.flows).toHaveLength(1);
		});

		it('creates a reminder flow from a reminder task', () => {
			const store = freshStore();
			const laneId = store.lanes[0].id;
			const reminder = store.addStep('task', laneId, 0, { isReminder: true });
			const task = store.addStep('task', laneId, 100);

			expect(store.connect(reminder.id, task.id)?.kind).toBe('reminder');
		});

		it('makes the first outcome of a gateway its default path', () => {
			const store = freshStore();
			const laneId = store.lanes[0].id;
			const gateway = store.addStep('gateway', laneId, 0);
			const a = store.addStep('end', laneId, 100);
			const b = store.addStep('end', laneId, 200);

			const first = store.connect(gateway.id, a.id);
			const second = store.connect(gateway.id, b.id);

			expect(store.getStep(gateway.id)?.defaultFlowId).toBe(first?.id);

			store.setDefaultFlow(gateway.id, second?.id ?? '');
			expect(store.getStep(gateway.id)?.defaultFlowId).toBe(second?.id);
		});
	});

	it('removes the flows of a removed step and clears the default path', () => {
		const store = freshStore();
		const laneId = store.lanes[0].id;
		const gateway = store.addStep('gateway', laneId, 0);
		const end = store.addStep('end', laneId, 100);
		store.connect(gateway.id, end.id);

		store.removeStep(end.id);

		expect(store.flows).toHaveLength(0);
		expect(store.getStep(gateway.id)?.defaultFlowId).toBeNull();
		expect(store.selection).toBeNull();
	});

	it('shifts steps in lanes to the right when a lane is resized', () => {
		const store = freshStore();
		const first = store.lanes[0];
		const second = store.addLane('Bot');
		const left = store.addStep('task', first.id, 0);
		const right = store.addStep('task', second.id, 0);
		const leftX = left.position.x;
		const rightX = right.position.x;

		store.resizeLane(first.id, first.width + 100);

		expect(store.getStep(left.id)?.position.x).toBe(leftX);
		expect(store.getStep(right.id)?.position.x).toBe(rightX + 100);
		const moved = store.getStep(right.id);
		expect(moved && store.getLaneOfStep(moved)?.id).toBe(second.id);
	});

	it('moves a lane together with its steps', () => {
		const store = freshStore();
		const first = store.lanes[0];
		const second = store.addLane('Bot');
		store.resizeLane(second.id, first.width + 64);
		const left = store.addStep('task', first.id, 0);
		const right = store.addStep('task', second.id, 0);
		const leftX = left.position.x;
		const rightX = right.position.x;
		const secondWidth = first.width + 64;

		store.moveLane(second.id, 0);

		expect(store.lanes.map((l) => l.id)).toEqual([second.id, first.id]);
		expect(store.getStep(right.id)?.position.x).toBe(rightX - first.width);
		expect(store.getStep(left.id)?.position.x).toBe(leftX + secondWidth);
		const moved = store.getStep(right.id);
		expect(moved && store.getLaneOfStep(moved)?.id).toBe(second.id);

		store.undo();

		expect(store.lanes.map((l) => l.id)).toEqual([first.id, second.id]);
		expect(store.getStep(right.id)?.position.x).toBe(rightX);
	});

	it('ignores a lane move to the same position', () => {
		const store = freshStore();
		const first = store.lanes[0];
		store.addLane('Bot');

		store.moveLane(first.id, 0);
		store.undo();

		// The undo reverts addLane, so the no-op move left no history entry.
		expect(store.lanes.map((l) => l.id)).toEqual([first.id]);
	});

	it('only removes empty lanes and keeps at least one lane', () => {
		const store = freshStore();
		const first = store.lanes[0];
		const second = store.addLane('Bot');
		store.addStep('task', second.id, 0);

		expect(store.canRemoveLane(second.id)).toBe(false);
		expect(store.canRemoveLane(first.id)).toBe(true);

		store.removeLane(first.id);

		expect(store.lanes.map((l) => l.id)).toEqual([second.id]);
		expect(store.canRemoveLane(second.id)).toBe(false);
	});

	it('snaps a moved step to the grid', () => {
		const store = freshStore();
		const step = store.addStep('task', store.lanes[0].id, 0);

		store.moveStep(step.id, { x: 103, y: 57 });

		expect(store.getStep(step.id)?.position).toEqual({ x: 96, y: 64 });
	});

	describe('copy and paste', () => {
		it('does nothing without a selected step', () => {
			const store = freshStore();

			expect(store.copySelection()).toBe(false);
			expect(store.paste()).toBeUndefined();
		});

		it('pastes a copy below the step, without its flows, and selects it', () => {
			const store = freshStore();
			const laneId = store.lanes[0].id;
			const gateway = store.addStep('gateway', laneId, 96, { name: 'Valid?', rules: 'r' });
			const end = store.addStep('end', laneId, 300);
			store.connect(gateway.id, end.id);
			store.select({ type: 'step', id: gateway.id });

			store.copySelection();
			const pasted = store.paste();

			expect(pasted).toMatchObject({
				kind: 'gateway',
				name: 'Valid?',
				rules: 'r',
				defaultFlowId: null,
			});
			expect(pasted?.id).not.toBe(gateway.id);
			expect(pasted?.position).toEqual({ x: gateway.position.x, y: 96 + 64 + 32 });
			expect(store.flows).toHaveLength(1);
			expect(store.selection).toEqual({ type: 'step', id: pasted?.id });
		});

		it('stacks repeated pastes and keeps the copy after the source changes', () => {
			const store = freshStore();
			const step = store.addStep('task', store.lanes[0].id, 96, { name: 'Intake' });

			store.copySelection();
			store.updateStep(step.id, { name: 'Renamed' });
			const first = store.paste();
			const second = store.paste();

			expect(first?.name).toBe('Intake');
			expect(second?.position.y).toBe((first?.position.y ?? 0) + 64 + 32);
			expect(store.steps).toHaveLength(3);
		});

		it('skips steps that are in the way', () => {
			const store = freshStore();
			const laneId = store.lanes[0].id;
			const step = store.addStep('task', laneId, 96);
			// An end event directly below the task, in the same column.
			store.addStep('end', laneId, 96 + 64 + 32);
			store.select({ type: 'step', id: step.id });

			store.copySelection();
			const pasted = store.paste();

			expect(pasted?.position.y).toBe(96 + 64 + 32 + 32 + 32);
		});
	});

	describe('undo and redo', () => {
		it('undoes and redoes a change', () => {
			const store = freshStore();
			const step = store.addStep('task', store.lanes[0].id, 96);

			expect(store.undo()).toBe(true);
			expect(store.getStep(step.id)).toBeUndefined();

			expect(store.redo()).toBe(true);
			expect(store.getStep(step.id)).toBeDefined();
		});

		it('clears the redo stack on a new change', () => {
			const store = freshStore();
			store.addStep('task', store.lanes[0].id, 96);
			store.undo();

			store.addStep('end', store.lanes[0].id, 300);

			expect(store.canRedo).toBe(false);
		});

		it('makes one step of fast typing in one field', () => {
			const store = freshStore();
			const step = store.addStep('task', store.lanes[0].id, 96);
			store.updateStep(step.id, { name: 'I' });
			store.updateStep(step.id, { name: 'In' });
			store.updateStep(step.id, { name: 'Intake' });

			store.undo();

			expect(store.getStep(step.id)?.name).toBe('');
		});

		it('keeps separate steps for edits that are not text', () => {
			const store = freshStore();
			const step = store.addStep('task', store.lanes[0].id, 96);
			store.updateStep(step.id, { autonomy: 1 });
			store.updateStep(step.id, { autonomy: 2 });

			store.undo();

			expect(store.getStep(step.id)?.autonomy).toBe(1);
		});

		it('drops a selection that the restored diagram does not have', () => {
			const store = freshStore();
			const step = store.addStep('task', store.lanes[0].id, 96);
			expect(store.selection).toEqual({ type: 'step', id: step.id });

			store.undo();

			expect(store.selection).toBeNull();
		});

		it('can undo starting a new diagram', () => {
			const store = freshStore();
			store.addStep('task', store.lanes[0].id, 96, { name: 'Keep me' });

			store.clear();
			store.undo();

			expect(store.steps.map((s) => s.name)).toEqual(['Keep me']);
		});

		it('returns false when there is nothing to undo or redo', () => {
			setActivePinia(createPinia());
			const store = useDiagramsStore();

			expect(store.undo()).toBe(false);
			expect(store.redo()).toBe(false);
		});
	});
});
