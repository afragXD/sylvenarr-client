import {
	Badge,
	Button,
	Group,
	SegmentedControl,
	Stack,
	Tabs,
	Text,
	TextInput,
} from '@mantine/core';
import { Link, useNavigate } from '@tanstack/react-router';
import { useUnit } from 'effector-react';
import { Calendar, Globe, KeyRound, Lock, Plus, Trophy, Users } from 'lucide-react';
import { useEffect, useState } from 'react';

import { formatRulesSummary } from '@/entities/match';
import { $player } from '@/entities/player';
import {
	$myTournamentInvites,
	$pendingTournamentInvitesCount,
	fetchTournaments,
	formatTournamentDateTime,
	joinTournamentByCode,
	myInvitesRequested,
	TOURNAMENT_STATUS_LABELS,
	TOURNAMENT_VISIBILITY_LABELS,
	type TournamentSummary,
} from '@/entities/tournament';
import { LiveMatchesPanel } from '@/features/live-matches';
import { MyInvitesList } from '@/features/tournament-invites';
import { ApiError } from '@/shared/api/http';
import { isStaffRole } from '@/shared/lib/staffRole';
import { getSceneUrl, resolveStaticUrl } from '@/shared/lib/staticUrl';
import { FiligreePlaque } from '@/shared/ui/Filigree';
import { OrnateLink } from '@/shared/ui/OrnateButton';
import { PageFrame } from '@/shared/ui/PageFrame';

import styles from './Tournaments.module.css';

type FilterTab = 'active' | 'finished' | 'invites';
type VisibilityFilter = 'all' | 'open' | 'closed';

/**
 * Турнирный зал (/tournaments): открытые и закрытые турниры, вход по коду, приглашения и живые бои.
 */
