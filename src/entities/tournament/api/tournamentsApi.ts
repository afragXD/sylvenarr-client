import { z } from 'zod';

import { DEFAULT_MATCH_RULES, type MatchRules } from '@/entities/match';
import { apiFetch, apiFetchJson } from '@/shared/api/http';

import type {
	CreateTournamentPayload,
	MyTournamentInvite,
	PlayerSearchItem,
	TournamentDetail,
	TournamentStatus,
	TournamentSummary,
	TournamentVisibility,
	UpdateTournamentPayload,
} from '../model/types';

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null;

const tournamentEnvelopeSchema = z
	.object({
		id: z.string(),
		slug: z.string(),
		title: z.string(),
	})
	.loose();

const normalizeRules = (raw: unknown): MatchRules => ({
	...DEFAULT_MATCH_RULES,
	...(isRecord(raw) ? (raw as Partial<MatchRules>) : {}),
});

const parseSummary = (data: unknown): TournamentSummary => {
	const parsed = tournamentEnvelopeSchema.safeParse(data);
	if (!parsed.success) {
		throw new Error('Некорректный ответ турнира');
	}
	const merged: Record<string, unknown> = {
		...parsed.data,
		rules: normalizeRules(parsed.data.rules),
	};
	return merged as TournamentSummary;
};

const parseDetail = (data: unknown): TournamentDetail => {
	const parsed = tournamentEnvelopeSchema.safeParse(data);
	if (!parsed.success) {
		throw new Error('Некорректный ответ турнира');
	}
	const merged: Record<string, unknown> = {
		...parsed.data,
		rules: normalizeRules(parsed.data.rules),
	};
	return merged as TournamentDetail;
};

export async function fetchTournaments(options?: {
	readonly status?: TournamentStatus;
	readonly visibility?: TournamentVisibility;
	readonly includeDrafts?: boolean;
}): Promise<TournamentSummary[]> {
	const params = new URLSearchParams();
	if (options?.status) {
		params.set('status', options.status);
	}
	if (options?.visibility) {
		params.set('visibility', options.visibility);
	}
	if (options?.includeDrafts) {
		params.set('includeDrafts', 'true');
	}
	const qs = params.toString();
	return apiFetchJson(
		qs ? `/tournaments?${qs}` : '/tournaments',
		undefined,
		(data) => {
			if (!Array.isArray(data)) {
				throw new Error('Некорректный список турниров');
			}
			return data.map(parseSummary);
		},
		'Не удалось загрузить список турниров',
	);
}

export async function fetchTournamentDetail(slugOrId: string): Promise<TournamentDetail> {
	return apiFetchJson(
		`/tournaments/${encodeURIComponent(slugOrId)}`,
		undefined,
		parseDetail,
		'Турнир не найден',
	);
}

export async function fetchMyTournamentInvites(): Promise<MyTournamentInvite[]> {
	return apiFetchJson(
		'/tournaments/my/invites',
		undefined,
		(data) => {
			if (!Array.isArray(data)) {
				throw new Error('Некорректный список приглашений');
			}
			return data as MyTournamentInvite[];
		},
		'Не удалось загрузить приглашения',
	);
}

export async function registerForTournament(tournamentId: string): Promise<TournamentDetail> {
	return apiFetchJson(
		`/tournaments/${encodeURIComponent(tournamentId)}/register`,
		{ method: 'POST' },
		parseDetail,
		'Не удалось записаться на турнир',
	);
}

export async function withdrawFromTournament(tournamentId: string): Promise<TournamentDetail> {
	return apiFetchJson(
		`/tournaments/${encodeURIComponent(tournamentId)}/register`,
		{ method: 'DELETE' },
		parseDetail,
		'Не удалось отменить участие',
	);
}

export async function joinTournamentByCode(inviteCode: string): Promise<TournamentDetail> {
	return apiFetchJson(
		'/tournaments/join-by-code',
		{
			method: 'POST',
			body: JSON.stringify({ inviteCode }),
		},
		parseDetail,
		'Не удалось вступить по коду',
	);
}

