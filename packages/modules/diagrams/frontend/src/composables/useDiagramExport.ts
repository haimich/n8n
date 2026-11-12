import { useVueFlow } from '@vue-flow/core';
import { nextTick } from 'vue';

import { DIAGRAM_FLOW_ID, STEP_SIZES } from '../diagrams.constants';
import { useDiagramsStore } from '../diagrams.store';

const EXPORT_PADDING = 32;
const EXPORT_PIXEL_RATIO = 2;

/**
 * Renders the whole diagram (all lanes, not only the visible part) to a PNG download.
 * The pane that carries the zoom transform is the one we capture, with an identity zoom.
 */
export function useDiagramExport() {
	const store = useDiagramsStore();
	const { vueFlowRef } = useVueFlow(DIAGRAM_FLOW_ID);

	function getDiagramBounds() {
		const laneWidth = store.lanes.reduce((sum, lane) => sum + lane.width, 0);
		// Reminder clocks and event labels reach past the step box, so take the steps into account.
		const stepRight = store.steps.reduce(
			(max, step) => Math.max(max, step.position.x + STEP_SIZES[step.kind].width),
			0,
		);
		const stepLeft = store.steps.reduce((min, step) => Math.min(min, step.position.x), 0);
		return {
			x: Math.min(0, stepLeft) - EXPORT_PADDING,
			y: -EXPORT_PADDING,
			width: Math.max(laneWidth, stepRight) - Math.min(0, stepLeft) + EXPORT_PADDING * 2,
			height: store.laneHeight + EXPORT_PADDING * 2,
		};
	}

	async function exportPng(fileName: string) {
		const paneElement = vueFlowRef.value?.querySelector<HTMLElement>(
			'.vue-flow__transformationpane',
		);
		if (!paneElement) return;

		// The image shows the diagram, not the editing state.
		store.select(null);
		await nextTick();

		const { toPng } = await import('html-to-image');
		const bounds = getDiagramBounds();
		const background = getComputedStyle(document.body).getPropertyValue('--color--background');

		const dataUrl = await toPng(paneElement, {
			width: bounds.width,
			height: bounds.height,
			pixelRatio: EXPORT_PIXEL_RATIO,
			backgroundColor: background.trim() || '#ffffff',
			filter: (node) => !(node instanceof Element && node.classList.contains('vue-flow__handle')),
			style: {
				width: `${bounds.width}px`,
				height: `${bounds.height}px`,
				transform: `translate(${-bounds.x}px, ${-bounds.y}px) scale(1)`,
			},
		});

		const link = document.createElement('a');
		link.download = fileName;
		link.href = dataUrl;
		link.click();
	}

	return { exportPng, getDiagramBounds };
}
