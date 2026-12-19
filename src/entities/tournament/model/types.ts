import type { MatchPlayerBrief, MatchRules } from '@/entities/match';

export type TournamentVisibility = 'open' | 'closed';
export type TournamentFormat = 'single_elimination';
export type TournamentStatus = 'draft' | 'registration' | 'running' | 'finished' | 'cancelled';
export type TournamentSeedingMode = 'pts_desc' | 'random' | 'manual';
export type TournamentParticipantStatus =
	| 'registered'
	| 'eliminated'
	| 'withdrawn'
	| 'disqualified';
export type TournamentInviteStatus = 'pending' | 'accepted' | 'declined' | 'revoked';
export type TournamentMatchStatus =
	| 'pending'
	| 'scheduled'
	| 'ready_check'
	| 'in_progress'
	| 'finished'
	| 'bye'
	| 'cancelled';
export type TournamentGameOutcome =
	| 'player1_win'
	| 'player2_win'
	| 'draw'
	| 'walkover_p1'
	| 'walkover_p2';

export type TournamentPlayerBrief = {
	id: string;
	displayName: string;
	avatarUrl: string | null;
	pts: number;
};

export type TournamentParticipant = {
	id: string;
	player: TournamentPlayerBrief;
	seed: number | null;
	status: TournamentParticipantStatus;
	finalPlacement: number | null;
	registeredAt: string;
};

export type TournamentInvite = {
	id: string;
	player: TournamentPlayerBrief;
	invitedBy: MatchPlayerBrief;
	status: TournamentInviteStatus;
	message: string | null;
	respondedAt: string | null;
	createdAt: string;
};

export type MyTournamentInvite = {
	id: string;
	status: TournamentInviteStatus;
	message: string | null;
	createdAt: string;
	invitedBy: MatchPlayerBrief;
	tournament: {
		id: string;
		slug: string;
		title: string;
		status: TournamentStatus;
		visibility: TournamentVisibility;
		startsAt: string;
		maxParticipants: number;
		participantsCount: number;
	};
};

export type TournamentMatchGame = {
	id: string;
	gameNumber: number;
	matchId: string | null;
	winnerPlayerId: string | null;
	outcome: TournamentGameOutcome | null;
	createdAt: string;
	finishedAt: string | null;
};

export type TournamentRound = {
	id: string;
	roundNumber: number;
	name: string;
	isThirdPlace: boolean;
	bestOf: number;
	scheduledAt: string | null;
};

export type TournamentBracketMatch = {
	id: string;
	roundId: string;
	roundNumber: number;
	slotIndex: number;
	isThirdPlace: boolean;
	status: TournamentMatchStatus;
	bestOf: number;
	player1: TournamentPlayerBrief | null;
	player2: TournamentPlayerBrief | null;
	player1Score: number;
	player2Score: number;
	winnerId: string | null;
	player1Ready: boolean;
	player2Ready: boolean;
	scheduledAt: string | null;
	effectiveScheduledAt: string | null;
	nextMatchId: string | null;
	nextMatchSlot: number | null;
	loserNextMatchId: string | null;
	loserNextMatchSlot: number | null;
	walkoverNote: string | null;
	activeMatchId: string | null;
	spectatorCount: number;
	games: TournamentMatchGame[];
};

export type TournamentSummary = {
	id: string;
	slug: string;
	title: string;
	description: string;
	coverUrl: string | null;
	visibility: TournamentVisibility;
	format: TournamentFormat;
	status: TournamentStatus;
	seedingMode: TournamentSeedingMode;
	maxParticipants: number;
	participantsCount: number;
	bestOf: number;
	finalBestOf: number;
	hasThirdPlaceMatch: boolean;
	minPts: number | null;
	maxPts: number | null;
	registrationStartsAt: string | null;
	registrationEndsAt: string | null;
	startsAt: string;
	endsAt: string | null;
	checkInWindowMinutes: number;
	rules: MatchRules;
	createdBy: MatchPlayerBrief;
	winner: TournamentPlayerBrief | null;
	isRegistered: boolean;
	myInviteStatus: TournamentInviteStatus | null;
	createdAt: string;
};

