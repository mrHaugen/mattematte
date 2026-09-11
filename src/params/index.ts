import { defineParams } from '@sveltejs/kit/params';

import { isOperation } from '#lib/v2/facts.ts';

/** `/v2/[op=v2op]` only accepts the three operation slugs; anything else 404s. */
// Read by SvelteKit itself, not imported by app code.
// fallow-ignore-next-line unused-export
export const params = defineParams({
	v2op: (param) => (isOperation(param) ? param : undefined)
});
