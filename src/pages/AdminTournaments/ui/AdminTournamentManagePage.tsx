import {
	Anchor,
	Badge,
	Button,
	FileButton,
	Group,
	Modal,
	NumberInput,
	Select,
	Stack,
	Table,
	Tabs,
	Text,
	TextInput,
} from '@mantine/core';
import { Link, useNavigate, useParams } from '@tanstack/react-router';
import { useUnit } from 'effector-react';
import {
	CalendarClock,
	ExternalLink,
	Gavel,
	ImageUp,
	Play,
	RotateCcw,
	Trash2,
	UserMinus,
} from 'lucide-react';
import { useEffect, useState } from 'react';

import { $player, $sessionChecked } from '@/entities/player';
import {
	type CreateTournamentPayload,
	changeTournamentStatus,
	datetimeLocalToIso,
	deleteTournament,
	fetchTournamentDetail,
	isoToDatetimeLocal,
	removeTournamentParticipant,
	startTournamentBracket,
	TOURNAMENT_STATUS_LABELS,
	type TournamentBracketMatch,
	type TournamentDetail,
	type TournamentRound,
	updateTournament,
	updateTournamentMatchByAdmin,
	updateTournamentRound,
	updateTournamentSeeds,
	uploadTournamentCover,
} from '@/entities/tournament';
import { TournamentBracket } from '@/features/tournament-bracket';
import { InvitePlayersPanel } from '@/features/tournament-invites';
import { ApiError } from '@/shared/api/http';
import { isStaffRole } from '@/shared/lib/staffRole';
import { getSceneUrl } from '@/shared/lib/staticUrl';
import { FiligreePlaque } from '@/shared/ui/Filigree';
import { PageFrame } from '@/shared/ui/PageFrame';
import { PlayerIdentity } from '@/shared/ui/PlayerAvatar';

import { AdminTournamentForm } from './AdminTournamentForm';

function buildSeedDraft(detail: TournamentDetail): Record<string, number> {
	const nextSeeds: Record<string, number> = {};
	detail.participants.forEach((p, idx) => {
		nextSeeds[p.player.id] = p.seed ?? idx + 1;
	});
	return nextSeeds;
}

function buildRoundDraft(
	detail: TournamentDetail,
): Record<string, { scheduledAt: string; bestOf: string }> {
	const nextRounds: Record<string, { scheduledAt: string; bestOf: string }> = {};
	for (const round of detail.rounds) {
		nextRounds[round.id] = {
			scheduledAt: isoToDatetimeLocal(round.scheduledAt),
			bestOf: String(round.bestOf),
		};
	}
	return nextRounds;
}

/**
 * Кабинет управления конкретным турниром (/admin/tournaments/:id):
 * жизненный цикл, приглашения, участники и ручной посев, расписание раундов, судейство сетки и настройки.
 */
