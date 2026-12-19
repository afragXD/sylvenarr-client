import { Anchor, Badge, Box, Button, Group, SimpleGrid, Stack, Text } from '@mantine/core';
import { Link, useNavigate, useParams } from '@tanstack/react-router';
import { useUnit } from 'effector-react';
import { Check, Eye, Link2, Swords, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';

import {
	fetchMatchForSpectator,
	formatRulesPlain,
	type Match,
	type MatchDraftPick,
} from '@/entities/match';
import { $player } from '@/entities/player';
import { BattlePanel } from '@/features/battle';
import { DraftUnitChipView } from '@/features/draft';
import { ApiError } from '@/shared/api/http';
import { API_BASE_URL, absoluteUrl } from '@/shared/constants';
import { getSceneUrl } from '@/shared/lib/staticUrl';
import { FiligreePlaque } from '@/shared/ui/Filigree';
import { PageFrame } from '@/shared/ui/PageFrame';
import { PlayerIdentity } from '@/shared/ui/PlayerAvatar';

const PING_MS = 20_000;

const watchWsUrl = (matchId: string): string => {
	const wsBase = API_BASE_URL.replace(/^http/i, 'ws');
	return `${wsBase}/matches/ws/${encodeURIComponent(matchId)}`;
};

type WatchWsPayload = {
	type?: string;
	message?: string;
	count?: number;
	battle?: Match['battle'];
	resultMeta?: {
		durationSeconds: number | null;
	};
};

const ReadOnlyDraftSide = ({
	title,
	avatarUrl,
	picks,
	cap,
	size,
	isTurn,
}: {
	title: string;
	avatarUrl: string | null;
	picks: MatchDraftPick[];
	cap: number;
	size: number;
	isTurn: boolean;
}) => {
	const front = picks.filter((pick) => pick.row === 0);
	const back = picks.filter((pick) => pick.row === 1);
	return (
		<FiligreePlaque padded>
			<Stack gap="sm">
				<Group justify="space-between" wrap="wrap">
					<PlayerIdentity name={title} avatarUrl={avatarUrl} size={28} />
					<Group gap="xs">
						{isTurn ? (
							<Badge size="xs" color="brand" variant="filled" radius="xs">
								Выбирает героя
							</Badge>
						) : null}
						<Badge size="xs" color="gray" variant="light" radius="xs">
							{size}/{cap}
						</Badge>
					</Group>
				</Group>
				<SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
					<Stack gap={6}>
						<Text size="xs" c="var(--app-text-muted)">
							Передний ряд
						</Text>
						{front.length === 0 ? (
							<Text size="xs" c="var(--app-text-muted)">
								—
							</Text>
						) : (
							front.map((pick) => (
								<DraftUnitChipView
									key={pick.id}
									displayName={pick.displayName}
									heroClassCode={pick.heroClassCode || null}
									size={pick.size}
								/>
							))
						)}
					</Stack>
					<Stack gap={6}>
						<Text size="xs" c="var(--app-text-muted)">
							Задний ряд
						</Text>
						{back.length === 0 ? (
							<Text size="xs" c="var(--app-text-muted)">
								—
							</Text>
						) : (
							back.map((pick) => (
								<DraftUnitChipView
									key={pick.id}
									displayName={pick.displayName}
									heroClassCode={pick.heroClassCode || null}
									size={pick.size}
								/>
							))
						)}
					</Stack>
				</SimpleGrid>
			</Stack>
		</FiligreePlaque>
	);
};

/**
 * Страница просмотра любого открытого боя в реальном времени (/watch/:matchId).
 * Доступна и авторизованным игрокам, и гостям (read-only WS).
 */
export const WatchMatchPage = () => {
	const { matchId } = useParams({ from: '/watch/$matchId' });
	const navigate = useNavigate();
	const currentPlayer = useUnit($player);
	const [match, setMatch] = useState<Match | null>(null);
	const [spectatorCount, setSpectatorCount] = useState(0);
	const [error, setError] = useState<string | null>(null);
	const [copied, setCopied] = useState(false);

	useEffect(() => {
		let alive = true;
		setError(null);
		void fetchMatchForSpectator(matchId)
			.then((loaded) => {
				if (!alive) {
					return;
				}
				setMatch(loaded);
				setSpectatorCount(loaded.spectatorCount ?? 0);
			})
			.catch((err) => {
				if (!alive) {
					return;
				}
				setError(err instanceof ApiError ? err.message : 'Бой недоступен для просмотра');
			});
		return () => {
			alive = false;
		};
	}, [matchId]);

	const activeMatchId = match?.id;
	const activeStatus = match?.status;

	useEffect(() => {
		if (!activeMatchId || activeStatus === 'cancelled') {
			return;
		}
		let closed = false;
		let socket: WebSocket | null = null;
		let pingTimer = 0;
		let reconnectTimer = 0;
		let attempt = 0;

		const connect = () => {
			socket = new WebSocket(watchWsUrl(activeMatchId));
			socket.addEventListener('open', () => {
				if (closed) {
					return;
				}
				attempt = 0;
				window.clearInterval(pingTimer);
				pingTimer = window.setInterval(() => {
					if (socket?.readyState === WebSocket.OPEN) {
						socket.send(JSON.stringify({ type: 'ping' }));
					}
				}, PING_MS);
			});

			socket.addEventListener('message', (event) => {
				if (closed) {
					return;
				}
				try {
					const payload = JSON.parse(String(event.data)) as WatchWsPayload;
					if (payload.type === 'battle:spectators' && typeof payload.count === 'number') {
						setSpectatorCount(payload.count);
						return;
					}
					if (payload.type === 'match:draft-updated') {
						void fetchMatchForSpectator(activeMatchId)
							.then((next) => {
								if (!closed) {
									setMatch(next);
								}
							})
							.catch(() => {
								/* ignore */
							});
						return;
					}
					if (
						(payload.type === 'battle:state' || payload.type === 'battle:ended') &&
						payload.battle
					) {
						const ended = payload.type === 'battle:ended' || payload.battle.outcome !== 'ongoing';
						setMatch((prev) =>
							prev
								? {
										...prev,
										status: ended ? 'finished' : 'fighting',
										winnerPlayerId: payload.battle?.winnerPlayerId ?? prev.winnerPlayerId,
										durationSeconds: payload.resultMeta?.durationSeconds ?? prev.durationSeconds,
										battle: payload.battle ?? prev.battle,
									}
								: prev,
						);
					}
				} catch {
					/* ignore malformed frames */
				}
			});

			socket.addEventListener('close', () => {
				window.clearInterval(pingTimer);
				if (closed) {
					return;
				}
				const delay = Math.min(8000, 1200 * 2 ** attempt);
				attempt += 1;
				reconnectTimer = window.setTimeout(connect, delay);
			});
		};

		connect();
		return () => {
			closed = true;
			window.clearInterval(pingTimer);
			window.clearTimeout(reconnectTimer);
			socket?.close();
		};
	}, [activeMatchId, activeStatus]);

	const handleCopyLink = async () => {
		try {
			await navigator.clipboard.writeText(absoluteUrl(`/watch/${matchId}`));
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1800);
		} catch {
			/* ignore */
		}
	};

	if (error) {
		return (
			<PageFrame
				width="wide"
				eyebrow="Наблюдение"
				title="Трансляция боя"
				scene={getSceneUrl('larian-colosseum.webp')}
			>
				<Stack gap="md" maw={520}>
					<Text c="red" role="alert">
						{error}
					</Text>
					<Group gap="sm">
						<Anchor
							component={Link}
							to="/lobby"
							search={{ tab: 'live' } as never}
							c="brand"
							fw={600}
						>
							← К живым боям
						</Anchor>
						<Anchor component={Link} to="/tournaments" c="brand" fw={600}>
							К турнирам
						</Anchor>
					</Group>
				</Stack>
			</PageFrame>
		);
	}

	if (!match) {
		return (
			<PageFrame width="wide" eyebrow="Наблюдение" title="Подключение к арене…">
				<Text c="var(--app-text-muted)">Загрузка состояния боя…</Text>
			</PageFrame>
		);
	}

	const isParticipant = Boolean(
		currentPlayer && (match.host.id === currentPlayer.id || match.guest?.id === currentPlayer.id),
	);
	const tournamentCtx = match.tournamentContext ?? null;

	return (
		<PageFrame
			width="wide"
			eyebrow={
				tournamentCtx ? `Трансляция турнира · ${tournamentCtx.roundName}` : 'Прямая трансляция боя'
			}
			title={`${match.host.displayName} vs ${match.guest?.displayName ?? '…'}`}
			lead={formatRulesPlain(match.rules)}
			scene={getSceneUrl('larian-colosseum.webp')}
		>
			<Stack gap="lg">
				<Group justify="space-between" align="center" wrap="wrap" gap="sm">
					<Group gap="sm" wrap="wrap">
						{tournamentCtx ? (
							<Anchor
								component={Link}
								to={`/tournaments/${tournamentCtx.tournamentSlug}`}
								c="brand"
								fw={600}
								size="sm"
							>
								← К сетке турнира «{tournamentCtx.tournamentTitle}»
							</Anchor>
						) : (
							<Anchor
								component={Link}
								to="/lobby"
								search={{ tab: 'live' } as never}
								c="brand"
								fw={600}
								size="sm"
							>
								← К живым боям
							</Anchor>
						)}
						<Badge
							size="sm"
							radius="xs"
							variant="filled"
							color={match.status === 'finished' ? 'gray' : 'red'}
						>
							{match.status === 'finished'
								? 'Завершён'
								: match.status === 'drafting'
									? 'LIVE · Драфт'
									: 'LIVE · Бой'}
						</Badge>
						<Badge
							size="sm"
							radius="xs"
							variant="light"
							color="brand"
							leftSection={<Eye size={13} aria-hidden />}
						>
							Зрителей: {spectatorCount}
						</Badge>
						{tournamentCtx ? (
							<Badge
								size="sm"
								radius="xs"
								variant="light"
								color="yellow"
								leftSection={<Trophy size={12} aria-hidden />}
							>
								Партия {tournamentCtx.gameNumber}/{tournamentCtx.bestOf}
							</Badge>
						) : null}
					</Group>

					<Group gap="xs">
						{isParticipant ? (
							<Button
								component={Link}
								to={`/lobby/${match.id}`}
								size="xs"
								color="red"
								leftSection={<Swords size={14} aria-hidden />}
							>
								Вы участник — перейти в бой
							</Button>
						) : null}
						<Button
							size="xs"
							variant="light"
							color="brand"
							leftSection={
								copied ? <Check size={14} aria-hidden /> : <Link2 size={14} aria-hidden />
							}
							onClick={() => void handleCopyLink()}
						>
							{copied ? 'Ссылка скопирована' : 'Поделиться трансляцией'}
						</Button>
					</Group>
				</Group>

				{match.status === 'drafting' ? (
					<Stack gap="md">
						<Text size="sm" c="var(--app-text-muted)">
							Идёт сбор отрядов. Если игрок выбрал готовый пресет, его состав скрыт до начала боя.
						</Text>
						<SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
							<ReadOnlyDraftSide
								title={match.host.displayName}
								avatarUrl={match.host.avatarUrl}
								picks={match.draft.hostPicks}
								cap={match.draft.initialTeamSize}
								size={match.draft.hostSize}
								isTurn={match.draft.turnPlayerId === match.host.id}
							/>
							<ReadOnlyDraftSide
								title={match.guest?.displayName ?? 'Соперник'}
								avatarUrl={match.guest?.avatarUrl ?? null}
								picks={match.draft.guestPicks}
								cap={match.draft.initialTeamSize}
								size={match.draft.guestSize}
								isTurn={Boolean(match.guest && match.draft.turnPlayerId === match.guest.id)}
							/>
						</SimpleGrid>
					</Stack>
				) : (
					<Box className="sylvenarr-panel">
						<BattlePanel
							match={match}
							playerId={null}
							mode="spectator"
							spectatorCount={spectatorCount}
							onTournament={
								tournamentCtx
									? () =>
											void navigate({
												to: '/tournaments/$slug',
												params: { slug: tournamentCtx.tournamentSlug },
											})
									: undefined
							}
							onLobby={() => void navigate({ to: '/lobby' })}
						/>
					</Box>
				)}
			</Stack>
		</PageFrame>
	);
};
