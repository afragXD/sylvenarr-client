import { Anchor, Badge, Button, Group, Stack, Table, Tabs, Text } from '@mantine/core';
import { Link, useNavigate, useParams } from '@tanstack/react-router';
import { useUnit } from 'effector-react';
import {
	Calendar,
	Check,
	Clock,
	Eye,
	Globe,
	Lock,
	Settings,
	ShieldAlert,
	Swords,
	Trophy,
	Users,
	X,
} from 'lucide-react';
import { useEffect, useState } from 'react';

import { fetchHeroes, type HeroClass, HeroImage } from '@/entities/hero';
import { healthBonusToPercent } from '@/entities/match';
import { $player } from '@/entities/player';
import {
	fetchTournamentDetail,
	formatTournamentDateTime,
	myInvitesRequested,
	registerForTournament,
	respondToTournamentInvite,
	TOURNAMENT_MATCH_STATUS_LABELS,
	TOURNAMENT_SEEDING_LABELS,
	TOURNAMENT_STATUS_LABELS,
	TOURNAMENT_VISIBILITY_LABELS,
	type TournamentBracketMatch,
	type TournamentDetail,
	toggleTournamentMatchReady,
	withdrawFromTournament,
} from '@/entities/tournament';
import { TournamentBracket } from '@/features/tournament-bracket';
import { ApiError } from '@/shared/api/http';
import { API_BASE_URL } from '@/shared/constants';
import { isStaffRole } from '@/shared/lib/staffRole';
import { getSceneUrl, resolveStaticUrl } from '@/shared/lib/staticUrl';
import { FiligreePlaque } from '@/shared/ui/Filigree';
import { PageFrame } from '@/shared/ui/PageFrame';
import { PlayerIdentity } from '@/shared/ui/PlayerAvatar';

import styles from './Tournaments.module.css';

const PING_MS = 25_000;

const tournamentWsUrl = (tournamentId: string): string => {
	const wsBase = API_BASE_URL.replace(/^http/i, 'ws');
	return `${wsBase}/tournaments/ws/${encodeURIComponent(tournamentId)}`;
};

/**
 * Публичная страница турнира (/tournaments/:slug):
 * сетка с live-обновлениями, расписание раундов/пар, участники, правила и запись/готовность.
 */
