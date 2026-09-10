// Incremental-rehearsal-inspired item selection. Pure: state in, one pick out.

import type { FactId } from './facts';
import { MASTERY, type FactRecord } from './mastery';
import { pickWeighted, randInt, type Rng } from './rng';

export const SCHEDULER = {
	/** at most this many facts in `introducing` at once */
	MAX_INTRODUCING: 2,
	/** below this many drillable facts, introduce as soon as allowed (brand-new learner) */
	MIN_DRILL_POOL: 3,
	/** otherwise at least this many drills between intros */
	INTRO_GAP: 5,
	NO_REPEAT_WINDOW: 3,
	MIN_POOL_FOR_WINDOW: 4,
	REQUEUE_MIN: 2,
	REQUEUE_MAX: 4,
	/** bucket shares, renormalised over the non-empty buckets */
	SHARE: { introducing: 0.35, learning: 0.4, known: 0.25 },
	GAP_BONUS_CAP: 20
} as const;

export interface Requeue {
	id: FactId;
	dueIndex: number;
}

export type PickKind = 'intro' | 'drill';

export interface Pick {
	id: FactId;
	kind: PickKind;
}

export interface SchedulerContext {
	records: Record<FactId, FactRecord>;
	/** allowed ids (path: all facts; manual: the selected tables) */
	pool: readonly FactId[];
	/** pathOrder filtered to the pool — defines which `new` fact comes next */
	order: readonly FactId[];
	/** ids picked this session, oldest first */
	history: readonly FactId[];
	requeue: readonly Requeue[];
	/** index the next pick will get */
	itemIndex: number;
	lastKind: PickKind | null;
	drillsSinceIntro: number;
	rng: Rng;
}

type BucketName = keyof typeof SCHEDULER.SHARE;

export interface Buckets {
	introducing: FactId[];
	learning: FactId[];
	known: FactId[];
	/** `new` facts in path order */
	next: FactId[];
}

export function buckets(ctx: SchedulerContext): Buckets {
	const b: Buckets = { introducing: [], learning: [], known: [], next: [] };
	const poolSet = new Set(ctx.pool);
	for (const id of ctx.pool) {
		const r = ctx.records[id];
		if (!r) continue;
		if (r.status === 'introducing') b.introducing.push(id);
		else if (r.status === 'learning') b.learning.push(id);
		else if (r.status === 'known') b.known.push(id);
	}
	for (const id of ctx.order) {
		if (poolSet.has(id) && ctx.records[id]?.status === 'new') b.next.push(id);
	}
	return b;
}

/** Weakness × spacing: errors and slow retrieval raise the weight; so does not having been asked for a while. */
export function weightOf(r: FactRecord, itemIndex: number): number {
	const recentErrors = r.recent.filter((x) => !x.ok).length;
	const avgThinkSec = (r.avgThinkMs ?? MASTERY.DEFAULT_THINK_MS) / 1000;
	const gap =
		r.lastAskedIndex < 0
			? SCHEDULER.GAP_BONUS_CAP
			: Math.min(Math.max(itemIndex - r.lastAskedIndex, 0), SCHEDULER.GAP_BONUS_CAP);
	return (1 + 3 * recentErrors + avgThinkSec) * (1 + gap / 10);
}

export function requeueIndexFor(itemIndex: number, rng: Rng): number {
	return itemIndex + randInt(SCHEDULER.REQUEUE_MIN, SCHEDULER.REQUEUE_MAX, rng);
}

/** Drop every re-queue entry for an id once it has been served. */
export function consumeRequeue(requeue: readonly Requeue[], id: FactId): Requeue[] {
	return requeue.filter((q) => q.id !== id);
}

export function pickNext(ctx: SchedulerContext): Pick | null {
	if (ctx.pool.length === 0) return null;
	const poolSet = new Set(ctx.pool);

	// 1. A due re-queue wins, even inside the no-repeat window.
	const due = ctx.requeue
		.filter((q) => q.dueIndex <= ctx.itemIndex && poolSet.has(q.id))
		.sort((x, y) => x.dueIndex - y.dueIndex);
	if (due.length > 0) return { id: due[0].id, kind: 'drill' };

	// 2. Buckets
	const b = buckets(ctx);
	const drillable = b.introducing.length + b.learning.length + b.known.length;

	// 3. Introduce a new fact?
	const canIntro =
		b.next.length > 0 &&
		b.introducing.length < SCHEDULER.MAX_INTRODUCING &&
		ctx.lastKind !== 'intro';
	const wantIntro =
		drillable < SCHEDULER.MIN_DRILL_POOL || ctx.drillsSinceIntro >= SCHEDULER.INTRO_GAP;
	if (canIntro && wantIntro) return { id: b.next[0], kind: 'intro' };

	if (drillable === 0) {
		// Nothing to drill; only possible if intro was blocked. Introduce anyway or give up.
		return b.next.length > 0 ? { id: b.next[0], kind: 'intro' } : null;
	}

	// 4. Pick a bucket by share, then a fact by weakness within it
	const candidates = (['introducing', 'learning', 'known'] as BucketName[])
		.map((name) => ({ name, ids: b[name] }))
		.filter((c) => c.ids.length > 0);
	const chosen = pickWeighted(
		candidates,
		candidates.map((c) => SCHEDULER.SHARE[c.name]),
		ctx.rng
	);
	const ordered = [chosen, ...candidates.filter((c) => c !== chosen)];

	// 5. No-repeat window
	const useWindow = ctx.pool.length >= SCHEDULER.MIN_POOL_FOR_WINDOW;
	const recent = new Set(useWindow ? ctx.history.slice(-SCHEDULER.NO_REPEAT_WINDOW) : []);

	for (const c of ordered) {
		const ids = c.ids.filter((id) => !recent.has(id));
		if (ids.length > 0) return { id: weightedPick(ids, ctx), kind: 'drill' };
	}
	// Everything drillable is inside the window: ignore it
	return {
		id: weightedPick(
			candidates.flatMap((c) => c.ids),
			ctx
		),
		kind: 'drill'
	};
}

function weightedPick(ids: FactId[], ctx: SchedulerContext): FactId {
	return pickWeighted(
		ids,
		ids.map((id) => weightOf(ctx.records[id], ctx.itemIndex)),
		ctx.rng
	);
}
