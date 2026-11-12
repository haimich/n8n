<script setup lang="ts">
import { useDocumentTitle } from '@n8n/composables/useDocumentTitle';
import { useI18n } from '@n8n/i18n';
import { onMounted } from 'vue';

import DiagramCanvas from '../components/DiagramCanvas.vue';
import DiagramDetailsPanel from '../components/DiagramDetailsPanel.vue';
import DiagramToolbar from '../components/DiagramToolbar.vue';

const i18n = useI18n();
const documentTitle = useDocumentTitle();

onMounted(() => {
	documentTitle.set(i18n.baseText('diagrams.title'));
});
</script>

<template>
	<div :class="$style.view" data-test-id="diagrams-view">
		<div :class="$style.main">
			<DiagramToolbar />
			<div :class="$style.canvas">
				<DiagramCanvas />
			</div>
		</div>
		<DiagramDetailsPanel />
	</div>
</template>

<style module lang="scss">
.view {
	display: flex;
	width: 100%;
	height: 100%;
	overflow: hidden;
}

.main {
	display: flex;
	flex-direction: column;
	flex: 1;
	min-width: 0;
}

.canvas {
	flex: 1;
	min-height: 0;
}
</style>