export async function respondToTournamentInvite(input: {
	readonly inviteId: string;
	readonly action: 'accept' | 'decline';
}): Promise<TournamentDetail> {
	return apiFetchJson(
		`/tournaments/invites/${encodeURIComponent(input.inviteId)}/respond`,
		{
			method: 'POST',
			body: JSON.stringify({ action: input.action }),
		},
		parseDetail,
		'Не удалось обработать приглашение',
	);
}

export async function toggleTournamentMatchReady(input: {
	readonly tournamentId: string;
	readonly tournamentMatchId: string;
	readonly ready?: boolean;
}): Promise<{ tournament: TournamentDetail; launchedMatchId: string | null }> {
	return apiFetchJson(
		`/tournaments/${encodeURIComponent(input.tournamentId)}/matches/${encodeURIComponent(input.tournamentMatchId)}/ready`,
		{
			method: 'POST',
			body: JSON.stringify(input.ready === undefined ? {} : { ready: input.ready }),
		},
		(data) => {
			if (!isRecord(data) || !isRecord(data.tournament)) {
				throw new Error('Некорректный ответ готовности');
			}
			return {
				tournament: parseDetail(data.tournament),
				launchedMatchId: typeof data.launchedMatchId === 'string' ? data.launchedMatchId : null,
			};
		},
		'Не удалось обновить готовность',
	);
}

export async function createTournament(
	payload: CreateTournamentPayload,
): Promise<TournamentDetail> {
	return apiFetchJson(
		'/tournaments',
		{
			method: 'POST',
			body: JSON.stringify(payload),
		},
		parseDetail,
		'Не удалось создать турнир',
	);
}

export async function updateTournament(
	tournamentId: string,
	payload: UpdateTournamentPayload,
): Promise<TournamentDetail> {
	return apiFetchJson(
		`/tournaments/${encodeURIComponent(tournamentId)}`,
		{
			method: 'PATCH',
			body: JSON.stringify(payload),
		},
		parseDetail,
		'Не удалось сохранить турнир',
	);
}

export async function uploadTournamentCover(
	tournamentId: string,
	file: File,
): Promise<TournamentDetail> {
	const form = new FormData();
	form.append('file', file);
	const response = await apiFetch(`/tournaments/${encodeURIComponent(tournamentId)}/cover`, {
		method: 'POST',
		body: form,
	});
	const data: unknown = await response.json().catch(() => null);
	if (!response.ok) {
		const message =
			isRecord(data) && typeof data.message === 'string'
				? data.message
				: 'Не удалось загрузить обложку';
		throw new Error(message);
	}
	return parseDetail(data);
}

export async function changeTournamentStatus(
	tournamentId: string,
	status: 'draft' | 'registration' | 'cancelled',
): Promise<TournamentDetail> {
	return apiFetchJson(
		`/tournaments/${encodeURIComponent(tournamentId)}/status`,
		{
			method: 'POST',
			body: JSON.stringify({ status }),
		},
		parseDetail,
		'Не удалось изменить статус турнира',
	);
}

export async function deleteTournament(tournamentId: string): Promise<void> {
	await apiFetchJson(
		`/tournaments/${encodeURIComponent(tournamentId)}`,
		{ method: 'DELETE' },
		() => true,
		'Не удалось удалить турнир',
	);
}

export async function regenerateTournamentInviteCode(
	tournamentId: string,
): Promise<TournamentDetail> {
	return apiFetchJson(
		`/tournaments/${encodeURIComponent(tournamentId)}/invite-code/regenerate`,
		{ method: 'POST' },
		parseDetail,
		'Не удалось обновить инвайт-код',
	);
}

export async function searchPlayersForInvite(
	query: string,
	limit = 15,
): Promise<PlayerSearchItem[]> {
	const params = new URLSearchParams();
	if (query.trim()) {
		params.set('q', query.trim());
	}
	params.set('limit', String(limit));
	return apiFetchJson(
		`/players/search?${params.toString()}`,
		undefined,
		(data) => {
			if (!Array.isArray(data)) {
				throw new Error('Некорректный ответ поиска игроков');
			}
			return data as PlayerSearchItem[];
		},
		'Не удалось выполнить поиск игроков',
	);
}

