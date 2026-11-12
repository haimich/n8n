import { i18n } from '@n8n/i18n';
import { generateNanoId } from '@n8n/utils/generate-nano-id';

import { DEFAULT_LANE_WIDTH } from './diagrams.constants';
import type { DiagramDocument, Flow, Lane, Step } from './diagrams.types';

const BASE_STEP: Omit<Step, 'id' | 'kind' | 'name' | 'position'> = {
	slug: '',
	description: '',
	taskType: 'service',
	autonomy: 0,
	external: false,
	trigger: '',
	rules: '',
	implementedBy: '',
	isReminder: false,
	schedule: '',
	defaultFlowId: null,
};

/** A small starter diagram, so a first visit does not open on an empty canvas. */
export function createExampleDiagram(): DiagramDocument {
	const t = (key: Parameters<typeof i18n.baseText>[0]) => i18n.baseText(key);
	const id = () => generateNanoId();

	const lanes: Lane[] = [
		{
			id: id(),
			name: t('diagrams.example.lane.customer'),
			color: 'slate',
			width: DEFAULT_LANE_WIDTH,
		},
		{ id: id(), name: t('diagrams.example.lane.bot'), color: 'green', width: DEFAULT_LANE_WIDTH },
		{ id: id(), name: t('diagrams.example.lane.team'), color: 'purple', width: DEFAULT_LANE_WIDTH },
	];

	// x positions centre each step in its lane (lane centres: 160, 480, 800), on the grid.
	const start: Step = {
		...BASE_STEP,
		id: id(),
		kind: 'start',
		name: t('diagrams.example.step.start'),
		position: { x: 144, y: 96 },
	};
	const submit: Step = {
		...BASE_STEP,
		id: id(),
		kind: 'task',
		name: t('diagrams.example.step.submit'),
		taskType: 'user',
		external: true,
		position: { x: 64, y: 208 },
	};
	const classify: Step = {
		...BASE_STEP,
		id: id(),
		kind: 'task',
		name: t('diagrams.example.step.classify'),
		taskType: 'service',
		autonomy: 4,
		position: { x: 384, y: 208 },
	};
	const gateway: Step = {
		...BASE_STEP,
		id: id(),
		kind: 'gateway',
		name: '',
		position: { x: 448, y: 368 },
	};
	const review: Step = {
		...BASE_STEP,
		id: id(),
		kind: 'task',
		name: t('diagrams.example.step.review'),
		taskType: 'user',
		autonomy: 2,
		position: { x: 704, y: 480 },
	};
	const done: Step = {
		...BASE_STEP,
		id: id(),
		kind: 'end',
		name: t('diagrams.example.step.done'),
		position: { x: 784, y: 640 },
	};
	const rejected: Step = {
		...BASE_STEP,
		id: id(),
		kind: 'end',
		name: t('diagrams.example.step.rejected'),
		position: { x: 464, y: 640 },
	};
	const reminder: Step = {
		...BASE_STEP,
		id: id(),
		kind: 'task',
		name: t('diagrams.example.step.reminder'),
		taskType: 'send',
		autonomy: 4,
		isReminder: true,
		schedule: t('diagrams.example.step.reminderSchedule'),
		position: { x: 384, y: 800 },
	};

	const flow = (
		source: Step,
		target: Step,
		sourceHandle: Flow['sourceHandle'],
		targetHandle: Flow['targetHandle'],
		label = '',
		kind: Flow['kind'] = 'sequence',
	): Flow => ({
		id: id(),
		source: source.id,
		target: target.id,
		sourceHandle,
		targetHandle,
		label,
		kind,
	});

	const flows: Flow[] = [
		flow(start, submit, 'bottom', 'top'),
		flow(submit, classify, 'right', 'left'),
		flow(classify, gateway, 'bottom', 'top'),
		flow(gateway, review, 'right', 'top', t('diagrams.example.flow.valid')),
		flow(gateway, rejected, 'bottom', 'top', t('diagrams.example.flow.invalid')),
		flow(review, done, 'bottom', 'top'),
		flow(reminder, review, 'right', 'bottom', '', 'reminder'),
	];
	gateway.defaultFlowId = flows[3].id;

	return {
		version: 1,
		lanes,
		steps: [start, submit, classify, gateway, review, done, rejected, reminder],
		flows,
	};
}
