import { defineFrontendModule } from '@n8n/frontend-module-sdk';

import { DIAGRAMS_VIEW } from './diagrams.constants';

/**
 * Keep this file import-light: types and the SDK only. Views load lazily, and stores are
 * referenced inside route guards or handlers, never at module scope.
 *
 * Diagrams is frontend-only in v1: the route has no `custom` middleware, so it does not
 * depend on a backend module being active.
 */
export const DiagramsModule = defineFrontendModule({
	id: 'diagrams',
	name: 'Diagrams',
	description: 'Swimlane diagrams to design automations, their actors and autonomy levels.',
	icon: 'waypoints',
	routes: [
		{
			path: '/diagrams',
			name: DIAGRAMS_VIEW,
			component: async () => await import('./views/DiagramsView.vue'),
			meta: { middleware: ['authenticated'] },
		},
	],
});
