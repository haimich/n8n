<script setup lang="ts">
import { computed } from 'vue';

import type { AutonomyLevel } from '../diagrams.types';
import { isHumanAutonomy } from '../diagrams.utils';

const props = defineProps<{ level: AutonomyLevel }>();

const tone = computed(() => {
	if (isHumanAutonomy(props.level)) return 'human';
	return props.level === 2 ? 'shared' : 'agent';
});
</script>

<template>
	<span :class="[$style.badge, $style[tone]]" data-test-id="diagram-autonomy-badge">
		L{{ level }}
	</span>
</template>

<style module lang="scss">
.badge {
	padding: 0 var(--spacing--3xs);
	border-radius: var(--radius--full);
	color: var(--color--neutral-black);
	font-weight: var(--font-weight--bold);
}

.human {
	background: var(--color--warning--tint-1);
}

.shared {
	background: var(--color--neutral-200);
}

.agent {
	background: var(--color--success--tint-2);
}
</style>
