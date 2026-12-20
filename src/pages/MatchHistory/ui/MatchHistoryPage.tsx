import { Anchor, Badge, Box, Button, Group, Loader, Stack, Table, Text } from '@mantine/core';
import { Link } from '@tanstack/react-router';
import { useUnit } from 'effector-react';
import { Bot, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';

import {
	botDifficultyLabel,
	fetchMyMatches,
	type MatchHistoryItem,
	peekMyMatchesCache,
} from '@/entities/match';
import { $player, $sessionChecked } from '@/entities/player';
import { ApiError } from '@/shared/api/http';
import { formatDuration } from '@/shared/lib/formatDuration';
import { getSceneUrl } from '@/shared/lib/staticUrl';
import { getMatchResultColor } from '@/shared/lib/stats';
import { FiligreePlaque } from '@/shared/ui/Filigree';
import { PageFrame } from '@/shared/ui/PageFrame';
import { PlayerIdentity } from '@/shared/ui/PlayerAvatar';

import styles from './MatchHistoryPage.module.css';

export const MatchHistoryPage = () => {
	const cached = peekMyMatchesCache();
	const player = useUnit($player);
	const sessionChecked = useUnit($sessionChecked);
	const [rows, setRows] = useState<MatchHistoryItem[]>(() => cached ?? []);
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(() => cached === null);

	useEffect(() => {
		if (!sessionChecked || !player) {
			return;
		}
		let mounted = true;
		const hadCache = peekMyMatchesCache() !== null;
		if (!hadCache) {
			setLoading(true);
		}
		setError(null);
		void fetchMyMatches()
			.then((items) => {
				if (mounted) {
					setRows(items);
				}
			})
			.catch((err: unknown) => {
				if (mounted) {
					setError(err instanceof ApiError ? err.message : 'Не удалось загрузить историю');
				}
			})
			.finally(() => {
				if (mounted) {
					setLoading(false);
				}
			});
		return () => {
			mounted = false;
		};
	}, [sessionChecked, player]);

	return (
		<PageFrame
			width="wide"
			eyebrow="Личный кабинет"
			title="История проведённых боёв"
			lead="Летопись ваших поединков на арене: соперники, исход каждой встречи и длительность боя."
			scene={getSceneUrl('larian-warhall.webp')}
		>
			{!sessionChecked ? <Loader color="brand" size="sm" /> : null}

			{sessionChecked && !player ? (
				<FiligreePlaque tone="crimson">
					<Stack gap="md" p="xl" maw={480}>
						<Text c="var(--text-sand)">
							Войдите под своим именем, чтобы открыть историю проведённых боёв.
						</Text>
						<Button
							className="sylvenarr-plate-btn"
							color="brand"
							component={Link}
							to="/sign-in"
							search={{ redirect: '/matches' } as never}
						>
							Войти в игру
						</Button>
					</Stack>
				</FiligreePlaque>
			) : null}

			{player && loading && rows.length === 0 ? <Loader color="brand" size="sm" /> : null}

			{player && error && rows.length === 0 ? (
				<Text c="red" role="alert">
					{error}
				</Text>
			) : null}

			{player && !loading && !error && rows.length === 0 ? (
				<FiligreePlaque>
					<Stack p="xl" gap="xs">
						<Text c="var(--text-sand)">
							У вас пока нет завершённых поединков.{' '}
							<Anchor component={Link} to="/lobby" c="brand" fw={600}>
								Перейти в Зал поединков
							</Anchor>
						</Text>
					</Stack>
				</FiligreePlaque>
			) : null}

			{player && rows.length > 0 ? (
				<Box style={{ overflowX: 'auto' }}>
					<Table
						className="sylvenarr-registry-table"
						horizontalSpacing="md"
						verticalSpacing="sm"
						style={{ borderCollapse: 'collapse', minWidth: 580 }}
					>
						<Table.Thead>
							<Table.Tr>
								<Table.Th>Дата боя</Table.Th>
								<Table.Th>Соперник</Table.Th>
								<Table.Th>Исход</Table.Th>
								<Table.Th>Длительность</Table.Th>
								<Table.Th w={40} aria-label="Подробности боя" />
							</Table.Tr>
						</Table.Thead>
						<Table.Tbody>
							{rows.map((row) => (
								<Table.Tr key={row.id} className={styles.row}>
									<Table.Td
										colSpan={5}
										p={0}
										style={{ borderBottom: '1px solid rgba(200, 155, 75, 0.14)' }}
									>
										<Link
											to="/matches/$matchId"
											params={{ matchId: row.id }}
											className={styles.rowLink}
										>
											<span className={`${styles.cell} sylvenarr-tabular`}>
												{new Date(row.finishedAt).toLocaleString('ru-RU')}
											</span>
											<span className={styles.cell}>
												<Group gap={6} wrap="nowrap">
													<PlayerIdentity
														name={row.opponentName}
														avatarUrl={row.opponentAvatarUrl}
														size={28}
													/>
													{row.isBotMatch ? (
														<Badge
															size="xs"
															variant="light"
															color="brand"
															radius="xs"
															leftSection={<Bot size={11} aria-hidden />}
														>
															{botDifficultyLabel(row.botDifficulty)}
														</Badge>
													) : null}
												</Group>
											</span>
											<span
												className={styles.resultBadge}
												data-result={row.result}
												style={{ color: getMatchResultColor(row.result) }}
											>
												{resultLabel(row.result)}
											</span>
											<span className={`${styles.cell} sylvenarr-tabular`}>
												{formatDuration(row.durationSeconds)}
											</span>
											<span className={styles.chevron} aria-hidden="true">
												<ChevronRight size={16} />
											</span>
										</Link>
									</Table.Td>
								</Table.Tr>
							))}
						</Table.Tbody>
					</Table>
				</Box>
			) : null}
		</PageFrame>
	);
};

const resultLabel = (result: MatchHistoryItem['result']): string => {
	if (result === 'win') {
		return 'Победа';
	}
	if (result === 'loss') {
		return 'Поражение';
	}
	return 'Ничья';
};

export { formatDuration } from '@/shared/lib/formatDuration';
