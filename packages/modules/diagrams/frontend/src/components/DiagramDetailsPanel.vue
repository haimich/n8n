<script setup lang="ts">
import {
	N8nButton,
	N8nHeading,
	N8nInput,
	N8nInputLabel,
	N8nOption,
	N8nSegmentControl,
	N8nSelect,
	N8nSwitch,
	N8nText,
} from '@n8n/design-system';
import { useI18n } from '@n8n/i18n';
import { computed } from 'vue';

import { AUTONOMY_LEVELS, LANE_COLORS, TASK_TYPES } from '../diagrams.constants';
import { useDiagramsStore } from '../diagrams.store';
import type {
	AutonomyLevel,
	Flow,
	FlowKind,
	Lane,
	LaneColor,
	Step,
	TaskType,
} from '../diagrams.types';
import { slugify } from '../diagrams.utils';
import DiagramLegend from './DiagramLegend.vue';

const store = useDiagramsStore();
const i18n = useI18n();

const step = computed(() => store.selectedStep);
const flow = computed(() => store.selectedFlow);
const lane = computed(() => store.selectedLane);

const autonomyOptions = AUTONOMY_LEVELS.map((level) => ({
	label: `L${level}`,
	value: `L${level}`,
}));

const outcomes = computed(() => {
	if (!step.value) return [];
	return store.getOutgoingFlows(step.value.id).map((f) => ({
		flow: f,
		target: store.getStep(f.target),
	}));
});

const stepLaneId = computed(() => (step.value ? store.getLaneOfStep(step.value)?.id : undefined));

const kindLabel = computed(() => {
	if (!step.value) return '';
	if (step.value.isReminder) return i18n.baseText('diagrams.kind.reminder');
	return i18n.baseText(`diagrams.kind.${step.value.kind}`);
});

function patchStep(patch: Partial<Omit<Step, 'id'>>) {
	if (step.value) store.updateStep(step.value.id, patch);
}

function patchFlow(patch: Partial<Pick<Flow, 'label' | 'kind'>>) {
	if (flow.value) store.updateFlow(flow.value.id, patch);
}

function patchLane(patch: Partial<Omit<Lane, 'id'>>) {
	if (lane.value) store.updateLane(lane.value.id, patch);
}

function onActorChange(laneId: string) {
	if (step.value) store.moveStepToLane(step.value.id, laneId);
}

function onAutonomyChange(value: string) {
	const level = Number(value.slice(1));
	const match = AUTONOMY_LEVELS.find((l) => l === level);
	if (match !== undefined) patchStep({ autonomy: match });
}

function stepName(target: Step | undefined) {
	return target?.name || i18n.baseText('diagrams.step.untitled');
}

function autonomyCaption(level: AutonomyLevel) {
	return i18n.baseText(`diagrams.autonomy.${level}`);
}
</script>

