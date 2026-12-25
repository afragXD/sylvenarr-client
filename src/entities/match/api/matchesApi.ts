import { z } from 'zod';

import { apiFetchJson } from '@/shared/api/http';

import { DEFAULT_MATCH_RULES } from '../model/matchRules';
import type {
	BotDifficulty,
	LiveMatchItem,
	Match,
	MatchHistoryDetail,
	MatchHistoryItem,
	MatchRules,
} from '../model/types';

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null;

const matchBaseEnvelopeSchema = z
	.object({
		id: z.string(),
		inviteCode: z.string(),
		draft: z.record(z.string(), z.unknown()),
	})
	.loose();

const matchHistoryDetailEnvelopeSchema = z
	.object({
		id: z.string(),
		result: z.enum(['win', 'loss', 'draw']),
		opponentName: z.string(),
		finishedAt: z.string(),
		log: z.array(z.string()),
		host: z.record(z.string(), z.unknown()),
		guest: z.record(z.string(), z.unknown()),
	})
	.loose();

const parseMatch = (data: unknown): Match => {
	const parsed = matchBaseEnvelopeSchema.safeParse(data);
	if (!parsed.success) {
		throw new Error(
			!isRecord(data) || typeof data.id !== 'string' || typeof data.inviteCode !== 'string'
				? 'Некорректный ответ матча'
				: 'Некорректный draft state матча',
		);
	}
	const raw = parsed.data;
	const merged: Record<string, unknown> = {
		...raw,
		rules: {
			...DEFAULT_MATCH_RULES,
			...(isRecord(raw.rules) ? raw.rules : {}),
		},
	};
	return merged as Match;
};

/**
 * Создаёт лобби с правилами матча.
 */
export async function createMatch(rules?: MatchRules): Promise<Match> {
	return apiFetchJson(
		'/matches',
		{
			method: 'POST',
			body: JSON.stringify(rules ? { rules } : {}),
		},
		parseMatch,
		'Не удалось создать матч',
	);
}

/**
 * Создаёт бой против ИИ-бота выбранной сложности (сразу в фазе драфта).
 */
export async function createBotMatch(input: {
	readonly difficulty: BotDifficulty;
	readonly rules?: MatchRules;
}): Promise<Match> {
	return apiFetchJson(
		'/matches/bot',
		{
			method: 'POST',
			body: JSON.stringify(
				input.rules
					? { difficulty: input.difficulty, rules: input.rules }
					: { difficulty: input.difficulty },
			),
		},
		parseMatch,
		'Не удалось создать бой с ботом',
	);
}

/**
 * Присоединяется к лобби по коду.
 */
export async function joinMatch(inviteCode: string): Promise<Match> {
	return apiFetchJson(
		'/matches/join',
		{
			method: 'POST',
			body: JSON.stringify({ inviteCode }),
		},
		parseMatch,
		'Не удалось присоединиться к матчу',
	);
}

/**
 * Загружает матч по id.
 */
export async function fetchMatchById(id: string): Promise<Match> {
	return apiFetchJson(
		`/matches/${encodeURIComponent(id)}`,
		undefined,
		parseMatch,
		'Матч не найден',
	);
}

/**
 * Загружает матч в режиме зрителя (доступно гостям).
 */
export async function fetchMatchForSpectator(id: string): Promise<Match> {
	return apiFetchJson(
		`/matches/${encodeURIComponent(id)}/spectate`,
		undefined,
		parseMatch,
		'Бой недоступен для просмотра',
	);
}

/**
 * Список активных публичных боёв в реальном времени.
 */
export async function fetchLiveMatches(options?: {
	readonly onlyTournament?: boolean;
	readonly limit?: number;
}): Promise<LiveMatchItem[]> {
	const params = new URLSearchParams();
	if (options?.onlyTournament) {
		params.set('onlyTournament', 'true');
	}
	if (options?.limit) {
		params.set('limit', String(options.limit));
	}
	const qs = params.toString();
	return apiFetchJson(
		qs ? `/matches/live?${qs}` : '/matches/live',
		undefined,
		(data) => {
			if (!Array.isArray(data)) {
				throw new Error('Некорректный ответ списка боёв');
			}
			return data.map((row) => ({
				...(row as LiveMatchItem),
				rules: {
					...DEFAULT_MATCH_RULES,
					...(isRecord((row as { rules?: unknown }).rules)
						? ((row as { rules?: Partial<MatchRules> }).rules ?? {})
						: {}),
				},
			}));
		},
		'Не удалось загрузить активные бои',
	);
}

/**
 * Пик героя в draft.
 */
export async function draftPick(input: {
	readonly matchId: string;
	readonly heroCode: string;
	readonly row: number;
}): Promise<Match> {
	return apiFetchJson(
		`/matches/${encodeURIComponent(input.matchId)}/draft/pick`,
		{
			method: 'POST',
			body: JSON.stringify({ heroCode: input.heroCode, row: input.row }),
		},
		parseMatch,
		'Не удалось выбрать героя',
	);
}

/**
 * Применить пресет отряда в draft.
 */
