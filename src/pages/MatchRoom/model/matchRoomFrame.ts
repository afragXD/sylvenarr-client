import type { Match } from '@/entities/match';
import { buildApiWsUrl } from '@/shared/lib/ws/useReconnectingWebSocket';

export const POLL_MS = 2500;
export const PING_MS = 20_000;
export const RESULT_META_RETRY_MS = [80, 160, 320, 640] as const;

export const battleWsUrl = (matchId: string): string =>
	buildApiWsUrl(`/matches/ws/${encodeURIComponent(matchId)}`);

export const formatWaitClock = (totalSeconds: number): string => {
	const safe = Math.max(0, Math.floor(totalSeconds));
	const minutes = Math.floor(safe / 60);
	const seconds = safe % 60;
	return `${minutes}:${String(seconds).padStart(2, '0')}`;
};

export const sleep = (ms: number): Promise<void> =>
	new Promise((resolve) => {
		window.setTimeout(resolve, ms);
	});

export type BattleEndedRating = {
	readonly playerId: string;
	readonly ptsBefore: number;
	readonly ptsAfter: number;
	readonly ptsDelta: number;
};

export type BattleWsPayload = {
	readonly type?: string;
	readonly message?: string;
	readonly count?: number;
	readonly battle?: Match['battle'];
	readonly resultMeta?: {
		readonly durationSeconds: number | null;
		readonly ratings: BattleEndedRating[];
	};
};

export const mergeBattleFrame = (
	prev: Match,
	payload: BattleWsPayload,
	viewerId: string | null,
): Match => {
	const battle = payload.battle;
	if (!battle) {
		return prev;
	}
	const nextStatus =
		payload.type === 'battle:ended' || battle.outcome !== 'ongoing'
			? 'finished'
			: prev.status === 'fighting' || prev.status === 'drafting'
				? 'fighting'
				: prev.status;
	const justFinished = nextStatus === 'finished' && prev.status !== 'finished';
	const meta = payload.resultMeta;
	const ownRating =
		meta && viewerId ? (meta.ratings?.find((row) => row.playerId === viewerId) ?? null) : undefined;
	const fromMeta =
		justFinished && meta
			? {
					durationSeconds: meta.durationSeconds,
					myRating: ownRating
						? {
								ptsBefore: ownRating.ptsBefore,
								ptsAfter: ownRating.ptsAfter,
								ptsDelta: ownRating.ptsDelta,
							}
						: null,
					finishedAt: new Date().toISOString(),
				}
			: justFinished
				? { myRating: undefined, durationSeconds: null, finishedAt: null }
				: {};
	return {
		...prev,
		status: nextStatus,
		winnerPlayerId: battle.winnerPlayerId ?? prev.winnerPlayerId,
		...fromMeta,
		battle: {
			...battle,
			skillLabel: battle.skillLabel ?? null,
			legalSkillTargetIds: battle.legalSkillTargetIds ?? [],
			abilities: battle.abilities ?? [],
			pendingPrompt: battle.pendingPrompt ?? null,
			economyEnabled: battle.economyEnabled ?? false,
			phase: battle.phase ?? 'combat',
			perkOffers: battle.perkOffers ?? null,
			fair: battle.fair ?? null,
			teams: battle.teams,
			units: (battle.units ?? []).map((unit) => ({
				...unit,
				effects: unit.effects ?? [],
				isSummon: unit.isSummon ?? false,
				summonerId: unit.summonerId ?? null,
				summonerName: unit.summonerName ?? null,
				gender: unit.gender,
				horseIsDead: unit.horseIsDead ?? false,
				mana: unit.mana ?? 0,
				perks: unit.perks ?? [],
				merchant: unit.merchant,
				weaponReach: unit.weaponReach,
			})),
		},
	};
};

export const statusLabel = (status: Match['status']): string => {
	switch (status) {
		case 'waiting':
			return 'ожидание соперника';
		case 'ready':
			return 'готово (устаревший)';
		case 'drafting':
			return 'набор отряда';
		case 'drafted':
			return 'составы готовы';
		case 'fighting':
			return 'бой';
		case 'finished':
			return 'бой завершён';
		case 'cancelled':
			return 'отменён';
		default:
			return status;
	}
};