<template>
	<aside :class="$style.panel" data-test-id="diagram-details-panel">
		<!-- Step -->
		<div v-if="step" :class="$style.content">
			<header :class="$style.header">
				<N8nText size="small" color="text-light">{{ kindLabel }}</N8nText>
				<N8nHeading tag="h2" size="large" bold>
					{{ step.name || i18n.baseText('diagrams.step.untitled') }}
				</N8nHeading>
				<N8nText v-if="step.slug || step.name" size="small" color="text-light">
					{{ step.slug || slugify(step.name) }}
				</N8nText>
			</header>

			<N8nInputLabel :label="i18n.baseText('diagrams.field.name')">
				<N8nInput
					:model-value="step.name"
					data-test-id="diagram-field-name"
					@update:model-value="patchStep({ name: $event })"
				/>
			</N8nInputLabel>
			<N8nInputLabel :label="i18n.baseText('diagrams.field.slug')">
				<N8nInput
					:model-value="step.slug"
					:placeholder="slugify(step.name)"
					data-test-id="diagram-field-slug"
					@update:model-value="patchStep({ slug: slugify($event) })"
				/>
			</N8nInputLabel>
			<N8nInputLabel :label="i18n.baseText('diagrams.field.description')">
				<N8nInput
					type="textarea"
					:rows="3"
					:model-value="step.description"
					data-test-id="diagram-field-description"
					@update:model-value="patchStep({ description: $event })"
				/>
			</N8nInputLabel>
			<N8nInputLabel :label="i18n.baseText('diagrams.field.actor')">
				<N8nSelect
					:model-value="stepLaneId"
					data-test-id="diagram-field-actor"
					@update:model-value="onActorChange"
				>
					<N8nOption
						v-for="l in store.lanes"
						:key="l.id"
						:value="l.id"
						:label="l.name || i18n.baseText('diagrams.lane.untitled')"
					/>
				</N8nSelect>
			</N8nInputLabel>

			<template v-if="step.kind === 'task'">
				<N8nInputLabel :label="i18n.baseText('diagrams.field.taskType')">
					<N8nSelect
						:model-value="step.taskType"
						data-test-id="diagram-field-task-type"
						@update:model-value="(value: TaskType) => patchStep({ taskType: value })"
					>
						<N8nOption
							v-for="type in TASK_TYPES"
							:key="type"
							:value="type"
							:label="i18n.baseText(`diagrams.taskType.${type}`)"
						/>
					</N8nSelect>
				</N8nInputLabel>
				<N8nInputLabel :label="i18n.baseText('diagrams.field.autonomy')">
					<div :class="$style.autonomy">
						<N8nSegmentControl
							:model-value="`L${step.autonomy}`"
							:options="autonomyOptions"
							size="small"
							data-test-id="diagram-field-autonomy"
							@update:model-value="(value) => onAutonomyChange(String(value))"
						/>
						<N8nText size="small" color="text-light">
							{{ autonomyCaption(step.autonomy) }}
						</N8nText>
					</div>
				</N8nInputLabel>
				<N8nSwitch
					:model-value="step.external"
					:label="i18n.baseText('diagrams.field.external')"
					size="small"
					data-test-id="diagram-field-external"
					@update:model-value="(value: boolean) => patchStep({ external: value })"
				/>
				<N8nSwitch
					:model-value="step.isReminder"
					:label="i18n.baseText('diagrams.field.isReminder')"
					size="small"
					data-test-id="diagram-field-reminder"
					@update:model-value="(value: boolean) => patchStep({ isReminder: value })"
				/>
				<N8nInputLabel v-if="step.isReminder" :label="i18n.baseText('diagrams.field.schedule')">
					<N8nInput
						:model-value="step.schedule"
						:placeholder="i18n.baseText('diagrams.field.schedule.placeholder')"
						data-test-id="diagram-field-schedule"
						@update:model-value="patchStep({ schedule: $event })"
					/>
				</N8nInputLabel>
			</template>

			<N8nInputLabel v-if="step.kind !== 'end'" :label="i18n.baseText('diagrams.field.trigger')">
				<N8nInput
					:model-value="step.trigger"
					data-test-id="diagram-field-trigger"
					@update:model-value="patchStep({ trigger: $event })"
				/>
			</N8nInputLabel>

			<div v-if="outcomes.length" :class="$style.section">
				<N8nText size="small" bold>{{ i18n.baseText('diagrams.field.outcomes') }}</N8nText>
				<ul :class="$style.outcomes" data-test-id="diagram-outcomes">
					<li v-for="o in outcomes" :key="o.flow.id" :class="$style.outcome">
						<input
							v-if="step.kind === 'gateway'"
							type="radio"
							:name="`default-${step.id}`"
							:checked="step.defaultFlowId === o.flow.id"
							:title="i18n.baseText('diagrams.field.defaultPath')"
							:aria-label="i18n.baseText('diagrams.field.defaultPath')"
							@change="store.setDefaultFlow(step.id, o.flow.id)"
						/>
						<button
							type="button"
							:class="$style.outcomeLink"
							@click="store.select({ type: 'flow', id: o.flow.id })"
						>
							<span v-if="o.flow.label">{{ o.flow.label }} →</span>
							<span v-else-if="o.flow.kind === 'reminder'">
								{{ i18n.baseText('diagrams.flow.reminds') }}
							</span>
							<strong>{{ stepName(o.target) }}</strong>
						</button>
					</li>
				</ul>
				<N8nText v-if="step.kind === 'gateway'" size="xsmall" color="text-light">
					{{ i18n.baseText('diagrams.field.defaultPath.hint') }}
				</N8nText>
			</div>

			<template v-if="step.kind === 'task' || step.kind === 'gateway'">
				<N8nInputLabel :label="i18n.baseText('diagrams.field.rules')">
					<N8nInput
						type="textarea"
						:rows="2"
						:model-value="step.rules"
						data-test-id="diagram-field-rules"
						@update:model-value="patchStep({ rules: $event })"
					/>
				</N8nInputLabel>
			</template>
			<N8nInputLabel
				v-if="step.kind === 'task'"
				:label="i18n.baseText('diagrams.field.implementedBy')"
			>
				<N8nInput
					:model-value="step.implementedBy"
					:placeholder="i18n.baseText('diagrams.field.implementedBy.placeholder')"
					data-test-id="diagram-field-implemented-by"
					@update:model-value="patchStep({ implementedBy: $event })"
				/>
			</N8nInputLabel>

			<N8nButton
				variant="destructive"
				size="small"
				icon="trash-2"
				data-test-id="diagram-delete-step"
				@click="store.removeStep(step.id)"
			>
				{{ i18n.baseText('diagrams.action.deleteStep') }}
			</N8nButton>
		</div>

		<!-- Flow -->
		<div v-else-if="flow" :class="$style.content">
			<header :class="$style.header">
				<N8nText size="small" color="text-light">{{ i18n.baseText('diagrams.kind.flow') }}</N8nText>
				<N8nHeading tag="h2" size="large" bold>
					{{ stepName(store.getStep(flow.source)) }} → {{ stepName(store.getStep(flow.target)) }}
				</N8nHeading>
			</header>
			<N8nInputLabel :label="i18n.baseText('diagrams.field.label')">
				<N8nInput
					:model-value="flow.label"
					:placeholder="i18n.baseText('diagrams.field.label.placeholder')"
					data-test-id="diagram-field-flow-label"
					@update:model-value="patchFlow({ label: $event })"
				/>
			</N8nInputLabel>
			<N8nInputLabel :label="i18n.baseText('diagrams.field.flowKind')">
				<N8nSelect
					:model-value="flow.kind"
					data-test-id="diagram-field-flow-kind"
					@update:model-value="(value: FlowKind) => patchFlow({ kind: value })"
				>
					<N8nOption value="sequence" :label="i18n.baseText('diagrams.flowKind.sequence')" />
					<N8nOption value="reminder" :label="i18n.baseText('diagrams.flowKind.reminder')" />
				</N8nSelect>
			</N8nInputLabel>
			<N8nButton
				variant="destructive"
				size="small"
				icon="trash-2"
				data-test-id="diagram-delete-flow"
				@click="store.removeFlow(flow.id)"
			>
				{{ i18n.baseText('diagrams.action.deleteFlow') }}
			</N8nButton>
		</div>

		<!-- Lane -->
		<div v-else-if="lane" :class="$style.content">
			<header :class="$style.header">
				<N8nText size="small" color="text-light">{{ i18n.baseText('diagrams.kind.lane') }}</N8nText>
				<N8nHeading tag="h2" size="large" bold>
					{{ lane.name || i18n.baseText('diagrams.lane.untitled') }}
				</N8nHeading>
			</header>
			<N8nInputLabel :label="i18n.baseText('diagrams.field.actorName')">
				<N8nInput
					:model-value="lane.name"
					data-test-id="diagram-field-lane-name"
					@update:model-value="patchLane({ name: $event })"
				/>
			</N8nInputLabel>
			<N8nInputLabel :label="i18n.baseText('diagrams.field.color')">
				<N8nSelect
					:model-value="lane.color"
					data-test-id="diagram-field-lane-color"
					@update:model-value="(value: LaneColor) => patchLane({ color: value })"
				>
					<N8nOption
						v-for="color in LANE_COLORS"
						:key="color"
						:value="color"
						:label="i18n.baseText(`diagrams.color.${color}`)"
					/>
				</N8nSelect>
			</N8nInputLabel>
			<N8nButton
				variant="destructive"
				size="small"
				icon="trash-2"
				:disabled="!store.canRemoveLane(lane.id)"
				:title="
					store.canRemoveLane(lane.id)
						? undefined
						: i18n.baseText('diagrams.action.deleteLane.disabled')
				"
				data-test-id="diagram-delete-lane"
				@click="store.removeLane(lane.id)"
			>
				{{ i18n.baseText('diagrams.action.deleteLane') }}
			</N8nButton>
		</div>

		<div v-else :class="$style.content">
			<N8nText color="text-light">{{ i18n.baseText('diagrams.panel.empty') }}</N8nText>
		</div>

		<DiagramLegend :class="$style.legend" />
	</aside>
</template>

<style module lang="scss">
.panel {
	display: flex;
	flex-direction: column;
	width: 360px;
	min-width: 360px;
	height: 100%;
	overflow-y: auto;
	border-left: var(--border);
	background: var(--color--background--light-3);
}

.content {
	display: flex;
	flex-direction: column;
	gap: var(--spacing--sm);
	padding: var(--spacing--md);
}

.header {
	display: flex;
	flex-direction: column;
	gap: var(--spacing--4xs);
}

.autonomy {
	display: flex;
	flex-direction: column;
	gap: var(--spacing--3xs);
}

.section {
	display: flex;
	flex-direction: column;
	gap: var(--spacing--3xs);
}

.outcomes {
	display: flex;
	flex-direction: column;
	gap: var(--spacing--4xs);
	margin: 0;
	padding: 0;
	list-style: none;
}

.outcome {
	display: flex;
	align-items: center;
	gap: var(--spacing--2xs);
	font-size: var(--font-size--sm);
}

.outcomeLink {
	all: unset;
	display: flex;
	gap: var(--spacing--4xs);
	cursor: pointer;
	color: var(--color--text);

	&:hover {
		text-decoration: underline;
	}
}

.legend {
	margin-top: auto;
	border-top: var(--border);
}
</style>
