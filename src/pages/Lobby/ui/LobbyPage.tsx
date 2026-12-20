import {
	Anchor,
	Badge,
	Button,
	Group,
	SegmentedControl,
	Select,
	Stack,
	Tabs,
	Text,
	TextInput,
} from '@mantine/core';
import { Link, useNavigate } from '@tanstack/react-router';
import { useUnit } from 'effector-react';
import { Bot, Eye, KeyRound, Swords } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
	BOT_DIFFICULTIES,
	type BotDifficulty,
	createBotMatch,
	createMatch,
	fetchLiveMatches,
	joinMatch,
	loadLobbyRulesPrefs,
	type MatchRules,
	saveLobbyRulesPrefs,
	validateMatchRules,
} from '@/entities/match';
import { $player, $sessionChecked } from '@/entities/player';
import { fetchPresets, type SquadPreset } from '@/entities/presets';
import { LiveMatchesPanel } from '@/features/live-matches';
import { ApiError } from '@/shared/api/http';
import { setPendingLobbyDraftPresetId } from '@/shared/lib/lobbyDraftPreset';
import { getSceneUrl } from '@/shared/lib/staticUrl';
import { FiligreePlaque } from '@/shared/ui/Filigree';
import { OrnateButton } from '@/shared/ui/OrnateButton';
import { PageFrame } from '@/shared/ui/PageFrame';
import { PlayerIdentity } from '@/shared/ui/PlayerAvatar';

import { type LobbyTab, Route } from '../../../routes/lobby.index';
import styles from './LobbyPage.module.css';
import { LobbyRulesForm } from './LobbyRulesForm';

type BusyAction = 'create' | 'bot' | 'join' | null;

const sanitizeInviteCode = (raw: string): string =>
	raw
		.toUpperCase()
		.replace(/[^A-Z0-9]/g, '')
		.slice(0, 6);

