<script setup lang="ts">
import { N8nIcon, N8nText } from '@n8n/design-system';
import { useI18n } from '@n8n/i18n';

import { AUTONOMY_LEVELS, TASK_TYPE_ICONS, TASK_TYPES } from '../diagrams.constants';

const i18n = useI18n();
</script>

<template>
	<section :class="$style.legend" data-test-id="diagram-legend">
		<N8nText size="small" bold>{{ i18n.baseText('diagrams.legend.title') }}</N8nText>
		<N8nText size="small" color="text-light">{{ i18n.baseText('diagrams.legend.colors') }}</N8nText>
		<ul :class="$style.list">
			<li v-for="type in TASK_TYPES" :key="type">
				<N8nIcon :icon="TASK_TYPE_ICONS[type]" size="small" />
				{{ i18n.baseText(`diagrams.taskType.${type}`) }}
			</li>
			<li>
				<N8nIcon icon="arrow-up-right" size="small" />
				{{ i18n.baseText('diagrams.legend.external') }}
			</li>
			<li>
				<N8nIcon icon="clock" size="small" />
				{{ i18n.baseText('diagrams.legend.reminder') }}
			</li>
		</ul>
		<ul :class="$style.list">
			<li v-for="level in AUTONOMY_LEVELS" :key="level">
				<span :class="$style.badge">L{{ level }}</span>
				{{ i18n.baseText(`diagrams.autonomy.${level}`) }}
			</li>
		</ul>
		<N8nText size="small" color="text-light">{{
			i18n.baseText('diagrams.legend.gateway')
		}}</N8nText>
		<N8nText size="small" color="text-light">{{ i18n.baseText('diagrams.legend.dotted') }}</N8nText>
		<N8nText size="small" color="text-light">{{ i18n.baseText('diagrams.legend.delete') }}</N8nText>
	</section>
</template>

<style module lang="scss">
.legend {
	display: flex;
	flex-direction: column;
	gap: var(--spacing--2xs);
	padding: var(--spacing--md);
}

.list {
	display: flex;
	flex-wrap: wrap;
	gap: var(--spacing--3xs) var(--spacing--sm);
	margin: 0;
	padding: 0;
	list-style: none;
	font-size: var(--font-size--2xs);
	color: var(--color--text--tint-1);

	li {
		display: flex;
		align-items: center;
		gap: var(--spacing--4xs);
	}
}

.badge {
	padding: 0 var(--spacing--3xs);
	border-radius: var(--radius--full);
	background: var(--color--success--tint-2);
	color: var(--color--neutral-black);
	font-weight: var(--font-weight--bold);
}
</style>
