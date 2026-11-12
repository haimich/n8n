import { STEP_SIZES } from '../diagrams.constants';
import type { Lane, Step } from '../diagrams.types';

export interface LaneBounds {
	lane: Lane;
	x: number;
	width: number;
}

/** Lanes sit side by side from x = 0, in array order. */
export function getLaneBounds(lanes: Lane[]): LaneBounds[] {
	let x = 0;
	return lanes.map((lane) => {
		const bounds = { lane, x, width: lane.width };
		x += lane.width;
		return bounds;
	});
}

/** Returns the lane under x. Points left of the first lane or right of the last lane snap to it. */
export function findLaneAt(lanes: Lane[], x: number): Lane | undefined {
	const bounds = getLaneBounds(lanes);
	if (bounds.length === 0) return undefined;

	const match = bounds.find((b) => x >= b.x && x < b.x + b.width);
	if (match) return match.lane;

	return x < 0 ? bounds[0].lane : bounds[bounds.length - 1].lane;
}

export function getStepCenterX(step: Pick<Step, 'kind' | 'position'>): number {
	return step.position.x + STEP_SIZES[step.kind].width / 2;
}

export function findLaneOfStep(lanes: Lane[], step: Pick<Step, 'kind' | 'position'>) {
	return findLaneAt(lanes, getStepCenterX(step));
}

/** The x position that centres a step of the given kind in the lane. */
export function getCenteredStepX(lanes: Lane[], laneId: string, kind: Step['kind']) {
	const bounds = getLaneBounds(lanes).find((b) => b.lane.id === laneId);
	if (!bounds) return undefined;
	return bounds.x + bounds.width / 2 - STEP_SIZES[kind].width / 2;
}
