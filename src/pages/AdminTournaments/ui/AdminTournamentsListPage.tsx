import { Anchor, Badge, Button, Group, Stack, Table, Text } from '@mantine/core';
import { Link } from '@tanstack/react-router';
import { useUnit } from 'effector-react';
import { Globe, Lock, Plus, Settings } from 'lucide-react';
import { useEffect, useState } from 'react';

import { $player, $sessionChecked } from '@/entities/player';
import {
	fetchTournaments,
	formatTournamentDateTime,
	TOURNAMENT_STATUS_LABELS,
	TOURNAMENT_VISIBILITY_LABELS,
	type TournamentSummary,
} from '@/entities/tournament';
import { isStaffRole } from '@/shared/lib/staffRole';
import { getSceneUrl } from '@/shared/lib/staticUrl';
import { FiligreePlaque } from '@/shared/ui/Filigree';
import { OrnateLink } from '@/shared/ui/OrnateButton';
import { PageFrame } from '@/shared/ui/PageFrame';

/**
 * Список турниров в кабинете организатора (/admin/tournaments).
 */
export const AdminTournamentsListPage = () => {
	const player = useUnit($player);
	const sessionChecked = useUnit($sessionChecked);
	const isStaff = isStaffRole(player?.role);
	const [items, setItems] = useState<TournamentSummary[]>([]);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		if (!sessionChecked || !isStaff) {
			return;
		}
		let alive = true;
		setLoading(true);
		void fetchTournaments({ includeDrafts: true })
			.then((list) => {
				if (alive) {
					setItems(list);
				}
			})
			.catch(() => {
				if (alive) {
					setItems([]);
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
	}, [isStaff, sessionChecked]);

	if (!sessionChecked) {
		return (
			<PageFrame width="wide" eyebrow="Кабинет организатора" title="Турниры">
				<Text c="var(--app-text-muted)">Проверка прав…</Text>
			</PageFrame>
		);
	}

	if (!isStaff) {
		return (
			<PageFrame width="wide" eyebrow="Кабинет организатора" title="Недостаточно прав">
				<Stack gap="md">
					<Text c="red">Управление турнирами доступно только администраторам и креаторам.</Text>
					<Anchor component={Link} to="/tournaments" c="brand">
						← Перейти к публичным турнирам
					</Anchor>
				</Stack>
			</PageFrame>
		);
	}

	return (
		<PageFrame
			width="wide"
			eyebrow="Кабинет организатора"
			title="Управление турнирами"
			lead="Создавайте открытые и закрытые турниры, управляйте приглашениями, сеткой, расписанием и судейством."
			scene={getSceneUrl('larian-colosseum.webp')}
		>
			<Stack gap="lg">
				<Group justify="space-between" wrap="wrap">
					<Anchor component={Link} to="/tournaments" c="brand" fw={600} size="sm">
						← К публичному залу турниров
					</Anchor>
					<OrnateLink to="/admin/tournaments/new" variant="crimson" size="sm">
						<Plus size={15} aria-hidden />
						<span>Создать турнир</span>
					</OrnateLink>
				</Group>

				<FiligreePlaque padded>
					{loading ? (
						<Text c="var(--app-text-muted)">Загрузка…</Text>
					) : items.length === 0 ? (
						<Text size="sm" c="var(--app-text-muted)">
							Турниры ещё не созданы. Нажмите «Создать турнир», чтобы открыть первый сезон.
						</Text>
					) : (
						<Table.ScrollContainer minWidth={640}>
							<Table striped highlightOnHover withTableBorder>
								<Table.Thead>
									<Table.Tr>
										<Table.Th>Название</Table.Th>
										<Table.Th>Доступ</Table.Th>
										<Table.Th>Статус</Table.Th>
										<Table.Th>Участники</Table.Th>
										<Table.Th>Старт</Table.Th>
										<Table.Th ta="right">Действия</Table.Th>
									</Table.Tr>
								</Table.Thead>
								<Table.Tbody>
									{items.map((item) => (
										<Table.Tr key={item.id}>
											<Table.Td>
												<Text fw={600} size="sm">
													{item.title}
												</Text>
												<Text size="xs" c="var(--app-text-muted)">
													/{item.slug}
												</Text>
											</Table.Td>
											<Table.Td>
												<Badge
													size="xs"
													radius="xs"
													variant="light"
													color={item.visibility === 'closed' ? 'brand' : 'dark'}
													leftSection={
														item.visibility === 'closed' ? <Lock size={11} /> : <Globe size={11} />
													}
												>
													{TOURNAMENT_VISIBILITY_LABELS[item.visibility]}
												</Badge>
											</Table.Td>
											<Table.Td>
												<Badge
													size="xs"
													radius="xs"
													variant="light"
													color={
														item.status === 'running'
															? 'crimson'
															: item.status === 'finished'
																? 'moss'
																: 'brand'
													}
												>
													{TOURNAMENT_STATUS_LABELS[item.status]}
												</Badge>
											</Table.Td>
											<Table.Td style={{ fontVariantNumeric: 'tabular-nums' }}>
												{item.participantsCount} / {item.maxParticipants}
											</Table.Td>
											<Table.Td>
												<Text size="xs" style={{ fontVariantNumeric: 'tabular-nums' }}>
													{formatTournamentDateTime(item.startsAt)}
												</Text>
											</Table.Td>
											<Table.Td>
												<Group justify="flex-end" gap="xs" wrap="nowrap">
													<Button
														component={Link}
														to={`/tournaments/${item.slug}`}
														size="compact-xs"
														variant="subtle"
														color="brand"
													>
														Открыть
													</Button>
													<Button
														component={Link}
														to={`/admin/tournaments/${item.id}`}
														size="compact-xs"
														variant="light"
														color="brand"
														leftSection={<Settings size={13} />}
													>
														Управлять
													</Button>
												</Group>
											</Table.Td>
										</Table.Tr>
									))}
								</Table.Tbody>
							</Table>
						</Table.ScrollContainer>
					)}
				</FiligreePlaque>
			</Stack>
		</PageFrame>
	);
};
