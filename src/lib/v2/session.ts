// The session state machine. Pure: UI dispatches events, persists `records`/`itemCounter` after each.
//
//   start → intro-show ⇄ intro-copy → (feedback) → …
//         → drill → feedback → next
//         → drill → error-model → error-copy → feedback → next
//   any   → summary on timeUp or when the count limit is reached

import { alternativesFor } from './alternatives';
import {
	allFacts,
	displayFor,
	parseFactId,
	pathOrder,
	tableFacts,
	type Fact,
	type FactDisplay,
	type FactId,
	type Operation
} from './facts';
import {
	applyAttempt,
	hasStreak,
	isNearlyKnown,
	markHintUsed,
	markIntroduced,
	MASTERY,
	type FactRecord,
	type Status
} from './mastery';
import { correctMessages, nearlyMessages, randomMessage } from './messages';
import { shuffle, type Rng } from './rng';
import {
	consumeRequeue,
	pickNext,
	requeueIndexFor,
	type PickKind,
	type Requeue
} from './scheduler';
import type { AnswerMode, InputMode, Limit } from './settings';

export type SessionMode = { kind: 'path' } | { kind: 'tables'; tables: number[] };

export interface SessionConfig {
	op: Operation;
	mode: SessionMode;
	limit: Limit;
	answerMode: AnswerMode;
}

export interface Item {
	/** per-operation item index (persisted counter) */
	index: number;
	id: FactId;
	fact: Fact;
	display: FactDisplay;
	kind: PickKind;
	input: InputMode;
	/** buttons only; reshuffled for the copy after an error */
	alternatives: number[] | null;
	hintLevel: number;
	errored: boolean;
}

export type Phase =
	| 'idle'
	| 'intro-show'
	| 'intro-copy'
	| 'drill'
	| 'feedback'
	| 'error-model'
	| 'error-copy'
	| 'summary';

export interface SessionStats {
	itemsDone: number;
	correctFirstTry: number;
	errors: number;
	hintsUsed: number;
	/** facts that went new/introducing → learning this session */
	newLearned: FactId[];
	/** facts that went learning → known this session */
	becameKnown: FactId[];
}

export interface SessionState {
	config: SessionConfig;
	records: Record<FactId, FactRecord>;
	itemCounter: number;
	pool: FactId[];
	order: FactId[];
	item: Item | null;
	phase: Phase;
	feedbackText: string;
	history: FactId[];
	requeue: Requeue[];
	lastKind: PickKind | null;
	drillsSinceIntro: number;
	stats: SessionStats;
	startedAt: number | null;
	endedAt: number | null;
}

export type SessionEvent =
	| { type: 'start'; at: number }
	| { type: 'answer'; value: number; thinkMs: number; at: number }
	| { type: 'hint'; at: number }
	/** intro-show → intro-copy ("Jeg er klar") */
	| { type: 'ready' }
	/** the big-table wizard finished all steps: counts as the intro copy */
	| { type: 'introDone'; at: number }
	/** UI timers after feedback (550 ms) and error-model (1500 ms) */
	| { type: 'continue'; at: number }
	| { type: 'timeUp'; at: number };

export interface SessionDeps {
	rng: Rng;
}

export const INTRO_RETRY_TEXT = 'Se på tallet over og prøv igjen 😊';

/**
 * Auto mode shows answer alternatives until the child has answered the fact correctly twice in
 * a row without a hint, then the numpad: retrieval instead of recognition, once a lucky pick
 * among three can be ruled out. A fact that slips (one wrong) gets the alternatives back.
 */
export function decideInput(record: FactRecord, answerMode: AnswerMode): InputMode {
	if (answerMode !== 'auto') return answerMode;
	return hasStreak(record.recent, MASTERY.NEARLY_KNOWN_STREAK) ? 'numpad' : 'buttons';
}

function poolFor(config: SessionConfig): { pool: FactId[]; order: FactId[] } {
	const pool =
		config.mode.kind === 'tables'
			? tableFacts(config.op, config.mode.tables)
			: allFacts(config.op).map((f) => f.id);
	const poolSet = new Set(pool);
	return { pool, order: pathOrder(config.op).filter((id) => poolSet.has(id)) };
}