export const LobbyPage = () => {
	const navigate = useNavigate();
	const search = Route.useSearch();
	const player = useUnit($player);
	const sessionChecked = useUnit($sessionChecked);
	const [inviteInput, setInviteInput] = useState(() => search.code ?? '');
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState<BusyAction>(null);
	const [rules, setRules] = useState<MatchRules>(() => loadLobbyRulesPrefs());
	const [presets, setPresets] = useState<SquadPreset[]>([]);
	const [presetsLoading, setPresetsLoading] = useState(false);
	const [selectedPresetId, setSelectedPresetId] = useState<string | null>(null);
	const [botDifficulty, setBotDifficulty] = useState<BotDifficulty>('tactical');
	const [liveCount, setLiveCount] = useState<number>(0);
	const autoJoinTried = useRef(false);

	const activeTab: LobbyTab = search.tab === 'live' && !search.code ? 'live' : 'play';

	const handleTabChange = useCallback(
		(next: string | null) => {
			const target: LobbyTab = next === 'live' ? 'live' : 'play';
			void navigate({
				to: '/lobby',
				search: (prev) =>
					target === 'live' ? { tab: 'live' } : prev.code ? { code: prev.code } : {},
				replace: true,
			});
		},
		[navigate],
	);

	useEffect(() => {
		let alive = true;
		void fetchLiveMatches({ limit: 12 })
			.then((list) => {
				if (alive) {
					setLiveCount(list.length);
				}
			})
			.catch(() => {
				/* ignore */
			});
		return () => {
			alive = false;
		};
	}, []);

	useEffect(() => {
		if (!player) {
			setPresets([]);
			setSelectedPresetId(null);
			return;
		}
		let alive = true;
		setPresetsLoading(true);
		void fetchPresets({ teamSize: rules.initialTeamSize, scope: 'mine' })
			.then((list) => {
				if (!alive) {
					return;
				}
				const personal = list.filter((preset) => !preset.isGlobal);
				setPresets(personal);
				setSelectedPresetId((prev) =>
					prev && personal.some((preset) => preset.id === prev) ? prev : null,
				);
			})
			.catch(() => {
				if (alive) {
					setPresets([]);
					setSelectedPresetId(null);
				}
			})
			.finally(() => {
				if (alive) {
					setPresetsLoading(false);
				}
			});
		return () => {
			alive = false;
		};
	}, [player, rules.initialTeamSize]);

	const presetOptions = useMemo(
		() => presets.map((preset) => ({ value: preset.id, label: preset.name })),
		[presets],
	);

	const stashPresetAndNavigate = async (matchId: string) => {
		setPendingLobbyDraftPresetId(selectedPresetId);
		await navigate({ to: '/lobby/$matchId', params: { matchId } });
	};

	const handleCreate = async () => {
		if (!player || busy) {
			return;
		}
		const validated = validateMatchRules(rules);
		if (!validated.ok) {
			setError(validated.message);
			return;
		}
		setBusy('create');
		setError(null);
		try {
			const created = await createMatch(validated.rules);
			saveLobbyRulesPrefs(validated.rules);
			await stashPresetAndNavigate(created.id);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : 'Ошибка создания матча');
		} finally {
			setBusy(null);
		}
	};

	const handleCreateBot = async () => {
		if (!player || busy) {
			return;
		}
		const validated = validateMatchRules(rules);
		if (!validated.ok) {
			setError(validated.message);
			return;
		}
		setBusy('bot');
		setError(null);
		try {
			const created = await createBotMatch({
				difficulty: botDifficulty,
				rules: validated.rules,
			});
			saveLobbyRulesPrefs(validated.rules);
			await stashPresetAndNavigate(created.id);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : 'Ошибка создания боя с ботом');
		} finally {
			setBusy(null);
		}
	};

	const handleJoin = useCallback(
		async (codeOverride?: string) => {
			if (!player || busy) {
				return;
			}
			const code = sanitizeInviteCode(codeOverride ?? inviteInput);
			if (code.length === 0) {
				setError('Введите код');
				return;
			}
			setBusy('join');
			setError(null);
			try {
				const joined = await joinMatch(code);
				await setPendingLobbyDraftPresetId(selectedPresetId);
				await navigate({ to: '/lobby/$matchId', params: { matchId: joined.id } });
			} catch (err) {
				setError(err instanceof ApiError ? err.message : 'Ошибка входа в матч');
			} finally {
				setBusy(null);
			}
		},
		[busy, inviteInput, player, selectedPresetId, navigate],
	);

	useEffect(() => {
		if (!sessionChecked || !player || autoJoinTried.current || !search.code) {
			return;
		}
		autoJoinTried.current = true;
		setInviteInput(search.code);
		void handleJoin(search.code);
	}, [sessionChecked, player, search.code, handleJoin]);

	const canCreate = validateMatchRules(rules).ok;
	const selectedBotInfo =
		BOT_DIFFICULTIES.find((item) => item.value === botDifficulty) ?? BOT_DIFFICULTIES[1];
	const masterPtsEligible =
		botDifficulty === 'master' &&
		rules.rated &&
		rules.initialTeamSize >= 3 &&
		rules.bannedHeroCodes.length === 0;
	const botPtsHint =
		botDifficulty !== 'master'
			? 'Тренировочный бой — без изменения ПТС.'
			: masterPtsEligible
				? 'Рейтинговый вызов: +4 / −2 ПТС (до потолка 1650 ПТС, до 5 боёв в сутки).'
				: !rules.rated
					? 'Рейтинг отключён в правилах — бой пройдёт без изменения ПТС.'
					: rules.initialTeamSize < 3
						? 'Для ПТС против Мастера нужен отряд от 3 бойцов — бой пройдёт без ПТС.'
						: 'При наличии банов героев бой против Мастера проходит без изменения ПТС.';

	return (
		<PageFrame
			width="wide"
			eyebrow="Зал поединков"
			title={activeTab === 'live' ? 'Поединки в прямом эфире' : 'Создать комнату или войти по коду'}
			lead={
				activeTab === 'live'
					? 'Наблюдайте за текущими боями на арене и турнирными встречами в режиме зрителя.'
					: 'Настройте правила предстоящего боя и передайте шестизначный код приглашения сопернику — сразу после его подключения начнётся сбор отрядов.'
			}
			scene={getSceneUrl('larian-warhall.webp')}
		>
			<Tabs value={activeTab} onChange={handleTabChange} keepMounted={false}>
				<Tabs.List mb="lg">
					<Tabs.Tab value="play" leftSection={<Swords size={15} aria-hidden />}>
						Создать или войти
					</Tabs.Tab>
					<Tabs.Tab value="live" leftSection={<Eye size={15} aria-hidden />}>
						Идут бои сейчас
						{liveCount > 0 ? (
							<Badge size="xs" color="crimson" variant="filled" ml={6} radius="xs">
								{liveCount}
							</Badge>
						) : null}
					</Tabs.Tab>
				</Tabs.List>

				<Tabs.Panel value="play">
					{sessionChecked && !player ? (
						<FiligreePlaque tone="crimson" className={styles.guestPlaque}>
							<Stack gap="md" p="xl">
								<Text
									size="xs"
									c="var(--gold-brass)"
									tt="uppercase"
									fw={700}
									style={{ fontFamily: 'var(--font-display, serif)', letterSpacing: '0.12em' }}
								>
									Нужен вход в профиль
								</Text>
								<Text c="var(--text-vellum)" style={{ lineHeight: 1.55 }}>
									Войдите под своим именем, чтобы создавать комнаты для поединков, использовать
									сохранённые отряды и принимать вызовы по коду приглашения.
								</Text>
								<Button
									className="sylvenarr-plate-btn"
									color="brand"
									size="md"
									component={Link}
									to="/sign-in"
									search={
										{
											redirect: search.code
												? `/lobby?code=${encodeURIComponent(search.code)}`
												: '/lobby',
										} as never
									}
								>
									Войти и начать бой
								</Button>
							</Stack>
						</FiligreePlaque>
					) : null}

					{player ? (
						<div className={styles.layout}>
							<LobbyRulesForm rules={rules} onChange={setRules} />

							<FiligreePlaque tone="crimson" className={styles.actionsCard}>
								<div className={styles.actions}>
									<div className={styles.commanderBar}>
										<Text
											size="xs"
											c="var(--gold-brass)"
											tt="uppercase"
											fw={700}
											style={{ fontFamily: 'var(--font-display, serif)', letterSpacing: '0.1em' }}
										>
											Игрок
										</Text>
										<PlayerIdentity
											name={player.displayName}
											avatarUrl={player.avatarUrl}
											size={32}
										/>
									</div>

									{presetsLoading ? (
										<Text size="sm" c="var(--app-text-muted)">
											Проверяем сохранённые отряды…
										</Text>
									) : presets.length === 0 ? (
										<div className={styles.presetEmpty}>
											<Text size="sm" c="var(--text-sand)">
												На {rules.initialTeamSize} бойцов пока нет сохранённых составов.{' '}
												<Anchor component={Link} to="/profile/presets" c="brand" size="sm" fw={600}>
													Собрать готовый отряд
												</Anchor>
											</Text>
										</div>
									) : (
										<Select
											label="Готовый состав отряда"
											description="Автоматически выставит ваших героев перед началом боя"
											placeholder="Выбирать героев вручную по очереди"
											clearable
											data={presetOptions}
											value={selectedPresetId}
											onChange={setSelectedPresetId}
											disabled={busy !== null}
										/>
									)}

									<OrnateButton
										variant="crimson"
										fullWidth
										leftSection={<Swords size={16} aria-hidden="true" />}
										disabled={!canCreate || busy !== null}
										onClick={() => void handleCreate()}
									>
										{busy === 'create' ? 'Открываем комнату…' : 'Создать комнату для боя'}
									</OrnateButton>

									<div className={styles.joinDivider} />

									<Stack gap="xs" className={styles.botSection}>
										<Group gap={6} align="center" justify="space-between">
											<Group gap={6} align="center">
												<Bot size={15} color="var(--gold-bright)" aria-hidden />
												<Text
													size="sm"
													fw={700}
													style={{
														fontFamily: 'var(--font-display, serif)',
														letterSpacing: '0.04em',
													}}
												>
													Сразиться с ботом
												</Text>
											</Group>
											{masterPtsEligible ? (
												<Badge size="xs" variant="light" color="yellow" radius="xs">
													+4 / −2 ПТС
												</Badge>
											) : (
												<Badge size="xs" variant="light" color="gray" radius="xs">
													Без ПТС
												</Badge>
											)}
										</Group>
										<SegmentedControl
											fullWidth
											size="xs"
											color="brand"
											value={botDifficulty}
											onChange={(val) => setBotDifficulty(val as BotDifficulty)}
											disabled={busy !== null}
											data={BOT_DIFFICULTIES.map((item) => ({
												value: item.value,
												label: item.label,
											}))}
										/>
										<Text size="xs" c="var(--text-sand)" style={{ lineHeight: 1.4 }}>
											{selectedBotInfo?.description}
										</Text>
										<Text size="xs" c="var(--text-ash)" style={{ lineHeight: 1.4 }}>
											{botPtsHint}
										</Text>
										<Button
											className="sylvenarr-plate-btn"
											color="brand"
											fullWidth
											leftSection={<Bot size={16} aria-hidden />}
											loading={busy === 'bot'}
											disabled={!canCreate || (busy !== null && busy !== 'bot')}
											onClick={() => void handleCreateBot()}
										>
											{busy === 'bot'
												? 'Вызываем соперника…'
												: `Бой с ботом (${selectedBotInfo?.label})`}
										</Button>
									</Stack>

									<div className={styles.joinDivider} />

									<Stack gap="xs">
										<Group gap={6} align="center">
											<KeyRound size={15} color="var(--gold-bright)" />
											<Text
												size="sm"
												fw={700}
												style={{
													fontFamily: 'var(--font-display, serif)',
													letterSpacing: '0.04em',
												}}
											>
												Войти по коду приглашения
											</Text>
										</Group>
										<Group align="flex-end" gap="sm" wrap="nowrap">
											<TextInput
												label="Код приглашения"
												description="6 букв и цифр от соперника"
												value={inviteInput}
												maxLength={6}
												onChange={(event) => {
													setInviteInput(sanitizeInviteCode(event.currentTarget.value));
													if (error === 'Введите код') {
														setError(null);
													}
												}}
												placeholder="ABC123"
												style={{ flex: 1, minWidth: 0 }}
												styles={{
													input: {
														fontFamily: 'var(--font-display, serif)',
														letterSpacing: '0.16em',
														fontWeight: 700,
													},
												}}
												disabled={busy !== null}
											/>
											<Button
												className="sylvenarr-plate-btn"
												color="brand"
												loading={busy === 'join'}
												disabled={busy !== null && busy !== 'join'}
												onClick={() => void handleJoin()}
											>
												Войти
											</Button>
										</Group>
									</Stack>

									{error ? (
										<Text c="red" size="sm" role="alert">
											{error}
										</Text>
									) : null}

									<Text size="xs" c="var(--text-ash)">
										Нужен другой аккаунт?{' '}
										<Anchor component={Link} to="/sign-in" c="brand" fw={500}>
											Сменить профиль
										</Anchor>
									</Text>
								</div>
							</FiligreePlaque>
						</div>
					) : null}
				</Tabs.Panel>

				<Tabs.Panel value="live">
					<LiveMatchesPanel onCountChange={setLiveCount} />
				</Tabs.Panel>
			</Tabs>
		</PageFrame>
	);
};