export async function draftPreset(input: {
	readonly matchId: string;
	readonly presetId: string;
}): Promise<Match> {
	return apiFetchJson(
		`/matches/${encodeURIComponent(input.matchId)}/draft/preset`,
		{
			method: 'POST',
			body: JSON.stringify({ presetId: input.presetId }),
		},
		parseMatch,
		'Не удалось применить пресет',
	);
}

/**
 * Случайный пик в draft.
 */
export async function draftRandom(input: {
	readonly matchId: string;
	readonly row?: number;
}): Promise<Match> {
	return apiFetchJson(
		`/matches/${encodeURIComponent(input.matchId)}/draft/random`,
		{
			method: 'POST',
			body: JSON.stringify(input.row === undefined ? {} : { row: input.row }),
		},
		parseMatch,
		'Не удалось выбрать случайного героя',
	);
}

/**
 * Перенос своего пика на другой ряд.
 */
export async function moveDraftPick(input: {
	readonly matchId: string;
	readonly pickId: string;
	readonly row: number;
}): Promise<Match> {
	return apiFetchJson(
		`/matches/${encodeURIComponent(input.matchId)}/draft/picks/${encodeURIComponent(input.pickId)}`,
		{
			method: 'PATCH',
			body: JSON.stringify({ row: input.row }),
		},
		parseMatch,
		'Не удалось переместить героя',
	);
}

/**
 * Отменяет матч (хост).
 */
export async function cancelMatch(id: string): Promise<Match> {
	return apiFetchJson(
		`/matches/${encodeURIComponent(id)}/cancel`,
		{ method: 'POST' },
		parseMatch,
		'Не удалось отменить матч',
	);
}

/**
 * Сдаться в бою.
 */
export async function surrenderMatch(id: string): Promise<Match> {
	return apiFetchJson(
		`/matches/${encodeURIComponent(id)}/battle/surrender`,
		{ method: 'POST' },
		parseMatch,
		'Не удалось сдаться',
	);
}

/**
 * Предложить ничью.
 */
export async function offerDraw(id: string): Promise<Match> {
	return apiFetchJson(
		`/matches/${encodeURIComponent(id)}/battle/draw/offer`,
		{ method: 'POST' },
		parseMatch,
		'Не удалось предложить ничью',
	);
}

/**
 * Принять ничью.
 */
export async function acceptDraw(id: string): Promise<Match> {
	return apiFetchJson(
		`/matches/${encodeURIComponent(id)}/battle/draw/accept`,
		{ method: 'POST' },
		parseMatch,
		'Не удалось принять ничью',
	);
}

/**
 * Отклонить ничью.
 */
export async function declineDraw(id: string): Promise<Match> {
	return apiFetchJson(
		`/matches/${encodeURIComponent(id)}/battle/draw/decline`,
		{ method: 'POST' },
		parseMatch,
		'Не удалось отклонить ничью',
	);
}

/**
 * Действие юнита в бою.
 */
export async function battleAction(input: {
	readonly matchId: string;
	readonly unitId: string;
	readonly action:
		| 'attack'
		| 'defend'
		| 'wait'
		| 'skill'
		| 'ability'
		| 'move'
		| 'item'
		| 'perk_pick'
		| 'perk_skip'
		| 'fair_buy'
		| 'fair_sell'
		| 'fair_sell_all'
		| 'fair_stop';
	readonly targetId?: string;
	readonly slot?: 1 | 2 | 3 | 4 | 5;
	readonly choice?: string;
	readonly itemCode?: number;
	readonly perkId?: string;
}): Promise<Match> {
	return apiFetchJson(
		`/matches/${encodeURIComponent(input.matchId)}/battle/action`,
		{
			method: 'POST',
			body: JSON.stringify({
				unitId: input.unitId,
				action: input.action,
				targetId: input.targetId,
				slot: input.slot,
				choice: input.choice,
				itemCode: input.itemCode,
				perkId: input.perkId,
			}),
		},
		parseMatch,
		'Не удалось выполнить действие',
	);
}

/** Кеш списка /matches — повторный заход показывает сразу (AC-6). */
let myMatchesCache: MatchHistoryItem[] | null = null;

export function peekMyMatchesCache(): MatchHistoryItem[] | null {
	return myMatchesCache;
}

export function clearMyMatchesCache(): void {
	myMatchesCache = null;
}

/**
 * История завершённых матчей текущего игрока.
 */
export async function fetchMyMatches(): Promise<MatchHistoryItem[]> {
	const items = await apiFetchJson(
		'/players/me/matches',
		undefined,
		(data) => {
			if (!Array.isArray(data)) {
				throw new Error('Некорректный ответ истории');
			}
			return data as MatchHistoryItem[];
		},
		'Не удалось загрузить историю матчей',
	);
	myMatchesCache = items;
	return items;
}

/**
 * Детали завершённого матча.
 */
export async function fetchMyMatchDetail(matchId: string): Promise<MatchHistoryDetail> {
	return apiFetchJson(
		`/players/me/matches/${encodeURIComponent(matchId)}`,
		undefined,
		(data) => {
			const parsed = matchHistoryDetailEnvelopeSchema.safeParse(data);
			if (!parsed.success) {
				throw new Error('Некорректный ответ деталей матча');
			}
			return parsed.data as MatchHistoryDetail;
		},
		'Не удалось загрузить матч',
	);
}
