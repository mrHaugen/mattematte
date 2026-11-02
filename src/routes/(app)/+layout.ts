// Everything in the app depends on the active profile in localStorage, so it is
// rendered on the client only. Both values are literals so SvelteKit evaluates
// them statically and never imports this module on the server.
export const ssr = false;
export const prerender = false;
