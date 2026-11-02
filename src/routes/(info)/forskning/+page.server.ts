// The research report is the markdown file at the repo root, rendered at build time so the
// page is static and `marked` never reaches the browser.
import { marked } from 'marked';

import report from '../../../../The_Best_Evidence-Based_Ways_to_Teach_Multiplication_Facts.md?raw';

export const prerender = true;

export function load(): { html: string } {
	return { html: marked.parse(report, { async: false }) };
}
