import { createComponentRenderer } from '@n8n/frontend-test-utils';
import type { NodeProps } from '@vue-flow/core';

import type { AutonomyLevel, Step, StepNodeData } from '../../diagrams.types';
import TaskNode from './TaskNode.vue';

const renderComponent = createComponentRenderer(TaskNode, {
	global: { stubs: { StepHandles: true } },
});

function createStep(autonomy: AutonomyLevel): Step {
	return {
		id: 'step-1',
		kind: 'task',
		name: 'Approve PRD',
		slug: '',
		description: '',
		position: { x: 0, y: 0 },
		taskType: 'user',
		autonomy,
		external: false,
		trigger: '',
		rules: '',
		implementedBy: '',
		isReminder: false,
		schedule: '',
		defaultFlowId: null,
	};
}

function render(autonomy: AutonomyLevel) {
	const data: StepNodeData = { step: createStep(autonomy), color: 'purple', selected: false };
	return renderComponent({ props: { id: 'step-1', data } as unknown as NodeProps<StepNodeData> });
}

describe('TaskNode', () => {
	it.each([0, 1] as const)('marks an L%i step as a human checkpoint', (level) => {
		const { getByTestId } = render(level);

		expect(getByTestId('diagram-task-node')).toHaveAttribute('data-human-checkpoint', 'true');
		expect(getByTestId('diagram-autonomy-badge')).toHaveTextContent(`L${level}`);
	});

	it.each([2, 3, 4] as const)('does not mark an L%i step as a human checkpoint', (level) => {
		const { getByTestId } = render(level);

		expect(getByTestId('diagram-task-node')).toHaveAttribute('data-human-checkpoint', 'false');
	});
});