export type TournamentDetail = TournamentSummary & {
	inviteCode: string | null;
	myInviteId: string | null;
	participants: TournamentParticipant[];
	invites: TournamentInvite[];
	rounds: TournamentRound[];
	matches: TournamentBracketMatch[];
};

export type PlayerSearchItem = {
	id: string;
	displayName: string;
	avatarUrl: string | null;
	pts: number;
};

export type CreateTournamentPayload = {
	title: string;
	description?: string;
	visibility?: TournamentVisibility;
	format?: TournamentFormat;
	status?: 'draft' | 'registration';
	seedingMode?: TournamentSeedingMode;
	maxParticipants?: number;
	bestOf?: 1 | 3 | 5;
	finalBestOf?: 1 | 3 | 5;
	hasThirdPlaceMatch?: boolean;
	minPts?: number | null;
	maxPts?: number | null;
	registrationStartsAt?: string | null;
	registrationEndsAt?: string | null;
	startsAt: string;
	endsAt?: string | null;
	checkInWindowMinutes?: number;
	rules?: Partial<MatchRules>;
};

export type UpdateTournamentPayload = Partial<CreateTournamentPayload>;

export const TOURNAMENT_STATUS_LABELS: Record<TournamentStatus, string> = {
	draft: 'Черновик',
	registration: 'Идёт набор',
	running: 'Идут бои',
	finished: 'Завершён',
	cancelled: 'Отменён',
};

export const TOURNAMENT_VISIBILITY_LABELS: Record<TournamentVisibility, string> = {
	open: 'Открытый',
	closed: 'Закрытый',
};

export const TOURNAMENT_SEEDING_LABELS: Record<TournamentSeedingMode, string> = {
	pts_desc: 'По рейтингу (ПТС)',
	random: 'Случайный',
	manual: 'Ручной посев',
};

export const TOURNAMENT_INVITE_STATUS_LABELS: Record<TournamentInviteStatus, string> = {
	pending: 'Ожидает ответа',
	accepted: 'Принято',
	declined: 'Отклонено',
	revoked: 'Отозвано',
};

export const TOURNAMENT_MATCH_STATUS_LABELS: Record<TournamentMatchStatus, string> = {
	pending: 'Ожидает участников',
	scheduled: 'Запланирован',
	ready_check: 'Готовность к бою',
	in_progress: 'Идёт бой',
	finished: 'Завершён',
	bye: 'Автопроход',
	cancelled: 'Отменён',
};

export function formatTournamentDateTime(iso: string | null | undefined): string {
	if (!iso) {
		return 'Не указано';
	}
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) {
		return 'Не указано';
	}
	return new Intl.DateTimeFormat('ru-RU', {
		day: '2-digit',
		month: 'short',
		year: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
	}).format(date);
}

export function formatTournamentDateShort(iso: string | null | undefined): string {
	if (!iso) {
		return '—';
	}
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) {
		return '—';
	}
	return new Intl.DateTimeFormat('ru-RU', {
		day: '2-digit',
		month: 'short',
		hour: '2-digit',
		minute: '2-digit',
	}).format(date);
}

/** ISO UTC → значение для `<input type="datetime-local">`. */
export function isoToDatetimeLocal(iso: string | null | undefined): string {
	if (!iso) {
		return '';
	}
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) {
		return '';
	}
	const pad = (n: number) => String(n).padStart(2, '0');
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Значение `<input type="datetime-local">` → ISO UTC или null. */
export function datetimeLocalToIso(value: string): string | null {
	const trimmed = value.trim();
	if (!trimmed) {
		return null;
	}
	const date = new Date(trimmed);
	if (Number.isNaN(date.getTime())) {
		return null;
	}
	return date.toISOString();
}
