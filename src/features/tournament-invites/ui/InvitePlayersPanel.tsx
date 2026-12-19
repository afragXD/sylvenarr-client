import { Badge, Button, Group, Stack, Table, Text, TextInput } from '@mantine/core';
import { Check, Copy, RefreshCw, Search, Send, Trash2, UserPlus } from 'lucide-react';
import { useEffect, useState } from 'react';

import {
	addTournamentParticipant,
	formatTournamentDateShort,
	type PlayerSearchItem,
	regenerateTournamentInviteCode,
	revokeTournamentInvite,
	searchPlayersForInvite,
	sendTournamentInvites,
	TOURNAMENT_INVITE_STATUS_LABELS,
	type TournamentDetail,
} from '@/entities/tournament';
import { ApiError } from '@/shared/api/http';
import { FiligreePlaque } from '@/shared/ui/Filigree';
import { PlayerIdentity } from '@/shared/ui/PlayerAvatar';

type InvitePlayersPanelProps = {
	tournament: TournamentDetail;
	onUpdated: (next: TournamentDetail) => void;
};

/**
 * Админская панель приглашений: поиск игроков по нику, отправка/отзыв и инвайт-код закрытого турнира.
 */
export const InvitePlayersPanel = ({ tournament, onUpdated }: InvitePlayersPanelProps) => {
	const [query, setQuery] = useState('');
	const [results, setResults] = useState<PlayerSearchItem[]>([]);
	const [searching, setSearching] = useState(false);
	const [selectedIds, setSelectedIds] = useState<string[]>([]);
	const [message, setMessage] = useState('');
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [copiedKind, setCopiedKind] = useState<'code' | 'link' | null>(null);

	const canModify = tournament.status === 'draft' || tournament.status === 'registration';
	const participantIds = new Set(tournament.participants.map((item) => item.player.id));

	useEffect(() => {
		let alive = true;
		const timer = window.setTimeout(() => {
			setSearching(true);
			void searchPlayersForInvite(query, 15)
				.then((list) => {
					if (alive) {
						setResults(list);
					}
				})
				.catch(() => {
					if (alive) {
						setResults([]);
					}
				})
				.finally(() => {
					if (alive) {
						setSearching(false);
					}
				});
		}, 250);
		return () => {
			alive = false;
			window.clearTimeout(timer);
		};
	}, [query]);

	const handleToggleSelect = (playerId: string) => {
		setSelectedIds((prev) =>
			prev.includes(playerId) ? prev.filter((id) => id !== playerId) : [...prev, playerId],
		);
	};

	const handleSendInvites = async () => {
		if (selectedIds.length === 0 || busy) {
			return;
		}
		setBusy(true);
		setError(null);
		try {
			const next = await sendTournamentInvites({
				tournamentId: tournament.id,
				playerIds: selectedIds,
				message: message.trim() || null,
			});
			setSelectedIds([]);
			setMessage('');
			onUpdated(next);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : 'Не удалось отправить приглашения');
		} finally {
			setBusy(false);
		}
	};

	const handleDirectAdd = async (playerId: string) => {
		if (busy) {
			return;
		}
		setBusy(true);
		setError(null);
		try {
			const next = await addTournamentParticipant(tournament.id, playerId);
			onUpdated(next);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : 'Не удалось добавить игрока');
		} finally {
			setBusy(false);
		}
	};

	const handleRevoke = async (inviteId: string) => {
		if (busy) {
			return;
		}
		setBusy(true);
		setError(null);
		try {
			const next = await revokeTournamentInvite(tournament.id, inviteId);
			onUpdated(next);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : 'Не удалось отозвать приглашение');
		} finally {
			setBusy(false);
		}
	};

	const handleRegenerateCode = async () => {
		if (busy) {
			return;
		}
		setBusy(true);
		setError(null);
		try {
			const next = await regenerateTournamentInviteCode(tournament.id);
			onUpdated(next);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : 'Не удалось обновить код');
		} finally {
			setBusy(false);
		}
	};

	const inviteLink =
		tournament.inviteCode && typeof window !== 'undefined'
			? `${window.location.origin}/tournaments/join/${tournament.inviteCode}`
			: '';

	const handleCopy = async (kind: 'code' | 'link', text: string) => {
		if (!text) {
			return;
		}
		try {
			await navigator.clipboard.writeText(text);
			setCopiedKind(kind);
			window.setTimeout(() => setCopiedKind(null), 1800);
		} catch {
			/* ignore clipboard errors */
		}
	};

	return (
		<Stack gap="lg">
			{tournament.visibility === 'closed' && tournament.inviteCode ? (
				<FiligreePlaque padded>
					<Stack gap="sm">
						<Text
							fw={700}
							style={{ fontFamily: 'var(--font-display, Georgia, serif)', fontSize: '1.3rem' }}
						>
							Инвайт-код и ссылка закрытого турнира
						</Text>
						<Text size="sm" c="var(--app-text-muted)">
							Любой игрок с этим кодом или ссылкой сможет вступить в турнир, пока открыт набор.
						</Text>
						<Group gap="sm" wrap="wrap" align="center">
							<Badge
								size="lg"
								radius="xs"
								variant="light"
								color="brand"
								style={{ fontFamily: 'var(--font-mono, monospace)', letterSpacing: '0.1em' }}
							>
								{tournament.inviteCode}
							</Badge>
							<Button
								size="xs"
								variant="light"
								color="brand"
								leftSection={copiedKind === 'code' ? <Check size={14} /> : <Copy size={14} />}
								onClick={() => void handleCopy('code', tournament.inviteCode ?? '')}
							>
								{copiedKind === 'code' ? 'Код скопирован' : 'Копировать код'}
							</Button>
							<Button
								size="xs"
								variant="light"
								color="brand"
								leftSection={copiedKind === 'link' ? <Check size={14} /> : <Copy size={14} />}
								onClick={() => void handleCopy('link', inviteLink)}
							>
								{copiedKind === 'link' ? 'Ссылка скопирована' : 'Копировать ссылку'}
							</Button>
							<Button
								size="xs"
								variant="subtle"
								color="brand"
								leftSection={<RefreshCw size={14} />}
								loading={busy}
								onClick={() => void handleRegenerateCode()}
							>
								Перегенерировать
							</Button>
						</Group>
					</Stack>
				</FiligreePlaque>
			) : null}

			{canModify ? (
				<FiligreePlaque padded>
					<Stack gap="md">
						<Text
							fw={700}
							style={{ fontFamily: 'var(--font-display, Georgia, serif)', fontSize: '1.3rem' }}
						>
							Пригласить игроков по нику
						</Text>
						{error ? (
							<Text size="sm" c="red" role="alert">
								{error}
							</Text>
						) : null}
						<Group align="flex-end" gap="sm" wrap="wrap">
							<TextInput
								style={{ flex: 1, minWidth: 220 }}
								label="Поиск игрока"
								placeholder="Введите никнейм…"
								leftSection={<Search size={15} aria-hidden />}
								value={query}
								onChange={(event) => setQuery(event.currentTarget.value)}
							/>
							<TextInput
								style={{ flex: 1, minWidth: 220 }}
								label="Комментарий к приглашению (необязательно)"
								placeholder="Например: Ждём на финальном кубке!"
								value={message}
								onChange={(event) => setMessage(event.currentTarget.value)}
							/>
							<Button
								color="brand"
								leftSection={<Send size={15} aria-hidden />}
								disabled={selectedIds.length === 0}
								loading={busy}
								onClick={() => void handleSendInvites()}
							>
								Отправить ({selectedIds.length})
							</Button>
						</Group>

						{searching ? (
							<Text size="xs" c="var(--app-text-muted)">
								Поиск…
							</Text>
						) : results.length === 0 ? (
							<Text size="xs" c="var(--app-text-muted)">
								Игроки не найдены
							</Text>
						) : (
							<Table.ScrollContainer minWidth={500}>
								<Table striped highlightOnHover withTableBorder>
									<Table.Thead>
										<Table.Tr>
											<Table.Th>Игрок</Table.Th>
											<Table.Th>ПТС</Table.Th>
											<Table.Th ta="right">Действия</Table.Th>
										</Table.Tr>
									</Table.Thead>
									<Table.Tbody>
										{results.map((item) => {
											const isMember = participantIds.has(item.id);
											const isSelected = selectedIds.includes(item.id);
											return (
												<Table.Tr key={item.id}>
													<Table.Td>
														<PlayerIdentity
															name={item.displayName}
															avatarUrl={item.avatarUrl}
															size={26}
														/>
													</Table.Td>
													<Table.Td>{item.pts}</Table.Td>
													<Table.Td>
														<Group justify="flex-end" gap="xs">
															{isMember ? (
																<Badge color="moss" variant="light" radius="xs">
																	Уже участвует
																</Badge>
															) : (
																<>
																	<Button
																		size="compact-xs"
																		variant={isSelected ? 'filled' : 'light'}
																		color="brand"
																		onClick={() => handleToggleSelect(item.id)}
																	>
																		{isSelected ? 'Выбран' : 'В приглашение'}
																	</Button>
																	<Button
																		size="compact-xs"
																		variant="subtle"
																		color="gray"
																		leftSection={<UserPlus size={13} />}
																		disabled={busy}
																		onClick={() => void handleDirectAdd(item.id)}
																	>
																		Добавить сразу
																	</Button>
																</>
															)}
														</Group>
													</Table.Td>
												</Table.Tr>
											);
										})}
									</Table.Tbody>
								</Table>
							</Table.ScrollContainer>
						)}
					</Stack>
				</FiligreePlaque>
			) : null}

			<FiligreePlaque padded>
				<Stack gap="sm">
					<Text
						fw={700}
						style={{ fontFamily: 'var(--font-display, Georgia, serif)', fontSize: '1.3rem' }}
					>
						Отправленные приглашения ({tournament.invites.length})
					</Text>
					{tournament.invites.length === 0 ? (
						<Text size="sm" c="var(--app-text-muted)">
							Персональные приглашения ещё не отправлялись.
						</Text>
					) : (
						<Table.ScrollContainer minWidth={560}>
							<Table striped withTableBorder>
								<Table.Thead>
									<Table.Tr>
										<Table.Th>Игрок</Table.Th>
										<Table.Th>Статус</Table.Th>
										<Table.Th>Заметка</Table.Th>
										<Table.Th>Отправлено</Table.Th>
										<Table.Th ta="right">Действие</Table.Th>
									</Table.Tr>
								</Table.Thead>
								<Table.Tbody>
									{tournament.invites.map((inv) => (
										<Table.Tr key={inv.id}>
											<Table.Td>
												<PlayerIdentity
													name={inv.player.displayName}
													avatarUrl={inv.player.avatarUrl}
													size={24}
												/>
											</Table.Td>
											<Table.Td>
												<Badge
													size="sm"
													radius="xs"
													variant="light"
													color={
														inv.status === 'accepted'
															? 'moss'
															: inv.status === 'pending'
																? 'brand'
																: 'dark'
													}
												>
													{TOURNAMENT_INVITE_STATUS_LABELS[inv.status]}
												</Badge>
											</Table.Td>
											<Table.Td>
												<Text size="xs" c="var(--app-text-muted)" lineClamp={1}>
													{inv.message ?? '—'}
												</Text>
											</Table.Td>
											<Table.Td>
												<Text size="xs" c="var(--app-text-muted)">
													{formatTournamentDateShort(inv.createdAt)}
												</Text>
											</Table.Td>
											<Table.Td>
												<Group justify="flex-end">
													{inv.status === 'pending' ? (
														<Button
															size="compact-xs"
															variant="subtle"
															color="red"
															leftSection={<Trash2 size={13} />}
															disabled={busy}
															onClick={() => void handleRevoke(inv.id)}
														>
															Отозвать
														</Button>
													) : null}
												</Group>
											</Table.Td>
										</Table.Tr>
									))}
								</Table.Tbody>
							</Table>
						</Table.ScrollContainer>
					)}
				</Stack>
			</FiligreePlaque>
		</Stack>
	);
};