export function createSession(
	config: SessionConfig,
	records: Record<FactId, FactRecord>,
	itemCounter: number
): SessionState {
	const { pool, order } = poolFor(config);
	return {
		config,
		records,
		itemCounter,
		pool,
		order,
		item: null,
		phase: 'idle',
		feedbackText: '',
		history: [],
		requeue: [],
		lastKind: null,
		drillsSinceIntro: 0,
		stats: {
			itemsDone: 0,
			correctFirstTry: 0,
			errors: 0,
			hintsUsed: 0,
			newLearned: [],
			becameKnown: []
		},
		startedAt: null,
		endedAt: null
	};
}

export function reduce(state: SessionState, event: SessionEvent, deps: SessionDeps): SessionState {
	if (state.phase === 'summary') return state;

	if (event.type === 'timeUp') return finish(state, event.at);

	switch (state.phase) {
		case 'idle':
			if (event.type === 'start') return nextItem({ ...state, startedAt: event.at }, deps);
			return state;

		case 'intro-show':
			if (event.type === 'ready') {
				return {
					...state,
					phase: 'intro-copy',
					feedbackText: '',
					item: reshuffled(state.item, deps)
				};
			}
			if (event.type === 'introDone') return introduced(state, event.at, deps);
			return state;

		case 'intro-copy':
			if (event.type === 'answer') return answerIntroCopy(state, event, deps);
			return state;

		case 'drill':
			if (event.type === 'hint') return useHint(state, event.at);
			if (event.type === 'answer') return answerDrill(state, event, deps);
			return state;

		case 'error-model':
			if (event.type === 'continue') {
				return { ...state, phase: 'error-copy', feedbackText: '', item: forCopy(state, deps) };
			}
			return state;

		case 'error-copy':
			if (event.type === 'answer') return answerErrorCopy(state, event, deps);
			return state;

		case 'feedback':
			if (event.type === 'continue') return afterItem(state, deps);
			return state;
	}
	return state;
}

/** Learning facts in the pool whose last two scored answers were correct. */
export function nearlyKnownIn(state: SessionState): FactId[] {
	return state.pool.filter((id) => isNearlyKnown(state.records[id]));
}

function limitReached(state: SessionState): boolean {
	return state.config.limit.kind === 'count' && state.stats.itemsDone >= state.config.limit.items;
}

// ---- transitions ----

function nextItem(state: SessionState, deps: SessionDeps): SessionState {
	const pick = pickNext({
		records: state.records,
		pool: state.pool,
		order: state.order,
		history: state.history,
		requeue: state.requeue,
		itemIndex: state.itemCounter,
		lastKind: state.lastKind,
		drillsSinceIntro: state.drillsSinceIntro,
		rng: deps.rng
	});
	if (!pick) return finish(state, state.startedAt ?? 0);

	const fact = parseFactId(pick.id);
	const record = state.records[pick.id];
	const display = displayFor(fact, deps.rng);
	const input = decideInput(record, state.config.answerMode);
	const item: Item = {
		index: state.itemCounter,
		id: pick.id,
		fact,
		display,
		kind: pick.kind,
		input,
		alternatives: input === 'buttons' ? alternativesFor(fact, display, deps.rng) : null,
		hintLevel: 0,
		errored: false
	};

	return {
		...state,
		item,
		phase: pick.kind === 'intro' ? 'intro-show' : 'drill',
		feedbackText: '',
		history: [...state.history, pick.id],
		requeue: consumeRequeue(state.requeue, pick.id),
		itemCounter: state.itemCounter + 1,
		lastKind: pick.kind,
		drillsSinceIntro: pick.kind === 'intro' ? 0 : state.drillsSinceIntro + 1
	};
}

function afterItem(state: SessionState, deps: SessionDeps): SessionState {
	if (limitReached(state)) return finish(state, state.startedAt ?? 0);
	return nextItem(state, deps);
}

function finish(state: SessionState, at: number): SessionState {
	return { ...state, phase: 'summary', endedAt: at, feedbackText: '' };
}

/**
 * The copy after a modelled fact (Cover-Copy-Compare): the answer is covered and the child
 * reproduces it. In auto mode that means typing it, even for a fact that had buttons —
 * picking among three is recognition, not reproduction. A child who chose buttons keeps
 * them, reshuffled.
 */
function forCopy(state: SessionState, deps: SessionDeps): Item | null {
	const item = state.item;
	if (!item) return null;
	if (state.config.answerMode === 'auto' && item.input === 'buttons') {
		return { ...item, input: 'numpad', alternatives: null };
	}
	return reshuffled(item, deps);
}

