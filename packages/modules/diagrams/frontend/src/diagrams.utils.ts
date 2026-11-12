import type { HandleSide, LaneColor } from './diagrams.types';

const HANDLE_SIDES: readonly string[] = ['top', 'right', 'bottom', 'left'];

export function isHandleSide(value: unknown): value is HandleSide {
	return typeof value === 'string' && HANDLE_SIDES.includes(value);
}

/** The lane colour as a CSS value, built from design-system palette primitives. */
export function laneColorVar(color: LaneColor) {
	return `var(--color--${color}-500)`;
}

export function slugify(value: string) {
	return value
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
}
