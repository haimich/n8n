export type AutonomyLevel = 0 | 1 | 2 | 3 | 4;

export type TaskType = 'service' | 'user' | 'manual' | 'send' | 'rule';

export type StepKind = 'start' | 'end' | 'task' | 'gateway';

export type FlowKind = 'sequence' | 'reminder';

export type HandleSide = 'top' | 'right' | 'bottom' | 'left';

export interface XYPosition {
	x: number;
	y: number;
}

/** A vertical swimlane. The lane is the actor that owns the steps inside it. */
export interface Lane {
	id: string;
	name: string;
	color: LaneColor;
	width: number;
}

export type LaneColor = 'slate' | 'green' | 'orange' | 'purple' | 'blue' | 'red';

export interface Step {
	id: string;
	kind: StepKind;
	name: string;
	slug: string;
	description: string;
	position: XYPosition;
	/** Task only */
	taskType: TaskType;
	/** Task only */
	autonomy: AutonomyLevel;
	/** The step happens in a system outside the automation, e.g. a third-party platform. */
	external: boolean;
	trigger: string;
	rules: string;
	implementedBy: string;
	/** A reminder task fires on a schedule and nudges other steps. */
	isReminder: boolean;
	schedule: string;
	/** Gateway only: the flow that is taken when no other outcome matches. */
	defaultFlowId: string | null;
}

export interface Flow {
	id: string;
	source: string;
	target: string;
	sourceHandle: HandleSide;
	targetHandle: HandleSide;
	label: string;
	kind: FlowKind;
}

export interface DiagramDocument {
	version: 1;
	lanes: Lane[];
	steps: Step[];
	flows: Flow[];
}

export type DiagramSelection =
	| { type: 'step'; id: string }
	| { type: 'flow'; id: string }
	| { type: 'lane'; id: string };

export interface StepNodeData {
	step: Step;
	color: LaneColor;
	selected: boolean;
}

export interface FlowEdgeData {
	flow: Flow;
	isDefault: boolean;
	selected: boolean;
}
