import type { Lane } from '../diagrams.types';
import { findLaneAt, findLaneOfStep, getCenteredStepX, getLaneBounds } from './useLaneAssignment';

const lanes: Lane[] = [
	{ id: 'a', name: 'A', color: 'slate', width: 300 },
	{ id: 'b', name: 'B', color: 'green', width: 200 },
	{ id: 'c', name: 'C', color: 'purple', width: 400 },
];

describe('useLaneAssignment', () => {
	it('places lanes side by side', () => {
		expect(getLaneBounds(lanes).map((b) => [b.lane.id, b.x])).toEqual([
			['a', 0],
			['b', 300],
			['c', 500],
		]);
	});

	it.each([
		[0, 'a'],
		[299, 'a'],
		[300, 'b'],
		[499, 'b'],
		[500, 'c'],
		[-50, 'a'],
		[2000, 'c'],
	])('finds the lane at x=%i', (x, expected) => {
		expect(findLaneAt(lanes, x)?.id).toBe(expected);
	});

	it('returns undefined without lanes', () => {
		expect(findLaneAt([], 10)).toBeUndefined();
	});

	it('uses the centre of the step to pick its lane', () => {
		// A task is 192 wide: its left edge is in lane a, its centre is in lane b.
		expect(findLaneOfStep(lanes, { kind: 'task', position: { x: 250, y: 0 } })?.id).toBe('b');
	});

	it('centres a step in a lane', () => {
		expect(getCenteredStepX(lanes, 'b', 'task')).toBe(304);
		expect(getCenteredStepX(lanes, 'b', 'gateway')).toBe(368);
		expect(getCenteredStepX(lanes, 'missing', 'task')).toBeUndefined();
	});
});