export const TournamentsPage = () => {
	const navigate = useNavigate();
	const player = useUnit($player);
	const myInvites = useUnit($myTournamentInvites);
	const pendingCount = useUnit($pendingTournamentInvitesCount);
	const isStaff = isStaffRole(player?.role);

	const [tab, setTab] = useState<FilterTab>('active');
	const [visFilter, setVisFilter] = useState<VisibilityFilter>('all');
	const [tournaments, setTournaments] = useState<TournamentSummary[]>([]);
	const [loading, setLoading] = useState(true);
	const [inviteCode, setInviteCode] = useState('');
	const [joinBusy, setJoinBusy] = useState(false);
	const [joinError, setJoinError] = useState<string | null>(null);

	useEffect(() => {
		let alive = true;
		setLoading(true);
		void fetchTournaments({ includeDrafts: isStaff })
			.then((list) => {
				if (alive) {
					setTournaments(list);
				}
			})
			.catch(() => {
				if (alive) {
					setTournaments([]);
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
	}, [isStaff]);

	useEffect(() => {
		if (player) {
			myInvitesRequested();
		}
	}, [player]);

	const handleJoinByCode = async () => {
		const clean = inviteCode.trim().toUpperCase();
		if (!clean || joinBusy) {
			return;
		}
		if (!player) {
			void navigate({ to: '/tournaments/join/$inviteCode', params: { inviteCode: clean } });
			return;
		}
		setJoinBusy(true);
		setJoinError(null);
		try {
			const joined = await joinTournamentByCode(clean);
			setInviteCode('');
			void navigate({ to: '/tournaments/$slug', params: { slug: joined.slug } });
		} catch (err) {
			setJoinError(err instanceof ApiError ? err.message : 'Не удалось вступить по коду');
		} finally {
			setJoinBusy(false);
		}
	};

	const filtered = tournaments.filter((item) => {
		if (visFilter !== 'all' && item.visibility !== visFilter) {
			return false;
		}
		if (tab === 'active') {
			return item.status === 'registration' || item.status === 'running' || item.status === 'draft';
		}
		if (tab === 'finished') {
			return item.status === 'finished' || item.status === 'cancelled';
		}
		return true;
	});

	return (
		<PageFrame
			width="wide"
			eyebrow="Арена чемпионов"
			title="Турниры Сильвенарра"
			lead="Официальные открытые и закрытые состязания с турнирной сеткой, расписанием раундов, особыми правилами и прямыми трансляциями."
			scene={getSceneUrl('larian-colosseum.webp')}
		>
			<Stack gap="xl">
				<Group justify="space-between" align="flex-end" wrap="wrap" gap="md">
					<div style={{ flex: 1, minWidth: 280 }}>
						<FiligreePlaque>
							<Group align="flex-end" gap="sm" wrap="wrap">
								<TextInput
									style={{ flex: 1, minWidth: 190 }}
									label="Вход в закрытый турнир по коду"
									placeholder="Например: K7M4P9Q2"
									leftSection={<KeyRound size={15} aria-hidden />}
									value={inviteCode}
									onChange={(event) => {
										setInviteCode(event.currentTarget.value.toUpperCase());
										setJoinError(null);
									}}
								/>
								<Button
									color="brand"
									loading={joinBusy}
									disabled={inviteCode.trim().length < 4}
									onClick={() => void handleJoinByCode()}
								>
									Присоединиться
								</Button>
							</Group>
							{joinError ? (
								<Text size="xs" c="red" mt={6} role="alert">
									{joinError}
								</Text>
							) : null}
						</FiligreePlaque>
					</div>

					{isStaff ? (
						<Group gap="sm">
							<Button component={Link} to="/admin/tournaments" variant="light" color="brand">
								Кабинет турниров
							</Button>
							<OrnateLink to="/admin/tournaments/new" variant="crimson" size="sm">
								<Plus size={15} aria-hidden />
								<span>Создать турнир</span>
							</OrnateLink>
						</Group>
					) : null}
				</Group>

				<Tabs value={tab} onChange={(value) => setTab((value as FilterTab) ?? 'active')}>
					<Group justify="space-between" align="center" wrap="wrap" gap="md" mb="md">
						<Tabs.List>
							<Tabs.Tab value="active" leftSection={<Trophy size={15} aria-hidden />}>
								Активные и набор
							</Tabs.Tab>
							<Tabs.Tab value="finished">Завершённые</Tabs.Tab>
							{player ? (
								<Tabs.Tab value="invites">
									Мои приглашения
									{pendingCount > 0 ? (
										<Badge size="xs" color="red" variant="filled" ml={6} radius="xs">
											{pendingCount}
										</Badge>
									) : null}
								</Tabs.Tab>
							) : null}
						</Tabs.List>

						{tab !== 'invites' ? (
							<SegmentedControl
								size="xs"
								value={visFilter}
								onChange={(value) => setVisFilter(value as VisibilityFilter)}
								data={[
									{ value: 'all', label: 'Все' },
									{ value: 'open', label: 'Открытые' },
									{ value: 'closed', label: 'Закрытые' },
								]}
							/>
						) : null}
					</Group>

					<Tabs.Panel value="invites">
						<MyInvitesList
							invites={myInvites}
							onAccepted={(slug) => void navigate({ to: '/tournaments/$slug', params: { slug } })}
						/>
					</Tabs.Panel>

					<Tabs.Panel value={tab === 'invites' ? 'active' : tab}>
						{loading ? (
							<Text c="var(--app-text-muted)">Загрузка турниров…</Text>
						) : filtered.length === 0 ? (
							<FiligreePlaque>
								<Text size="sm" c="var(--app-text-muted)">
									В этой категории пока нет турниров.
								</Text>
							</FiligreePlaque>
						) : (
							<div className={styles.cardsGrid}>
								{filtered.map((item) => {
									const coverSrc = resolveStaticUrl(item.coverUrl) ?? item.coverUrl ?? null;
									return (
										<FiligreePlaque key={item.id}>
											<Link
												to="/tournaments/$slug"
												params={{ slug: item.slug }}
												className={styles.cardLink}
											>
												<div className={styles.cardInner}>
													{coverSrc ? <img src={coverSrc} alt="" className={styles.cover} /> : null}
													<Group justify="space-between" gap="xs" wrap="wrap">
														<Group gap={6}>
															<Badge
																size="xs"
																radius="xs"
																variant="filled"
																color={
																	item.status === 'running'
																		? 'red'
																		: item.status === 'registration'
																			? 'brand'
																			: item.status === 'finished'
																				? 'teal'
																				: 'gray'
																}
															>
																{TOURNAMENT_STATUS_LABELS[item.status]}
															</Badge>
															<Badge
																size="xs"
																radius="xs"
																variant="light"
																color={item.visibility === 'closed' ? 'yellow' : 'gray'}
																leftSection={
																	item.visibility === 'closed' ? (
																		<Lock size={11} aria-hidden />
																	) : (
																		<Globe size={11} aria-hidden />
																	)
																}
															>
																{TOURNAMENT_VISIBILITY_LABELS[item.visibility]}
															</Badge>
														</Group>
														{item.isRegistered ? (
															<Badge size="xs" radius="xs" variant="light" color="teal">
																Вы участвуете
															</Badge>
														) : item.myInviteStatus === 'pending' ? (
															<Badge size="xs" radius="xs" variant="filled" color="yellow">
																Есть приглашение
															</Badge>
														) : null}
													</Group>

													<Text
														fw={700}
														style={{
															fontFamily: 'var(--font-display, serif)',
															fontSize: '1.3rem',
															lineHeight: 1.15,
														}}
													>
														{item.title}
													</Text>

													{item.description ? (
														<Text size="sm" c="var(--app-text-muted)" lineClamp={2}>
															{item.description}
														</Text>
													) : null}

													<div className={styles.metaRow}>
														<Group gap={5} wrap="nowrap">
															<Calendar size={14} aria-hidden />
															<span>{formatTournamentDateTime(item.startsAt)}</span>
														</Group>
														<Group gap={5} wrap="nowrap">
															<Users size={14} aria-hidden />
															<span>
																{item.participantsCount} / {item.maxParticipants}
															</span>
														</Group>
														<span>
															Bo{item.bestOf} / Финал Bo{item.finalBestOf}
														</span>
													</div>

													<Text size="xs" c="var(--app-text-muted)" lineClamp={1}>
														{formatRulesSummary(item.rules)}
													</Text>

													{item.winner ? (
														<Group gap={6} mt="auto">
															<Trophy size={14} color="var(--gold-ink, #d6b46c)" aria-hidden />
															<Text size="xs" fw={600} c="var(--gold-ink, #d6b46c)">
																Чемпион: {item.winner.displayName}
															</Text>
														</Group>
													) : null}
												</div>
											</Link>
										</FiligreePlaque>
									);
								})}
							</div>
						)}
					</Tabs.Panel>
				</Tabs>

				<LiveMatchesPanel onlyTournament title="Идут турнирные бои прямо сейчас" />
			</Stack>
		</PageFrame>
	);
};
