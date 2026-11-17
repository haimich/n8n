import type { Rect } from '@vue-flow/core';
import { useVueFlow } from '@vue-flow/core';

import { DIAGRAM_FLOW_ID, STEP_SIZES } from '../diagrams.constants';
import { useDiagramsStore } from '../diagrams.store';
import type { Lane, Step } from '../diagrams.types';

const FIT_PADDING = 0.1;

/**
 * Returns the area that the lanes and steps cover. Vue Flow fits only to nodes,
 * so a diagram that has lanes but no steps would fall out of view.
 */
export function getDiagramBounds(
	lanes: Lane[],
	steps: Step[],
	laneHeight: number,
): Rect | undefined {
	const laneWidth = lanes.reduce((sum, lane) => sum + lane.width, 0);
	let minX = 0;
	let minY = 0;
	let maxX = laneWidth;
	let maxY = lanes.length > 0 ? laneHeight : 0;

	for (const step of steps) {
		const size = STEP_SIZES[step.kind];
		minX = Math.min(minX, step.position.x);
		minY = Math.min(minY, step.position.y);
		maxX = Math.max(maxX, step.position.x + size.width);
		maxY = Math.max(maxY, step.position.y + size.height);
	}

	if (maxX <= minX || maxY <= minY) return undefined;
	return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

export function useFitDiagram() {
	const store = useDiagramsStore();
	const { fitBounds } = useVueFlow(DIAGRAM_FLOW_ID);

	async function fitDiagram() {
		const bounds = getDiagramBounds(store.lanes, store.steps, store.laneHeight);
		if (bounds) await fitBounds(bounds, { padding: FIT_PADDING });
	}

	return { fitDiagram };
}
