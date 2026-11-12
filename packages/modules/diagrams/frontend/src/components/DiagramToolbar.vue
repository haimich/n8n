<script setup lang="ts">
import { N8nAlertDialog, N8nButton, N8nIconButton } from '@n8n/design-system';
import { useToast } from '@n8n/composables/useToast';
import { useI18n } from '@n8n/i18n';
import { useVueFlow } from '@vue-flow/core';
import { ref } from 'vue';

import { useDiagramExport } from '../composables/useDiagramExport';
import { DIAGRAM_FLOW_ID, LANE_HEADER_HEIGHT, STEP_SIZES } from '../diagrams.constants';
import { useDiagramsStore } from '../diagrams.store';
import type { Step, StepKind } from '../diagrams.types';

// Leaves room for the label under an end event.
const STEP_GAP = 64;

const store = useDiagramsStore();
const i18n = useI18n();
const toast = useToast();
const { fitView } = useVueFlow(DIAGRAM_FLOW_ID);
const { exportPng } = useDiagramExport();

const isExporting = ref(false);
const isNewOpen = ref(false);

/** New steps go into the selected lane (or the lane of the selected step), below its lowest step. */
function getTargetLaneId() {
	const selection = store.selection;
	if (selection?.type === 'lane') return selection.id;
	if (store.selectedStep) return store.getLaneOfStep(store.selectedStep)?.id;
	return store.lanes[0]?.id;
}

function addStep(kind: StepKind, overrides: Partial<Step> = {}) {
	const laneId = getTargetLaneId();
	if (!laneId) return;
	const stepsInLane = store.steps.filter((s) => store.getLaneOfStep(s)?.id === laneId);
	const y = stepsInLane.reduce(
		(max, s) => Math.max(max, s.position.y + STEP_SIZES[s.kind].height + STEP_GAP),
		LANE_HEADER_HEIGHT + STEP_GAP,
	);
	store.addStep(kind, laneId, y, overrides);
}

function addLane() {
	const lane = store.addLane(i18n.baseText('diagrams.lane.defaultName'));
	store.select({ type: 'lane', id: lane.id });
}

async function onExport() {
	isExporting.value = true;
	try {
		const date = new Date().toISOString().slice(0, 10);
		await exportPng(`diagram-${date}.png`);
	} catch (error) {
		toast.showError(error, i18n.baseText('diagrams.toolbar.export.error'));
	} finally {
		isExporting.value = false;
	}
}

function onNewDiagram() {
	store.clear();
	isNewOpen.value = false;
	void fitView();
}
</script>

<template>
	<div :class="$style.toolbar" data-test-id="diagram-toolbar">
		<div :class="$style.group">
			<N8nButton
				variant="outline"
				size="small"
				icon="plus"
				data-test-id="diagram-add-lane"
				@click="addLane"
			>
				{{ i18n.baseText('diagrams.toolbar.addLane') }}
			</N8nButton>
			<span :class="$style.divider" />
			<N8nButton
				variant="ghost"
				size="small"
				icon="circle"
				data-test-id="diagram-add-start"
				@click="addStep('start')"
			>
				{{ i18n.baseText('diagrams.kind.start') }}
			</N8nButton>
			<N8nButton
				variant="ghost"
				size="small"
				icon="square"
				data-test-id="diagram-add-task"
				@click="addStep('task')"
			>
				{{ i18n.baseText('diagrams.kind.task') }}
			</N8nButton>
			<N8nButton
				variant="ghost"
				size="small"
				icon="git-branch"
				data-test-id="diagram-add-gateway"
				@click="addStep('gateway')"
			>
				{{ i18n.baseText('diagrams.kind.gateway') }}
			</N8nButton>
			<N8nButton
				variant="ghost"
				size="small"
				icon="clock"
				data-test-id="diagram-add-reminder"
				@click="addStep('task', { isReminder: true, autonomy: 4 })"
			>
				{{ i18n.baseText('diagrams.kind.reminder') }}
			</N8nButton>
			<N8nButton
				variant="ghost"
				size="small"
				icon="circle-dot"
				data-test-id="diagram-add-end"
				@click="addStep('end')"
			>
				{{ i18n.baseText('diagrams.kind.end') }}
			</N8nButton>
		</div>
		<div :class="$style.group">
			<N8nIconButton
				variant="ghost"
				size="small"
				icon="undo-2"
				:disabled="!store.canUndo"
				:aria-label="i18n.baseText('diagrams.toolbar.undo')"
				:title="i18n.baseText('diagrams.toolbar.undo')"
				data-test-id="diagram-undo"
				@click="store.undo()"
			/>
			<N8nIconButton
				variant="ghost"
				size="small"
				icon="redo-2"
				:disabled="!store.canRedo"
				:aria-label="i18n.baseText('diagrams.toolbar.redo')"
				:title="i18n.baseText('diagrams.toolbar.redo')"
				data-test-id="diagram-redo"
				@click="store.redo()"
			/>
			<span :class="$style.divider" />
			<N8nIconButton
				variant="ghost"
				size="small"
				icon="maximize"
				:aria-label="i18n.baseText('diagrams.toolbar.fitView')"
				:title="i18n.baseText('diagrams.toolbar.fitView')"
				data-test-id="diagram-fit-view"
				@click="fitView()"
			/>
			<N8nButton
				variant="ghost"
				size="small"
				icon="file-plus"
				data-test-id="diagram-new"
				@click="isNewOpen = true"
			>
				{{ i18n.baseText('diagrams.toolbar.new') }}
			</N8nButton>
			<N8nButton
				variant="solid"
				size="small"
				icon="download"
				:loading="isExporting"
				data-test-id="diagram-export-png"
				@click="onExport"
			>
				{{ i18n.baseText('diagrams.toolbar.export') }}
			</N8nButton>
		</div>
		<N8nAlertDialog
			v-model:open="isNewOpen"
			:title="i18n.baseText('diagrams.toolbar.new.title')"
			:description="i18n.baseText('diagrams.toolbar.new.description')"
			:action-label="i18n.baseText('diagrams.toolbar.new.confirm')"
			:cancel-label="i18n.baseText('diagrams.toolbar.new.cancel')"
			action-variant="destructive"
			@action="onNewDiagram"
		/>
	</div>
</template>

<style module lang="scss">
.toolbar {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: var(--spacing--sm);
	padding: var(--spacing--2xs) var(--spacing--sm);
	border-bottom: var(--border);
	background: var(--color--background--light-3);
	flex-wrap: wrap;
}

.group {
	display: flex;
	align-items: center;
	gap: var(--spacing--3xs);
	flex-wrap: wrap;
}

.divider {
	width: var(--border-width);
	height: var(--spacing--md);
	margin: 0 var(--spacing--3xs);
	background: var(--color--foreground);
}
</style>