export const TournamentDetailPage = () => {
	const { slug } = useParams({ from: '/tournaments/$slug' });
	const navigate = useNavigate();
	const player = useUnit($player);
	const isStaff = isStaffRole(player?.role);

	const [tournament, setTournament] = useState<TournamentDetail | null>(null);
	const [heroes, setHeroes] = useState<HeroClass[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [actionBusy, setActionBusy] = useState(false);
	const [busyMatchId, setBusyMatchId] = useState<string | null>(null);
	const [notice, setNotice] = useState<string | null>(null);

	useEffect(() => {
		let alive = true;
		setLoading(true);
		setError(null);
		void Promise.all([fetchTournamentDetail(slug), fetchHeroes().catch(() => [])])
			.then(([detail, heroList]) => {
				if (!alive) {
					return;
				}
				setTournament(detail);
				setHeroes(heroList);
			})
			.catch((err) => {
				if (alive) {
					setError(err instanceof ApiError ? err.message : 'Не удалось загрузить турнир');
				}
			})
			.finally(() => {
				if (alive) {
					setLoading(false);
				}
			});
		return () => {
			alive = false;
		};
	}, [slug]);

	const tournamentId = tournament?.id;

	// Live-обновление сетки и расписания через WebSocket.
	useEffect(() => {
		if (!tournamentId) {
			return;
		}
		let closed = false;
		let socket: WebSocket | null = null;
		let pingTimer = 0;
		let reconnectTimer = 0;
		let attempt = 0;

		const connect = () => {
			socket = new WebSocket(tournamentWsUrl(tournamentId));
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
					const payload = JSON.parse(String(event.data)) as {
						type?: string;
						launchedMatchId?: string | null;
					};
					if (payload.type === 'tournament:updated') {
						void fetchTournamentDetail(tournamentId)
							.then((fresh) => {
								if (!closed) {
									setTournament(fresh);
								}
							})
							.catch(() => {
								/* ignore */
							});
					}
				} catch {
					/* ignore */
				}
			});
			socket.addEventListener('close', () => {
				window.clearInterval(pingTimer);
				if (closed) {
					return;
				}
				const delay = Math.min(8000, 1500 * 2 ** attempt);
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
	}, [tournamentId]);

	const handleRegister = async () => {
		if (!tournament || actionBusy) {
			return;
		}
		setActionBusy(true);
		setNotice(null);
		setError(null);
		try {
			const updated = await registerForTournament(tournament.id);
			setTournament(updated);
			setNotice('Вы записаны на турнир!');
		} catch (err) {
			setError(err instanceof ApiError ? err.message : 'Не удалось записаться');
		} finally {
			setActionBusy(false);
		}
	};

	const handleWithdraw = async () => {
		if (!tournament || actionBusy) {
			return;
		}
		setActionBusy(true);
		setNotice(null);
		setError(null);
		try {
			const updated = await withdrawFromTournament(tournament.id);
			setTournament(updated);
			setNotice('Участие отменено.');
		} catch (err) {
			setError(err instanceof ApiError ? err.message : 'Не удалось отменить участие');
		} finally {
			setActionBusy(false);
		}
	};

	const handleInviteAction = async (action: 'accept' | 'decline') => {
		if (!tournament?.myInviteId || actionBusy) {
			return;
		}
		setActionBusy(true);
		setNotice(null);
		setError(null);
		try {
			const updated = await respondToTournamentInvite({
				inviteId: tournament.myInviteId,
				action,
			});
			setTournament(updated);
			myInvitesRequested();
			setNotice(
				action === 'accept'
					? 'Приглашение принято! Вы в списке участников.'
					: 'Приглашение отклонено.',
			);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : 'Не удалось обработать приглашение');
		} finally {
			setActionBusy(false);
		}
	};

	const handleToggleReady = async (match: TournamentBracketMatch, ready: boolean) => {
		if (!tournament || busyMatchId) {
			return;
		}
		setBusyMatchId(match.id);
		setError(null);
		try {
			const result = await toggleTournamentMatchReady({
				tournamentId: tournament.id,
				tournamentMatchId: match.id,
				ready,
			});
			setTournament(result.tournament);
			if (result.launchedMatchId) {
				void navigate({
					to: '/lobby/$matchId',
					params: { matchId: result.launchedMatchId },
				});
			}
		} catch (err) {
			setError(err instanceof ApiError ? err.message : 'Не удалось обновить готовность');
		} finally {
			setBusyMatchId(null);
		}
	};

	if (loading) {
		return (
			<PageFrame width="wide" eyebrow="Турнир" title="Загрузка…">
				<Text c="var(--app-text-muted)">Загружаем данные турнира…</Text>
			</PageFrame>
		);
	}

	if (!tournament) {
		return (
			<PageFrame width="wide" eyebrow="Турнир" title="Турнир не найден">
				<Stack gap="md">
					{error ? (
						<Text c="red" role="alert">
							{error}
						</Text>
					) : null}
					<Anchor component={Link} to="/tournaments" c="brand" fw={600}>
						← Вернуться к списку турниров
					</Anchor>
				</Stack>
			</PageFrame>
		);
	}

	const coverUrl =
		resolveStaticUrl(tournament.coverUrl) ??
		tournament.coverUrl ??
		getSceneUrl('larian-colosseum.webp');
	const myActiveMatch = player
		? tournament.matches.find(
				(m) =>
					m.status === 'in_progress' &&
					m.activeMatchId &&
					(m.player1?.id === player.id || m.player2?.id === player.id),
			)
		: null;
	const heroMap = new Map(heroes.map((hero) => [hero.code, hero]));
	const bannedHeroes = (tournament.rules.bannedHeroCodes ?? []).map((code) => ({
		code,
		displayName: heroMap.get(code)?.displayName ?? code,
	}));

	return (
		<PageFrame
			width="wide"
			eyebrow={`${TOURNAMENT_VISIBILITY_LABELS[tournament.visibility]} турнир · ${TOURNAMENT_STATUS_LABELS[tournament.status]}`}
			title={tournament.title}
			lead={tournament.description || undefined}
			scene={coverUrl}
		>
			<Stack gap="lg">
				<Group justify="space-between" align="center" wrap="wrap" gap="md">
					<Group gap="sm" wrap="wrap">
						<Anchor component={Link} to="/tournaments" c="brand" fw={600} size="sm">
							← Все турниры
						</Anchor>
						<Badge
							size="sm"
							radius="xs"
							variant="filled"
							color={
								tournament.status === 'running'
									? 'crimson'
									: tournament.status === 'registration'
										? 'brand'
										: tournament.status === 'finished'
											? 'moss'
											: 'dark'
							}
						>
							{TOURNAMENT_STATUS_LABELS[tournament.status]}
						</Badge>
						<Badge
							size="sm"
							radius="xs"
							variant="light"
							color={tournament.visibility === 'closed' ? 'brand' : 'dark'}
							leftSection={
								tournament.visibility === 'closed' ? <Lock size={12} /> : <Globe size={12} />
							}
						>
							{TOURNAMENT_VISIBILITY_LABELS[tournament.visibility]}
						</Badge>
						<Badge
							size="sm"
							radius="xs"
							variant="light"
							color="brand"
							leftSection={<Users size={12} />}
						>
							{tournament.participantsCount} / {tournament.maxParticipants}
						</Badge>
					</Group>

					<Group gap="xs" wrap="wrap">
						{myActiveMatch?.activeMatchId ? (
							<Button
								component={Link}
								to={`/lobby/${myActiveMatch.activeMatchId}`}
								color="red"
								leftSection={<Swords size={15} aria-hidden />}
							>
								Ваш бой идёт — на арену
							</Button>
						) : null}

						{tournament.status === 'registration' && player ? (
							tournament.isRegistered ? (
								<Button
									variant="outline"
									color="red"
									loading={actionBusy}
									onClick={() => void handleWithdraw()}
								>
									Покинуть турнир
								</Button>
							) : tournament.myInviteStatus === 'pending' && tournament.myInviteId ? (
								<>
									<Button
										color="brand"
										leftSection={<Check size={15} />}
										loading={actionBusy}
										onClick={() => void handleInviteAction('accept')}
									>
										Принять приглашение
									</Button>
									<Button
										variant="default"
										leftSection={<X size={15} />}
										disabled={actionBusy}
										onClick={() => void handleInviteAction('decline')}
									>
										Отклонить
									</Button>
								</>
							) : tournament.visibility === 'open' ? (
								<Button
									color="brand"
									loading={actionBusy}
									disabled={tournament.participantsCount >= tournament.maxParticipants}
									onClick={() => void handleRegister()}
								>
									{tournament.participantsCount >= tournament.maxParticipants
										? 'Слоты заполнены'
										: 'Принять участие'}
								</Button>
							) : (
								<Badge variant="light" color="brand" size="lg" radius="xs">
									Вход только по приглашению или коду
								</Badge>
							)
						) : tournament.status === 'registration' && !player ? (
							<Button component={Link} to="/sign-in" color="brand">
								Войти, чтобы участвовать
							</Button>
						) : null}

						{isStaff ? (
							<Button
								component={Link}
								to={`/admin/tournaments/${tournament.id}`}
								variant="light"
								color="brand"
								leftSection={<Settings size={15} aria-hidden />}
							>
								Управление турниром
							</Button>
						) : null}
					</Group>
				</Group>

				{notice ? (
					<Text size="sm" c="var(--emerald-life, #4E9E68)" role="status">
						{notice}
					</Text>
				) : null}
				{error ? (
					<Text size="sm" c="red" role="alert">
						{error}
					</Text>
				) : null}

				{tournament.winner ? (
					<FiligreePlaque padded tone="crimson">
						<Group gap="md" align="center" wrap="wrap">
							<Trophy size={26} color="var(--gold-bright, #f0d28a)" aria-hidden />
							<Stack gap={2}>
								<Text size="xs" tt="uppercase" c="var(--gold-brass, #c89b4b)" fw={700}>
									Чемпион турнира
								</Text>
								<PlayerIdentity
									name={tournament.winner.displayName}
									avatarUrl={tournament.winner.avatarUrl}
									size={32}
								/>
							</Stack>
						</Group>
					</FiligreePlaque>
				) : null}

				<FiligreePlaque padded>
					<div className={styles.summaryStrip}>
						<div className={styles.summaryItem}>
							<Calendar size={17} color="var(--gold-bright, #f0d28a)" aria-hidden />
							<div>
								<div className={styles.summaryLabel}>Старт турнира</div>
								<div className={styles.summaryValue}>
									{formatTournamentDateTime(tournament.startsAt)}
								</div>
							</div>
						</div>
						{tournament.registrationStartsAt || tournament.registrationEndsAt ? (
							<div className={styles.summaryItem}>
								<Clock size={17} color="var(--gold-bright, #f0d28a)" aria-hidden />
								<div>
									<div className={styles.summaryLabel}>Окно регистрации</div>
									<div className={styles.summaryValue}>
										{tournament.registrationStartsAt
											? formatTournamentDateTime(tournament.registrationStartsAt)
											: 'Открыта'}{' '}
										—{' '}
										{tournament.registrationEndsAt
											? formatTournamentDateTime(tournament.registrationEndsAt)
											: 'до старта'}
									</div>
								</div>
							</div>
						) : null}
						<div className={styles.summaryItem}>
							<Trophy size={17} color="var(--gold-bright, #f0d28a)" aria-hidden />
							<div>
								<div className={styles.summaryLabel}>Формат и серии</div>
								<div className={styles.summaryValue}>
									Выбывание · Bo{tournament.bestOf} / Финал Bo{tournament.finalBestOf}
									{tournament.hasThirdPlaceMatch ? ' · Матч за 3-е место' : ''}
								</div>
							</div>
						</div>
						<div className={styles.summaryItem}>
							<Clock size={17} color="var(--gold-bright, #f0d28a)" aria-hidden />
							<div>
								<div className={styles.summaryLabel}>Окно явки</div>
								<div className={styles.summaryValue}>{tournament.checkInWindowMinutes} мин.</div>
							</div>
						</div>
					</div>
				</FiligreePlaque>

				<Tabs defaultValue={tournament.rounds.length > 0 ? 'bracket' : 'participants'}>
					<Tabs.List mb="md">
						<Tabs.Tab value="bracket">Сетка и бои</Tabs.Tab>
						<Tabs.Tab value="schedule">Расписание</Tabs.Tab>
						<Tabs.Tab value="participants">Участники ({tournament.participantsCount})</Tabs.Tab>
						<Tabs.Tab value="rules">Регламент и правила</Tabs.Tab>
					</Tabs.List>

					<Tabs.Panel value="bracket">
						<FiligreePlaque padded>
							<TournamentBracket
								tournament={tournament}
								currentPlayerId={player?.id ?? null}
								busyMatchId={busyMatchId}
								onToggleReady={(match, ready) => void handleToggleReady(match, ready)}
							/>
						</FiligreePlaque>
					</Tabs.Panel>

					<Tabs.Panel value="schedule">
						<FiligreePlaque padded>
							{tournament.rounds.length === 0 ? (
								<Stack gap="xs">
									<Text size="sm" c="var(--app-text-muted)">
										Точное расписание раундов и пар появится после формирования турнирной сетки.
									</Text>
									<Text size="sm">
										Планируемый старт:{' '}
										<strong>{formatTournamentDateTime(tournament.startsAt)}</strong>
									</Text>
								</Stack>
							) : (
								<Stack gap="lg">
									{tournament.rounds.map((round) => {
										const roundMatches = tournament.matches.filter(
											(match) => match.roundId === round.id && match.status !== 'bye',
										);
										return (
											<Stack key={round.id} gap="xs">
												<Group justify="space-between" wrap="wrap">
													<Text
														fw={700}
														style={{
															fontFamily: 'var(--font-display, serif)',
															fontSize: '1.15rem',
														}}
													>
														{round.name} (Bo{round.bestOf})
													</Text>
													<Text size="xs" c="var(--app-text-muted)">
														Время раунда: {formatTournamentDateTime(round.scheduledAt)}
													</Text>
												</Group>
												<Table.ScrollContainer minWidth={560}>
													<Table striped withTableBorder>
														<Table.Thead>
															<Table.Tr>
																<Table.Th>Пара</Table.Th>
																<Table.Th>Время боя</Table.Th>
																<Table.Th>Счёт</Table.Th>
																<Table.Th>Статус</Table.Th>
																<Table.Th ta="right">Трансляция</Table.Th>
															</Table.Tr>
														</Table.Thead>
														<Table.Tbody>
															{roundMatches.map((match) => (
																<Table.Tr key={match.id}>
																	<Table.Td>
																		<Text size="sm" fw={500}>
																			{match.player1?.displayName ?? 'Ожидание'} vs{' '}
																			{match.player2?.displayName ?? 'Ожидание'}
																		</Text>
																	</Table.Td>
																	<Table.Td>
																		<Text
																			size="xs"
																			c="var(--app-text-muted)"
																			style={{ fontVariantNumeric: 'tabular-nums' }}
																		>
																			{formatTournamentDateTime(match.effectiveScheduledAt)}
																		</Text>
																	</Table.Td>
																	<Table.Td style={{ fontVariantNumeric: 'tabular-nums' }}>
																		{match.player1Score} : {match.player2Score}
																	</Table.Td>
																	<Table.Td>
																		<Badge size="xs" radius="xs" variant="light" color="brand">
																			{TOURNAMENT_MATCH_STATUS_LABELS[match.status]}
																		</Badge>
																	</Table.Td>
																	<Table.Td ta="right">
																		{match.status === 'in_progress' &&
																		match.activeMatchId &&
																		tournament.rules.spectatorsAllowed !== false ? (
																			<Button
																				component={Link}
																				to={`/watch/${match.activeMatchId}`}
																				size="compact-xs"
																				variant="light"
																				color="crimson"
																				leftSection={<Eye size={13} />}
																			>
																				Смотреть
																			</Button>
																		) : null}
																	</Table.Td>
																</Table.Tr>
															))}
														</Table.Tbody>
													</Table>
												</Table.ScrollContainer>
											</Stack>
										);
									})}
								</Stack>
							)}
						</FiligreePlaque>
					</Tabs.Panel>

					<Tabs.Panel value="participants">
						<FiligreePlaque padded>
							{tournament.participants.length === 0 ? (
								<Text size="sm" c="var(--app-text-muted)">
									Список участников пока пуст.
								</Text>
							) : (
								<Table.ScrollContainer minWidth={480}>
									<Table striped highlightOnHover withTableBorder>
										<Table.Thead>
											<Table.Tr>
												<Table.Th>Посев</Table.Th>
												<Table.Th>Игрок</Table.Th>
												<Table.Th>ПТС</Table.Th>
												<Table.Th>Итог</Table.Th>
											</Table.Tr>
										</Table.Thead>
										<Table.Tbody>
											{tournament.participants.map((item, index) => (
												<Table.Tr key={item.id}>
													<Table.Td style={{ fontVariantNumeric: 'tabular-nums' }}>
														#{item.seed ?? index + 1}
													</Table.Td>
													<Table.Td>
														<PlayerIdentity
															name={item.player.displayName}
															avatarUrl={item.player.avatarUrl}
															size={26}
														/>
													</Table.Td>
													<Table.Td style={{ fontVariantNumeric: 'tabular-nums' }}>
														{item.player.pts}
													</Table.Td>
													<Table.Td>
														{item.finalPlacement ? (
															<Badge
																color={item.finalPlacement === 1 ? 'brand' : 'moss'}
																radius="xs"
															>
																{item.finalPlacement} место
															</Badge>
														) : item.status === 'eliminated' ? (
															<Text size="xs" c="var(--app-text-muted)">
																Выбыл
															</Text>
														) : (
															<Text size="xs" c="var(--emerald-life, #4E9E68)" fw={600}>
																В игре
															</Text>
														)}
													</Table.Td>
												</Table.Tr>
											))}
										</Table.Tbody>
									</Table>
								</Table.ScrollContainer>
							)}
						</FiligreePlaque>
					</Tabs.Panel>

					<Tabs.Panel value="rules">
						<FiligreePlaque padded>
							<Stack gap="lg">
								{tournament.description ? (
									<Stack gap={4}>
										<Text fw={700} style={{ fontFamily: 'var(--font-display, serif)' }}>
											Описание и регламент
										</Text>
										<Text size="sm" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.55 }}>
											{tournament.description}
										</Text>
									</Stack>
								) : null}

								<div className={styles.rulesGrid}>
									<div className={styles.ruleCard}>
										<div className={styles.ruleLabel}>Пресеты отрядов</div>
										<div className={styles.ruleValue}>
											{tournament.rules.presetsAllowed === false
												? 'Запрещены (только ручной драфт)'
												: 'Разрешены'}
										</div>
									</div>
									<div className={styles.ruleCard}>
										<div className={styles.ruleLabel}>Зрители (LIVE)</div>
										<div className={styles.ruleValue}>
											{tournament.rules.spectatorsAllowed === false
												? 'Отключены'
												: 'Разрешены в реальном времени'}
										</div>
									</div>
									<div className={styles.ruleCard}>
										<div className={styles.ruleLabel}>Предложение ничьей</div>
										<div className={styles.ruleValue}>
											{tournament.rules.allowDrawOffer === false ? 'Запрещено' : 'Разрешено'}
										</div>
									</div>
									<div className={styles.ruleCard}>
										<div className={styles.ruleLabel}>Влияние на ПТС</div>
										<div className={styles.ruleValue}>
											{tournament.rules.rated ? 'Рейтинговые бои' : 'Без изменения ПТС'}
										</div>
									</div>
									<div className={styles.ruleCard}>
										<div className={styles.ruleLabel}>Отряд и поле</div>
										<div className={styles.ruleValue}>
											{tournament.rules.initialTeamSize} / {tournament.rules.maxTeamSize} слотов ·
											до {tournament.rules.maxRowSize} в ряду
										</div>
									</div>
									<div className={styles.ruleCard}>
										<div className={styles.ruleLabel}>Бой и здоровье</div>
										<div className={styles.ruleValue}>
											{tournament.rules.maxRounds} раундов · ОЗ{' '}
											{healthBonusToPercent(tournament.rules.healthBonus)}% · Ур.{' '}
											{tournament.rules.startingLevel}
										</div>
									</div>
									<div className={styles.ruleCard}>
										<div className={styles.ruleLabel}>Лавка и навыки</div>
										<div className={styles.ruleValue}>
											{tournament.rules.fairEnabled
												? `Вкл. (каждые ${tournament.rules.fairFrequency} р., золото ×${tournament.rules.goldBonus})`
												: 'Выключена'}
										</div>
									</div>
									<div className={styles.ruleCard}>
										<div className={styles.ruleLabel}>Посев</div>
										<div className={styles.ruleValue}>
											{TOURNAMENT_SEEDING_LABELS[tournament.seedingMode]}
										</div>
									</div>
									{tournament.minPts !== null || tournament.maxPts !== null ? (
										<div className={styles.ruleCard}>
											<div className={styles.ruleLabel}>Ограничение по ПТС</div>
											<div className={styles.ruleValue}>
												{tournament.minPts ?? '0'} — {tournament.maxPts ?? '∞'} ПТС
											</div>
										</div>
									) : null}
								</div>

								{bannedHeroes.length > 0 ? (
									<Stack gap="xs">
										<Group gap={6}>
											<ShieldAlert size={16} color="#e04f5f" aria-hidden />
											<Text fw={700} size="sm">
												Запрещённые классы героев ({bannedHeroes.length})
											</Text>
										</Group>
										<Group gap="sm" wrap="wrap">
											{bannedHeroes.map((hero) => (
												<Badge
													key={hero.code}
													size="lg"
													variant="light"
													color="red"
													radius="xs"
													leftSection={
														<HeroImage
															code={hero.code}
															alt={hero.displayName}
															w={18}
															h={18}
															radius={2}
														/>
													}
												>
													{hero.displayName}
												</Badge>
											))}
										</Group>
									</Stack>
								) : null}
							</Stack>
						</FiligreePlaque>
					</Tabs.Panel>
				</Tabs>
			</Stack>
		</PageFrame>
	);
};
