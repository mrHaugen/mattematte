// Old URLs keep working: links shared while the app lived under /v2, and the v1 routes
// (/multiplication/time/2, /big-multiplication/lett/time/1) that people may have bookmarked.
// Anything else is a real 404.
import { error, redirect } from '@sveltejs/kit';

import { isOperation } from '#lib/facts.ts';

export function load({ params, url }: { params: { legacy: string }; url: URL }): never {
	const segments = params.legacy.split('/').filter(Boolean);
	if (segments[0] === 'v2') {
		redirect(301, `/${segments.slice(1).join('/')}${url.search}`);
	}
	if (isOperation(segments[0])) {
		redirect(301, `/${segments[0]}`);
	}
	error(404, 'Fant ikke siden');
}
