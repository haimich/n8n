import type { IconName } from '@n8n/design-system';

import type { AutonomyLevel, LaneColor, StepKind, TaskType } from './diagrams.types';

export const DIAGRAMS_VIEW = 'Diagrams';

/** Vue Flow instance id, shared by the canvas and the PNG export. */
export const DIAGRAM_FLOW_ID = 'diagrams-editor';

export const DIAGRAM_STORAGE_KEY = 'n8n-diagrams-v1';

export const AUTONOMY_LEVELS: readonly AutonomyLevel[] = [0, 1, 2, 3, 4];

export const TASK_TYPES: readonly TaskType[] = ['service', 'user', 'manual', 'send', 'rule'];

export const TASK_TYPE_ICONS: Record<TaskType, IconName> = {
	service: 'cog',
	user: 'smile',
	manual: 'wrench',
	send: 'mail',
	rule: 'scale',
};

export const LANE_COLORS: readonly LaneColor[] = [
	'slate',
	'green',
	'orange',
	'purple',
	'blue',
	'red',
];

export const DEFAULT_LANE_WIDTH = 320;
export const MIN_LANE_WIDTH = 160;
/** Lane widths snap to this step, so lane centres stay on the grid too. */
export const LANE_WIDTH_STEP = 32;
export const MIN_LANE_HEIGHT = 900;
export const LANE_BOTTOM_PADDING = 200;
export const LANE_HEADER_HEIGHT = 48;

export const GRID_SIZE = 16;

/**
 * Every size is a multiple of 2 * GRID_SIZE. A step then has its centre on the grid, so
 * connected steps in one lane line up after Vue Flow snaps their positions.
 */
export const STEP_SIZES: Record<StepKind, { width: number; height: number }> = {
	task: { width: 192, height: 64 },
	gateway: { width: 64, height: 64 },
	start: { width: 32, height: 32 },
	end: { width: 32, height: 32 },
};
