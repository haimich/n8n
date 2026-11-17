import { createStep } from '../diagrams.store';
import type { Lane } from '../diagrams.types';
import { getDiagramBounds } from './useFitDiagram';

function createLane(width: number): Lane {
	return { id: `lane-${width}`, name: '', color: 'slate', width };
}

describe('getDiagramBounds', () => {
	it('covers the lanes of a diagram without steps', () => {
		expect(getDiagramBounds([createLane(320), createLane(256)], [], 900)).toEqual({
			x: 0,
			y: 0,
			width: 576,
			height: 900,
		});
	});

	it('grows to include steps outside the lanes', () => {
		const step = createStep('task', { x: 400, y: 1000 });

		expect(getDiagramBounds([createLane(320)], [step], 900)).toEqual({
			x: 0,
			y: 0,
			width: 592,
			height: 1064,
		});
	});

	it('returns nothing for an empty diagram', () => {
		expect(getDiagramBounds([], [], 900)).toBeUndefined();
	});
});