export async function sendTournamentInvites(input: {
	readonly tournamentId: string;
	readonly playerIds: string[];
	readonly message?: string | null;
}): Promise<TournamentDetail> {
	return apiFetchJson(
		`/tournaments/${encodeURIComponent(input.tournamentId)}/invites`,
		{
			method: 'POST',
			body: JSON.stringify({
				playerIds: input.playerIds,
				message: input.message ?? null,
			}),
		},
		parseDetail,
		'Не удалось отправить приглашения',
	);
}

export async function revokeTournamentInvite(
	tournamentId: string,
	inviteId: string,
): Promise<TournamentDetail> {
	return apiFetchJson(
		`/tournaments/${encodeURIComponent(tournamentId)}/invites/${encodeURIComponent(inviteId)}`,
		{ method: 'DELETE' },
		parseDetail,
		'Не удалось отозвать приглашение',
	);
}

export async function addTournamentParticipant(
	tournamentId: string,
	playerId: string,
): Promise<TournamentDetail> {
	return apiFetchJson(
		`/tournaments/${encodeURIComponent(tournamentId)}/participants`,
		{
			method: 'POST',
			body: JSON.stringify({ playerId }),
		},
		parseDetail,
		'Не удалось добавить участника',
	);
}

export async function removeTournamentParticipant(
	tournamentId: string,
	playerId: string,
): Promise<TournamentDetail> {
	return apiFetchJson(
		`/tournaments/${encodeURIComponent(tournamentId)}/participants/${encodeURIComponent(playerId)}`,
		{ method: 'DELETE' },
		parseDetail,
		'Не удалось удалить участника',
	);
}

export async function updateTournamentSeeds(
	tournamentId: string,
	seeds: Array<{ playerId: string; seed: number }>,
): Promise<TournamentDetail> {
	return apiFetchJson(
		`/tournaments/${encodeURIComponent(tournamentId)}/seeds`,
		{
			method: 'PATCH',
			body: JSON.stringify({ seeds }),
		},
		parseDetail,
		'Не удалось обновить посевы',
	);
}

export async function startTournamentBracket(tournamentId: string): Promise<TournamentDetail> {
	return apiFetchJson(
		`/tournaments/${encodeURIComponent(tournamentId)}/start`,
		{ method: 'POST' },
		parseDetail,
		'Не удалось сформировать сетку и начать турнир',
	);
}

export async function updateTournamentRound(input: {
	readonly tournamentId: string;
	readonly roundId: string;
	readonly scheduledAt?: string | null;
	readonly bestOf?: 1 | 3 | 5;
}): Promise<TournamentDetail> {
	return apiFetchJson(
		`/tournaments/${encodeURIComponent(input.tournamentId)}/rounds/${encodeURIComponent(input.roundId)}`,
		{
			method: 'PATCH',
			body: JSON.stringify({
				...(input.scheduledAt !== undefined ? { scheduledAt: input.scheduledAt } : {}),
				...(input.bestOf !== undefined ? { bestOf: input.bestOf } : {}),
			}),
		},
		parseDetail,
		'Не удалось обновить раунд',
	);
}

export async function updateTournamentMatchByAdmin(input: {
	readonly tournamentId: string;
	readonly tournamentMatchId: string;
	readonly scheduledAt?: string | null;
	readonly forceStart?: boolean;
	readonly resetActiveGame?: boolean;
	readonly walkoverWinnerId?: string;
	readonly walkoverNote?: string | null;
}): Promise<TournamentDetail> {
	return apiFetchJson(
		`/tournaments/${encodeURIComponent(input.tournamentId)}/matches/${encodeURIComponent(input.tournamentMatchId)}`,
		{
			method: 'PATCH',
			body: JSON.stringify({
				...(input.scheduledAt !== undefined ? { scheduledAt: input.scheduledAt } : {}),
				...(input.forceStart ? { forceStart: true } : {}),
				...(input.resetActiveGame ? { resetActiveGame: true } : {}),
				...(input.walkoverWinnerId ? { walkoverWinnerId: input.walkoverWinnerId } : {}),
				...(input.walkoverNote !== undefined ? { walkoverNote: input.walkoverNote } : {}),
			}),
		},
		parseDetail,
		'Не удалось обновить пару сетки',
	);
}