export const AdminTournamentManagePage = () => {
	const { id } = useParams({ from: '/admin/tournaments/$id' });
	const navigate = useNavigate();
	const player = useUnit($player);
	const sessionChecked = useUnit($sessionChecked);
	const isStaff = isStaffRole(player?.role);

	const [tournament, setTournament] = useState<TournamentDetail | null>(null);
	const [loading, setLoading] = useState(true);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [notice, setNotice] = useState<string | null>(null);

	// Ручной посев
	const [seedDraft, setSeedDraft] = useState<Record<string, number>>({});
	// Расписание раундов
	const [roundDraft, setRoundDraft] = useState<
		Record<string, { scheduledAt: string; bestOf: string }>
	>({});
	// Модал судейства конкретной пары
	const [refereeMatch, setRefereeMatch] = useState<TournamentBracketMatch | null>(null);
	const [matchScheduledInput, setMatchScheduledInput] = useState('');
	const [walkoverWinnerId, setWalkoverWinnerId] = useState<string | null>(null);
	const [walkoverNote, setWalkoverNote] = useState('');

	const syncDraftsFromDetail = (detail: TournamentDetail) => {
		setSeedDraft(buildSeedDraft(detail));
		setRoundDraft(buildRoundDraft(detail));
	};

	useEffect(() => {
		if (!sessionChecked || !isStaff) {
			return;
		}
		let alive = true;
		setLoading(true);
		void fetchTournamentDetail(id)
			.then((detail) => {
				if (!alive) {
					return;
				}
				setTournament(detail);
				setSeedDraft(buildSeedDraft(detail));
				setRoundDraft(buildRoundDraft(detail));
			})
			.catch((err) => {
				if (alive) {
					setError(err instanceof ApiError ? err.message : 'Турнир не найден');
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
	}, [id, isStaff, sessionChecked]);

	const applyUpdated = (next: TournamentDetail, msg?: string) => {
		setTournament(next);
		syncDraftsFromDetail(next);
		if (msg) {
			setNotice(msg);
		}
	};

	if (!sessionChecked) {
		return (
			<PageFrame width="wide" eyebrow="Кабинет организатора" title="Турнир">
				<Text c="var(--app-text-muted)">Проверка прав…</Text>
			</PageFrame>
		);
	}

	if (!isStaff) {
		return (
			<PageFrame width="wide" eyebrow="Кабинет организатора" title="Недостаточно прав">
				<Text c="red">Управление турнирами доступно только администраторам и креаторам.</Text>
			</PageFrame>
		);
	}

	if (loading || !tournament) {
		return (
			<PageFrame width="wide" eyebrow="Кабинет организатора" title="Загрузка турнира…">
				{error ? (
					<Text c="red" role="alert">
						{error}
					</Text>
				) : (
					<Text c="var(--app-text-muted)">Загрузка…</Text>
				)}
			</PageFrame>
		);
	}

	const canEditRoster = tournament.status === 'draft' || tournament.status === 'registration';

	const runAction = async (fn: () => Promise<TournamentDetail>, successMsg: string) => {
		setBusy(true);
		setError(null);
		setNotice(null);
		try {
			const next = await fn();
			applyUpdated(next, successMsg);
		} catch (err) {
			setError(err instanceof ApiError || err instanceof Error ? err.message : 'Ошибка операции');
		} finally {
			setBusy(false);
		}
	};

	const handleCoverUpload = async (file: File | null) => {
		if (!file) {
			return;
		}
		await runAction(() => uploadTournamentCover(tournament.id, file), 'Обложка обновлена.');
	};

	const handleSaveSettings = async (payload: CreateTournamentPayload) => {
		await runAction(() => updateTournament(tournament.id, payload), 'Настройки турнира сохранены.');
	};

	const handleDelete = async () => {
		setBusy(true);
		setError(null);
		try {
			await deleteTournament(tournament.id);
			void navigate({ to: '/admin/tournaments' });
		} catch (err) {
			setError(err instanceof ApiError ? err.message : 'Не удалось удалить турнир');
			setBusy(false);
		}
	};

	const handleSaveSeeds = async () => {
		const seeds = tournament.participants.map((p, idx) => ({
			playerId: p.player.id,
			seed: seedDraft[p.player.id] ?? idx + 1,
		}));
		await runAction(() => updateTournamentSeeds(tournament.id, seeds), 'Посев сохранён.');
	};

	const handleSaveRound = async (round: TournamentRound) => {
		const draft = roundDraft[round.id];
		if (!draft) {
			return;
		}
		await runAction(
			() =>
				updateTournamentRound({
					tournamentId: tournament.id,
					roundId: round.id,
					scheduledAt: datetimeLocalToIso(draft.scheduledAt),
					bestOf: Number(draft.bestOf) as 1 | 3 | 5,
				}),
			`Раунд «${round.name}» обновлён.`,
		);
	};

	const openReferee = (match: TournamentBracketMatch) => {
		setRefereeMatch(match);
		setMatchScheduledInput(isoToDatetimeLocal(match.scheduledAt ?? match.effectiveScheduledAt));
		setWalkoverWinnerId(null);
		setWalkoverNote(match.walkoverNote ?? '');
	};

	const handleRefereeUpdate = async (
		patch: {
			scheduledAt?: string | null;
			forceStart?: boolean;
			resetActiveGame?: boolean;
			walkoverWinnerId?: string;
			walkoverNote?: string | null;
		},
		successMsg: string,
	) => {
		if (!refereeMatch) {
			return;
		}
		await runAction(
			() =>
				updateTournamentMatchByAdmin({
					tournamentId: tournament.id,
					tournamentMatchId: refereeMatch.id,
					...patch,
				}),
			successMsg,
		);
		setRefereeMatch(null);
	};

	return (
		<PageFrame
			width="wide"
			eyebrow={`Управление турниром · ${TOURNAMENT_STATUS_LABELS[tournament.status]}`}
			title={tournament.title}
			scene={getSceneUrl('larian-colosseum.webp')}
		>
			<Stack gap="lg">
				<Group justify="space-between" align="center" wrap="wrap" gap="md">
					<Group gap="sm">
						<Anchor component={Link} to="/admin/tournaments" c="brand" fw={600} size="sm">
							← Все турниры (админка)
						</Anchor>
						<Button
							component={Link}
							to={`/tournaments/${tournament.slug}`}
							size="xs"
							variant="subtle"
							color="brand"
							rightSection={<ExternalLink size={13} />}
						>
							Публичная страница
						</Button>
					</Group>

					<Group gap="xs" wrap="wrap">
						<FileButton
							onChange={(file) => void handleCoverUpload(file)}
							accept="image/png,image/jpeg,image/webp"
						>
							{(props) => (
								<Button
									{...props}
									size="xs"
									variant="light"
									color="brand"
									leftSection={<ImageUp size={14} />}
									loading={busy}
								>
									Обложка
								</Button>
							)}
						</FileButton>

						{tournament.status === 'draft' ? (
							<Button
								size="xs"
								color="brand"
								loading={busy}
								onClick={() =>
									void runAction(
										() => changeTournamentStatus(tournament.id, 'registration'),
										'Набор участников открыт!',
									)
								}
							>
								Открыть набор
							</Button>
						) : null}

						{tournament.status === 'registration' ? (
							<>
								<Button
									size="xs"
									variant="default"
									loading={busy}
									onClick={() =>
										void runAction(
											() => changeTournamentStatus(tournament.id, 'draft'),
											'Турнир возвращён в черновик.',
										)
									}
								>
									В черновик
								</Button>
								<Button
									size="xs"
									color="red"
									leftSection={<Play size={14} />}
									disabled={tournament.participantsCount < 2}
									loading={busy}
									onClick={() =>
										void runAction(
											() => startTournamentBracket(tournament.id),
											'Турнирная сетка сформирована! Бои открыты.',
										)
									}
								>
									Сформировать сетку и начать ({tournament.participantsCount})
								</Button>
							</>
						) : null}

						{tournament.status !== 'finished' && tournament.status !== 'cancelled' ? (
							<Button
								size="xs"
								variant="outline"
								color="red"
								loading={busy}
								onClick={() =>
									void runAction(
										() => changeTournamentStatus(tournament.id, 'cancelled'),
										'Турнир отменён.',
									)
								}
							>
								Отменить турнир
							</Button>
						) : null}

						{tournament.status === 'draft' || tournament.status === 'cancelled' ? (
							<Button
								size="xs"
								variant="subtle"
								color="red"
								leftSection={<Trash2 size={14} />}
								loading={busy}
								onClick={() => void handleDelete()}
							>
								Удалить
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

				<Tabs defaultValue={tournament.status === 'running' ? 'bracket' : 'invites'}>
					<Tabs.List mb="md">
						<Tabs.Tab value="invites">
							Приглашения и доступ
							{tournament.visibility === 'closed' ? (
								<Badge size="xs" color="brand" variant="light" ml={6} radius="xs">
									Закрытый
								</Badge>
							) : null}
						</Tabs.Tab>
						<Tabs.Tab value="participants">
							Участники и посев ({tournament.participantsCount})
						</Tabs.Tab>
						<Tabs.Tab value="bracket">Сетка, расписание и судейство</Tabs.Tab>
						<Tabs.Tab value="settings">Настройки и правила</Tabs.Tab>
					</Tabs.List>

					<Tabs.Panel value="invites">
						<InvitePlayersPanel tournament={tournament} onUpdated={(next) => applyUpdated(next)} />
					</Tabs.Panel>

					<Tabs.Panel value="participants">
						<FiligreePlaque padded>
							<Stack gap="md">
								<Group justify="space-between" wrap="wrap">
									<Text
										fw={700}
										style={{
											fontFamily: 'var(--font-display, Georgia, serif)',
											fontSize: '1.3rem',
										}}
									>
										Список участников ({tournament.participantsCount} / {tournament.maxParticipants}
										)
									</Text>
									{canEditRoster && tournament.participants.length > 0 ? (
										<Button
											size="xs"
											color="brand"
											loading={busy}
											onClick={() => void handleSaveSeeds()}
										>
											Сохранить ручной посев
										</Button>
									) : null}
								</Group>

								{tournament.participants.length === 0 ? (
									<Text size="sm" c="var(--app-text-muted)">
										Участников пока нет. Добавьте их через вкладку «Приглашения и доступ» или
										откройте набор.
									</Text>
								) : (
									<Table.ScrollContainer minWidth={520}>
										<Table striped withTableBorder>
											<Table.Thead>
												<Table.Tr>
													<Table.Th w={110}>Посев</Table.Th>
													<Table.Th>Игрок</Table.Th>
													<Table.Th>ПТС</Table.Th>
													<Table.Th ta="right">Действия</Table.Th>
												</Table.Tr>
											</Table.Thead>
											<Table.Tbody>
												{tournament.participants.map((item, idx) => (
													<Table.Tr key={item.id}>
														<Table.Td>
															{canEditRoster ? (
																<NumberInput
																	size="xs"
																	min={1}
																	max={64}
																	value={seedDraft[item.player.id] ?? idx + 1}
																	onChange={(val) =>
																		setSeedDraft((prev) => ({
																			...prev,
																			[item.player.id]: Number(val) || 1,
																		}))
																	}
																/>
															) : (
																<span>#{item.seed ?? idx + 1}</span>
															)}
														</Table.Td>
														<Table.Td>
															<PlayerIdentity
																name={item.player.displayName}
																avatarUrl={item.player.avatarUrl}
																size={26}
															/>
														</Table.Td>
														<Table.Td>{item.player.pts}</Table.Td>
														<Table.Td ta="right">
															{canEditRoster ? (
																<Button
																	size="compact-xs"
																	variant="subtle"
																	color="red"
																	leftSection={<UserMinus size={13} />}
																	disabled={busy}
																	onClick={() =>
																		void runAction(
																			() =>
																				removeTournamentParticipant(tournament.id, item.player.id),
																			'Участник удалён.',
																		)
																	}
																>
																	Снять
																</Button>
															) : item.finalPlacement ? (
																<Badge color="brand" radius="xs">
																	{item.finalPlacement} место
																</Badge>
															) : null}
														</Table.Td>
													</Table.Tr>
												))}
											</Table.Tbody>
										</Table>
									</Table.ScrollContainer>
								)}
							</Stack>
						</FiligreePlaque>
					</Tabs.Panel>

					<Tabs.Panel value="bracket">
						<Stack gap="lg">
							{tournament.rounds.length > 0 ? (
								<FiligreePlaque padded>
									<Stack gap="md">
										<Text
											fw={700}
											style={{
												fontFamily: 'var(--font-display, Georgia, serif)',
												fontSize: '1.3rem',
											}}
										>
											Расписание раундов
										</Text>
										<Table.ScrollContainer minWidth={580}>
											<Table striped withTableBorder>
												<Table.Thead>
													<Table.Tr>
														<Table.Th>Раунд</Table.Th>
														<Table.Th>Время начала раунда</Table.Th>
														<Table.Th w={140}>Серия</Table.Th>
														<Table.Th ta="right">Сохранить</Table.Th>
													</Table.Tr>
												</Table.Thead>
												<Table.Tbody>
													{tournament.rounds.map((round) => {
														const draft = roundDraft[round.id] ?? {
															scheduledAt: '',
															bestOf: String(round.bestOf),
														};
														return (
															<Table.Tr key={round.id}>
																<Table.Td fw={600}>{round.name}</Table.Td>
																<Table.Td>
																	<TextInput
																		size="xs"
																		type="datetime-local"
																		value={draft.scheduledAt}
																		onChange={(event) => {
																			const val = event.currentTarget.value;
																			setRoundDraft((prev) => ({
																				...prev,
																				[round.id]: { ...draft, scheduledAt: val },
																			}));
																		}}
																	/>
																</Table.Td>
																<Table.Td>
																	<Select
																		size="xs"
																		value={draft.bestOf}
																		onChange={(val) =>
																			setRoundDraft((prev) => ({
																				...prev,
																				[round.id]: { ...draft, bestOf: val ?? '1' },
																			}))
																		}
																		data={[
																			{ value: '1', label: 'Bo1' },
																			{ value: '3', label: 'Bo3' },
																			{ value: '5', label: 'Bo5' },
																		]}
																	/>
																</Table.Td>
																<Table.Td ta="right">
																	<Button
																		size="compact-xs"
																		variant="light"
																		color="brand"
																		loading={busy}
																		onClick={() => void handleSaveRound(round)}
																	>
																		Сохранить
																	</Button>
																</Table.Td>
															</Table.Tr>
														);
													})}
												</Table.Tbody>
											</Table>
										</Table.ScrollContainer>
									</Stack>
								</FiligreePlaque>
							) : null}

							<FiligreePlaque padded>
								<TournamentBracket
									tournament={tournament}
									currentPlayerId={player?.id ?? null}
									isStaff
									onOpenRefereeModal={openReferee}
								/>
							</FiligreePlaque>
						</Stack>
					</Tabs.Panel>

					<Tabs.Panel value="settings">
						<AdminTournamentForm
							initial={tournament}
							submitLabel="Сохранить изменения"
							busy={busy}
							error={error}
							onSubmit={(payload) => void handleSaveSettings(payload)}
						/>
					</Tabs.Panel>
				</Tabs>

				<Modal
					opened={Boolean(refereeMatch)}
					onClose={() => setRefereeMatch(null)}
					title="Расписание и судейство пары"
					centered
				>
					{refereeMatch ? (
						<Stack gap="md">
							<Text size="sm" fw={600}>
								{refereeMatch.player1?.displayName ?? 'Ожидание'} vs{' '}
								{refereeMatch.player2?.displayName ?? 'Ожидание'} (счёт {refereeMatch.player1Score}:
								{refereeMatch.player2Score})
							</Text>

							<Stack gap="xs">
								<TextInput
									type="datetime-local"
									label="Индивидуальное время боя"
									value={matchScheduledInput}
									onChange={(event) => setMatchScheduledInput(event.currentTarget.value)}
								/>
								<Button
									size="xs"
									variant="light"
									color="brand"
									leftSection={<CalendarClock size={14} />}
									loading={busy}
									onClick={() =>
										void handleRefereeUpdate(
											{ scheduledAt: datetimeLocalToIso(matchScheduledInput) },
											'Время боя обновлено.',
										)
									}
								>
									Сохранить время пары
								</Button>
							</Stack>

							{refereeMatch.player1 &&
							refereeMatch.player2 &&
							refereeMatch.status !== 'finished' &&
							refereeMatch.status !== 'bye' ? (
								<>
									<Group gap="xs" wrap="wrap">
										{refereeMatch.status !== 'in_progress' ? (
											<Button
												size="xs"
												color="brand"
												leftSection={<Play size={14} />}
												loading={busy}
												onClick={() =>
													void handleRefereeUpdate(
														{ forceStart: true },
														'Бой пары запущен принудительно.',
													)
												}
											>
												Запустить бой сейчас
											</Button>
										) : (
											<Button
												size="xs"
												variant="outline"
												color="yellow"
												leftSection={<RotateCcw size={14} />}
												loading={busy}
												onClick={() =>
													void handleRefereeUpdate(
														{ resetActiveGame: true },
														'Активная партия сброшена — пара готова к перезапуску.',
													)
												}
											>
												Сбросить зависший бой
											</Button>
										)}
									</Group>

									<Stack
										gap="xs"
										pt="sm"
										style={{ borderTop: '1px solid rgba(214, 180, 108, 0.2)' }}
									>
										<Text size="sm" fw={600}>
											Техническая победа (Walkover)
										</Text>
										<Select
											label="Кому засчитать победу"
											placeholder="Выберите победителя…"
											value={walkoverWinnerId}
											onChange={setWalkoverWinnerId}
											data={[
												{
													value: refereeMatch.player1.id,
													label: refereeMatch.player1.displayName,
												},
												{
													value: refereeMatch.player2.id,
													label: refereeMatch.player2.displayName,
												},
											]}
										/>
										<TextInput
											label="Причина / комментарий судьи"
											placeholder="Например: Неявка соперника в окно явки"
											value={walkoverNote}
											onChange={(event) => setWalkoverNote(event.currentTarget.value)}
										/>
										<Button
											size="xs"
											color="red"
											leftSection={<Gavel size={14} />}
											disabled={!walkoverWinnerId}
											loading={busy}
											onClick={() =>
												walkoverWinnerId &&
												void handleRefereeUpdate(
													{
														walkoverWinnerId,
														walkoverNote: walkoverNote.trim() || 'Техническая победа',
													},
													'Техническая победа засчитана, сетка обновлена.',
												)
											}
										>
											Присудить тех. победу
										</Button>
									</Stack>
								</>
							) : null}
						</Stack>
					) : null}
				</Modal>
			</Stack>
		</PageFrame>
	);
};