function reshuffled(item: Item | null, deps: SessionDeps): Item | null {
	if (!item || !item.alternatives) return item;
	return { ...item, alternatives: shuffle(item.alternatives, deps.rng) };
}

function useHint(state: SessionState, at: number): SessionState {
	const item = state.item;
	if (!item) return state;
	return {
		...state,
		item: { ...item, hintLevel: item.hintLevel + 1 },
		records: { ...state.records, [item.id]: markHintUsed(state.records[item.id], at) },
		stats: { ...state.stats, hintsUsed: state.stats.hintsUsed + 1 }
	};
}

function answerIntroCopy(
	state: SessionState,
	event: Extract<SessionEvent, { type: 'answer' }>,
	deps: SessionDeps
): SessionState {
	const item = state.item;
	if (!item) return state;
	if (event.value !== item.display.answer) {
		return { ...state, phase: 'intro-show', feedbackText: INTRO_RETRY_TEXT };
	}
	return introduced(state, event.at, deps);
}

/** The worked fact has been copied (or the wizard completed): new → introducing, one item done. */
function introduced(state: SessionState, at: number, deps: SessionDeps): SessionState {
	const item = state.item;
	if (!item) return state;
	return {
		...state,
		records: {
			...state.records,
			[item.id]: markIntroduced(state.records[item.id], item.index, at)
		},
		stats: { ...state.stats, itemsDone: state.stats.itemsDone + 1 },
		feedbackText: randomMessage(correctMessages, deps.rng),
		phase: 'feedback'
	};
}

function answerDrill(
	state: SessionState,
	event: Extract<SessionEvent, { type: 'answer' }>,
	deps: SessionDeps
): SessionState {
	const item = state.item;
	if (!item) return state;
	const before = state.records[item.id];
	const ok = event.value === item.display.answer;
	const after = applyAttempt(
		before,
		{
			kind: item.hintLevel > 0 ? 'hinted' : 'scored',
			ok,
			thinkMs: event.thinkMs,
			typed: item.input === 'numpad',
			at: event.at
		},
		item.index
	);
	const records = { ...state.records, [item.id]: after };

	if (ok) {
		return {
			...state,
			records,
			stats: trackPromotion(
				{
					...state.stats,
					itemsDone: state.stats.itemsDone + 1,
					correctFirstTry: state.stats.correctFirstTry + 1
				},
				item.id,
				before.status,
				after.status
			),
			feedbackText: randomMessage(correctMessages, deps.rng),
			phase: 'feedback'
		};
	}

	return {
		...state,
		records,
		item: { ...item, errored: true },
		requeue: [...state.requeue, { id: item.id, dueIndex: requeueIndexFor(item.index, deps.rng) }],
		stats: { ...state.stats, errors: state.stats.errors + 1 },
		feedbackText: randomMessage(nearlyMessages, deps.rng),
		phase: 'error-model'
	};
}

function answerErrorCopy(
	state: SessionState,
	event: Extract<SessionEvent, { type: 'answer' }>,
	deps: SessionDeps
): SessionState {
	const item = state.item;
	if (!item) return state;
	if (event.value !== item.display.answer) {
		return {
			...state,
			phase: 'error-model',
			feedbackText: randomMessage(nearlyMessages, deps.rng)
		};
	}
	return {
		...state,
		records: {
			...state.records,
			[item.id]: applyAttempt(
				state.records[item.id],
				{
					kind: 'copy',
					ok: true,
					thinkMs: event.thinkMs,
					typed: item.input === 'numpad',
					at: event.at
				},
				item.index
			)
		},
		stats: { ...state.stats, itemsDone: state.stats.itemsDone + 1 },
		feedbackText: randomMessage(correctMessages, deps.rng),
		phase: 'feedback'
	};
}

function trackPromotion(
	stats: SessionStats,
	id: FactId,
	before: Status,
	after: Status
): SessionStats {
	if (before === after) return stats;
	const out = { ...stats };
	if (
		(before === 'new' || before === 'introducing') &&
		after !== 'new' &&
		after !== 'introducing'
	) {
		out.newLearned = [...stats.newLearned, id];
	}
	if (after === 'known' && before !== 'known') {
		out.becameKnown = [...stats.becameKnown, id];
	}
	return out;
}
