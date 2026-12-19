import { Badge, Button, Group, Stack, Text } from '@mantine/core';
import { Link } from '@tanstack/react-router';
import { CalendarClock, Check, Eye, Gavel, Play, Swords } from 'lucide-react';

import {
	formatTournamentDateShort,
	TOURNAMENT_MATCH_STATUS_LABELS,
	type TournamentBracketMatch,
	type TournamentDetail,
	type TournamentRound,
} from '@/entities/tournament';
import { PlayerIdentity } from '@/shared/ui/PlayerAvatar';

import styles from './TournamentBracket.module.css';

type TournamentBracketProps = {
	tournament: TournamentDetail;
	currentPlayerId?: string | null;
	busyMatchId?: string | null;
	isStaff?: boolean;
	onToggleReady?: (match: TournamentBracketMatch, ready: boolean) => void;
	onOpenRefereeModal?: (match: TournamentBracketMatch) => void;
};

/**
 * Интерактивная турнирная сетка Single Elimination с готовностью, LIVE-просмотром и судейством.
 */
export const TournamentBracket = ({
	tournament,
	currentPlayerId = null,
	busyMatchId = null,
	isStaff = false,
	onToggleReady,
	onOpenRefereeModal,
}: TournamentBracketProps) => {
	if (tournament.rounds.length === 0 || tournament.matches.length === 0) {
		return (
			<Text size="sm" c="var(--app-text-muted)">
				Турнирная сетка будет сформирована после завершения набора и старта турнира.
			</Text>
		);
	}

	const seedByPlayerId = new Map(
		tournament.participants.map((item) => [item.player.id, item.seed]),
	);

	const mainRounds = tournament.rounds.filter((round) => !round.isThirdPlace);
	const thirdPlaceRound = tournament.rounds.find((round) => round.isThirdPlace) ?? null;

	const matchesByRound = new Map<string, TournamentBracketMatch[]>();
	for (const match of tournament.matches) {
		const list = matchesByRound.get(match.roundId) ?? [];
		list.push(match);
		matchesByRound.set(match.roundId, list);
	}

	const renderMatchCard = (match: TournamentBracketMatch) => {
		const isP1 = Boolean(currentPlayerId && match.player1?.id === currentPlayerId);
		const isP2 = Boolean(currentPlayerId && match.player2?.id === currentPlayerId);
		const isMine = isP1 || isP2;
		const myReady = isP1 ? match.player1Ready : isP2 ? match.player2Ready : false;
		const isLive = match.status === 'in_progress' && Boolean(match.activeMatchId);
		const canReady =
			isMine &&
			tournament.status === 'running' &&
			(match.status === 'ready_check' || match.status === 'scheduled') &&
			Boolean(match.player1 && match.player2);

		const p1Seed = match.player1 ? seedByPlayerId.get(match.player1.id) : null;
		const p2Seed = match.player2 ? seedByPlayerId.get(match.player2.id) : null;

		const cardClass = [
			styles.matchCard,
			isMine ? styles.matchCardMine : null,
			isLive ? styles.matchCardLive : null,
		]
			.filter(Boolean)
			.join(' ');

		return (
			<div key={match.id} className={cardClass}>
				<div className={styles.matchTop}>
					<span>
						Bo{match.bestOf} · {TOURNAMENT_MATCH_STATUS_LABELS[match.status]}
					</span>
					{isLive ? (
						<Badge size="xs" radius="xs" color="crimson" variant="filled">
							LIVE{match.spectatorCount > 0 ? ` · ${match.spectatorCount}` : ''}
						</Badge>
					) : match.effectiveScheduledAt ? (
						<Group gap={4} wrap="nowrap">
							<CalendarClock size={12} aria-hidden />
							<span>{formatTournamentDateShort(match.effectiveScheduledAt)}</span>
						</Group>
					) : null}
				</div>

				<div
					className={[
						styles.slotRow,
						match.winnerId && match.player1?.id === match.winnerId ? styles.slotWinner : null,
					]
						.filter(Boolean)
						.join(' ')}
				>
					<div className={styles.slotNameWrap}>
						<span className={styles.seed}>{p1Seed ? `#${p1Seed}` : ''}</span>
						{match.player1 ? (
							<PlayerIdentity
								name={match.player1.displayName}
								avatarUrl={match.player1.avatarUrl}
								size={22}
							/>
						) : (
							<Text size="xs" c="var(--app-text-muted)">
								{match.status === 'bye' ? '—' : 'Ожидание'}
							</Text>
						)}
						{match.status === 'ready_check' && match.player1Ready ? (
							<span className={styles.readyDot} title="Игрок готов" />
						) : null}
					</div>
					<span
						className={[
							styles.score,
							match.winnerId && match.player1?.id === match.winnerId ? styles.scoreWinner : null,
						]
							.filter(Boolean)
							.join(' ')}
					>
						{match.status === 'bye' ? 'BYE' : match.player1Score}
					</span>
				</div>

				<div
					className={[
						styles.slotRow,
						match.winnerId && match.player2?.id === match.winnerId ? styles.slotWinner : null,
					]
						.filter(Boolean)
						.join(' ')}
				>
					<div className={styles.slotNameWrap}>
						<span className={styles.seed}>{p2Seed ? `#${p2Seed}` : ''}</span>
						{match.player2 ? (
							<PlayerIdentity
								name={match.player2.displayName}
								avatarUrl={match.player2.avatarUrl}
								size={22}
							/>
						) : (
							<Text size="xs" c="var(--app-text-muted)">
								{match.status === 'bye' ? 'Автопроход' : 'Ожидание'}
							</Text>
						)}
						{match.status === 'ready_check' && match.player2Ready ? (
							<span className={styles.readyDot} title="Игрок готов" />
						) : null}
					</div>
					<span
						className={[
							styles.score,
							match.winnerId && match.player2?.id === match.winnerId ? styles.scoreWinner : null,
						]
							.filter(Boolean)
							.join(' ')}
					>
						{match.status === 'bye' ? '—' : match.player2Score}
					</span>
				</div>

				{canReady || isLive || match.walkoverNote || (isStaff && onOpenRefereeModal) ? (
					<div className={styles.matchFooter}>
						{match.walkoverNote ? (
							<Text size="xs" c="var(--app-text-muted)">
								Решение судьи: {match.walkoverNote}
							</Text>
						) : null}

						{canReady && onToggleReady ? (
							<Button
								size="compact-xs"
								color={myReady ? 'moss' : 'brand'}
								variant={myReady ? 'light' : 'filled'}
								leftSection={myReady ? <Check size={13} /> : <Play size={13} />}
								loading={busyMatchId === match.id}
								onClick={() => onToggleReady(match, !myReady)}
								fullWidth
							>
								{myReady ? 'Готовность подтверждена (отменить)' : 'Готов к бою'}
							</Button>
						) : null}

						{isLive && match.activeMatchId ? (
							isMine ? (
								<Button
									component={Link}
									to={`/lobby/${match.activeMatchId}`}
									size="compact-xs"
									color="crimson"
									leftSection={<Swords size={13} aria-hidden />}
									fullWidth
								>
									Перейти на арену
								</Button>
							) : tournament.rules.spectatorsAllowed !== false ? (
								<Button
									component={Link}
									to={`/watch/${match.activeMatchId}`}
									size="compact-xs"
									variant="light"
									color="crimson"
									leftSection={<Eye size={13} aria-hidden />}
									fullWidth
								>
									Смотреть бой
								</Button>
							) : null
						) : null}

						{isStaff && onOpenRefereeModal && match.status !== 'bye' ? (
							<Button
								size="compact-xs"
								variant="subtle"
								color="brand"
								leftSection={<Gavel size={13} aria-hidden />}
								onClick={() => onOpenRefereeModal(match)}
								fullWidth
							>
								Расписание / Судейство
							</Button>
						) : null}
					</div>
				) : null}
			</div>
		);
	};

	const renderRoundColumn = (round: TournamentRound) => {
		const roundMatches = (matchesByRound.get(round.id) ?? []).sort(
			(a, b) => a.slotIndex - b.slotIndex,
		);
		return (
			<div key={round.id} className={styles.roundCol}>
				<div className={styles.roundHeader}>
					<span className={styles.roundTitle}>{round.name}</span>
					<span className={styles.roundMeta}>
						Bo{round.bestOf}
						{round.scheduledAt ? ` · ${formatTournamentDateShort(round.scheduledAt)}` : ''}
					</span>
				</div>
				<div className={styles.matchesCol}>{roundMatches.map(renderMatchCard)}</div>
			</div>
		);
	};

	return (
		<Stack gap="md">
			<div className={styles.scrollWrap}>
				<div className={styles.bracket}>{mainRounds.map(renderRoundColumn)}</div>
			</div>

			{thirdPlaceRound ? (
				<div className={styles.thirdPlaceWrap}>{renderRoundColumn(thirdPlaceRound)}</div>
			) : null}
		</Stack>
	);
};
