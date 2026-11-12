<script setup lang="ts">
import { Handle, Position } from '@vue-flow/core';

const SIDES = [
	{ id: 'top', position: Position.Top },
	{ id: 'right', position: Position.Right },
	{ id: 'bottom', position: Position.Bottom },
	{ id: 'left', position: Position.Left },
] as const;
</script>

<template>
	<!-- Every side is a source: the canvas runs in loose mode, so any handle can end a flow too. -->
	<div :class="$style.handles">
		<Handle
			v-for="side in SIDES"
			:id="side.id"
			:key="side.id"
			type="source"
			:position="side.position"
			:class="$style.handle"
		/>
	</div>
</template>

<style module lang="scss">
// No box of its own: the handles position against the node.
.handles {
	display: contents;
}

.handle {
	width: var(--spacing--xs);
	height: var(--spacing--xs);
	background: var(--color--foreground--shade-1);
	border: var(--border-width) solid var(--color--background--light-3);
	opacity: 0;
	transition: opacity 0.1s;

	:global(.vue-flow__node:hover) &,
	:global(.vue-flow__node.selected) &,
	:global(.vue-flow__handle.connecting) & {
		opacity: 1;
	}
}
</style>
