import { createComponentRenderer } from '@n8n/frontend-test-utils';
import { createPinia, setActivePinia } from 'pinia';
import userEvent from '@testing-library/user-event';

import { useDiagramsStore } from '../diagrams.store';
import DiagramDetailsPanel from './DiagramDetailsPanel.vue';

const renderComponent = createComponentRenderer(DiagramDetailsPanel);

function setup() {
	const pinia = createPinia();
	setActivePinia(pinia);
	localStorage.clear();
	const store = useDiagramsStore();
	store.clear();
	return { pinia, store };
}

describe('DiagramDetailsPanel', () => {
	it('shows the legend and a hint when nothing is selected', () => {
		const { pinia } = setup();
		const { getByTestId, getByText } = renderComponent({ pinia });

		expect(getByTestId('diagram-legend')).toBeInTheDocument();
		expect(
			getByText('Select a step, a flow or a lane header to see its details.'),
		).toBeInTheDocument();
	});

	it('edits the name of the selected task', async () => {
		const { pinia, store } = setup();
		const step = store.addStep('task', store.lanes[0].id, 0);
		const { getByTestId } = renderComponent({ pinia });

		const field = getByTestId('diagram-field-name');
		const input = field instanceof HTMLInputElement ? field : field.querySelector('input');
		if (!input) throw new Error('input missing');
		await userEvent.type(input, 'Intake');

		expect(store.getStep(step.id)?.name).toBe('Intake');
	});

	it('changes the autonomy level', async () => {
		const { pinia, store } = setup();
		const step = store.addStep('task', store.lanes[0].id, 0);
		const { getByRole } = renderComponent({ pinia });

		await userEvent.click(getByRole('radio', { name: 'L3' }));

		expect(store.getStep(step.id)?.autonomy).toBe(3);
	});

	it('lists outcomes from outgoing flows and changes the default path of a gateway', async () => {
		const { pinia, store } = setup();
		const laneId = store.lanes[0].id;
		const gateway = store.addStep('gateway', laneId, 0);
		const a = store.addStep('end', laneId, 100, { name: 'closed' });
		const b = store.addStep('task', laneId, 200, { name: 'Review' });
		store.connect(gateway.id, a.id);
		const second = store.connect(gateway.id, b.id);
		if (second) store.updateFlow(second.id, { label: 'valid' });
		store.select({ type: 'step', id: gateway.id });

		const { getByTestId, getAllByRole } = renderComponent({ pinia });

		const outcomes = getByTestId('diagram-outcomes');
		expect(outcomes).toHaveTextContent('closed');
		expect(outcomes).toHaveTextContent('valid →');
		expect(outcomes).toHaveTextContent('Review');

		await userEvent.click(getAllByRole('radio', { name: 'Default path' })[1]);
		expect(store.getStep(gateway.id)?.defaultFlowId).toBe(second?.id);
	});

	it('shows the schedule field only for reminders', async () => {
		const { pinia, store } = setup();
		const step = store.addStep('task', store.lanes[0].id, 0);
		const { queryByTestId, findByTestId } = renderComponent({ pinia });

		expect(queryByTestId('diagram-field-schedule')).not.toBeInTheDocument();

		store.updateStep(step.id, { isReminder: true });

		expect(await findByTestId('diagram-field-schedule')).toBeInTheDocument();
	});

	it('deletes the selected step', async () => {
		const { pinia, store } = setup();
		store.addStep('task', store.lanes[0].id, 0);
		const { getByTestId } = renderComponent({ pinia });

		await userEvent.click(getByTestId('diagram-delete-step'));

		expect(store.steps).toHaveLength(0);
	});
});
