import {
	Anchor,
	Box,
	Group,
	Loader,
	Progress,
	SimpleGrid,
	Stack,
	Table,
	Text,
} from '@mantine/core';
import { Link, useLoaderData } from '@tanstack/react-router';
import { Crown, type LucideIcon, Medal } from 'lucide-react';
import { useEffect, useState } from 'react';

import { type FavoriteHeroStat, fetchFavoriteHeroes, HeroImage } from '@/entities/hero';
import { ApiError } from '@/shared/api/http';
import { getSceneUrl } from '@/shared/lib/staticUrl';
import { CodexSubnav } from '@/shared/ui/CodexSubnav';
import { HeraldicBanner } from '@/shared/ui/Filigree';
import { PageFrame } from '@/shared/ui/PageFrame';

const TOP_RANK_META: Record<number, { Icon: LucideIcon; color: string; title: string }> = {
	1: { Icon: Crown, color: '#F0D28A', title: '1-е место · Фаворит арены' },
	2: { Icon: Medal, color: '#D6CEC2', title: '2-е место · Частый выбор' },
	3: { Icon: Medal, color: '#CD884E', title: '3-е место · Опора отрядов' },
};

export const PopularHeroesPage = () => {
	const loaderRows = useLoaderData({ from: '/heroes/popular' });
	const [rows, setRows] = useState<FavoriteHeroStat[]>(loaderRows);
	const [error, setError] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(loaderRows.length === 0);

	useEffect(() => {
		if (loaderRows.length > 0) {
			return;
		}
		let mounted = true;
		void fetchFavoriteHeroes(24)
			.then((items) => {
				if (mounted) {
					setRows(items);
					setError(null);
				}
			})
			.catch((err) => {
				if (mounted) {
					setError(err instanceof ApiError ? err.message : 'Ошибка загрузки');
				}
			})
			.finally(() => {
				if (mounted) {
					setIsLoading(false);
				}
			});
		return () => {
			mounted = false;
		};
	}, [loaderRows.length]);

	const maxPicks = rows[0]?.pickCount ?? 1;
	const totalPicks = rows.reduce((sum, item) => sum + item.pickCount, 0);
	const podium = rows.slice(0, 3);
	const bannerOrder =
		podium.length === 3
			? [
					{ hero: podium[1], rank: 2 as const },
					{ hero: podium[0], rank: 1 as const },
					{ hero: podium[2], rank: 3 as const },
				]
			: podium.map((hero, idx) => ({ hero, rank: (idx + 1) as 1 | 2 | 3 }));

	return (
		<PageFrame
			width="wide"
			eyebrow="Выбор игроков"
			title="Кого чаще берут в отряд"
			lead="Живая картина завершённых поединков: какие герои чаще всего выходят на арену в составах игроков."
			scene={getSceneUrl('larian-warhall.webp')}
			actions={<CodexSubnav />}
		>
			<Stack gap="xl">
				{isLoading ? (
					<Group gap="sm" py="lg">
						<Loader color="brand" size="sm" />
						<Text size="sm" c="var(--app-text-muted)">
							Подсчитываем статистику боёв…
						</Text>
					</Group>
				) : null}

				{error ? (
					<Text c="red" role="alert">
						{error}
					</Text>
				) : null}

				{!isLoading && !error && rows.length === 0 ? (
					<Text c="var(--app-text-muted)">Пока нет завершённых боёв для расчёта популярности.</Text>
				) : null}

				{!isLoading && bannerOrder.length > 0 ? (
					<SimpleGrid cols={{ base: 1, sm: 3 }} spacing="lg" style={{ alignItems: 'start' }}>
						{bannerOrder.map(({ hero, rank }) => {
							const meta = TOP_RANK_META[rank];
							const share =
								totalPicks > 0 ? ((hero.pickCount / totalPicks) * 100).toFixed(1) : '0.0';
							return (
								<Anchor
									key={hero.code}
									component={Link}
									to={`/heroes/${hero.code}`}
									underline="never"
									c="inherit"
								>
									<HeraldicBanner rank={rank}>
										{meta ? <meta.Icon size={20} color={meta.color} aria-hidden="true" /> : null}
										<Text
											size="xs"
											tt="uppercase"
											fw={600}
											style={{
												fontFamily: 'var(--font-display, serif)',
												letterSpacing: '0.1em',
												color: meta?.color ?? 'var(--gold-bright)',
											}}
										>
											{meta?.title}
										</Text>
										<Box
											p={3}
											style={{
												border: '1px solid rgba(240, 210, 138, 0.52)',
												background: '#120e0b',
												boxShadow: '0 12px 28px rgba(0, 0, 0, 0.7)',
											}}
										>
											<HeroImage
												code={hero.code}
												alt={hero.displayName}
												variant="portrait"
												w={rank === 1 ? 88 : 76}
												h={rank === 1 ? 88 : 76}
												radius={0}
												fit="cover"
											/>
										</Box>
										<Text
											fw={700}
											c="var(--text-vellum)"
											style={{
												fontFamily: 'var(--font-display, serif)',
												fontSize: rank === 1 ? '1.75rem' : '1.5rem',
												lineHeight: 1.08,
											}}
										>
											{hero.displayName}
										</Text>
										<Text size="sm" c="var(--text-sand)" className="sylvenarr-tabular">
											Взято в бой: <strong style={{ color: '#F0D28A' }}>{hero.pickCount}</strong> ·{' '}
											{share}% всех выборов
										</Text>
									</HeraldicBanner>
								</Anchor>
							);
						})}
					</SimpleGrid>
				) : null}

				{!isLoading && rows.length > 0 ? (
					<Box style={{ overflowX: 'auto' }}>
						<Table
							className="sylvenarr-registry-table"
							highlightOnHover
							horizontalSpacing="md"
							verticalSpacing="sm"
							style={{ borderCollapse: 'collapse', minWidth: 520 }}
						>
							<Table.Thead>
								<Table.Tr>
									<Table.Th w={88}>Место</Table.Th>
									<Table.Th w={280}>Герой</Table.Th>
									<Table.Th>Востребованность в отрядах</Table.Th>
									<Table.Th w={130} ta="right">
										Доля выборов
									</Table.Th>
									<Table.Th w={130} ta="right">
										Взято в бой
									</Table.Th>
								</Table.Tr>
							</Table.Thead>
							<Table.Tbody>
								{rows.map((row, index) => {
									const rank = index + 1;
									const meta = TOP_RANK_META[rank];
									const pct = Math.max(
										4,
										Math.round((row.pickCount / Math.max(1, maxPicks)) * 100),
									);
									const share =
										totalPicks > 0 ? `${((row.pickCount / totalPicks) * 100).toFixed(1)}%` : '—';
									return (
										<Table.Tr
											key={row.code}
											style={{ borderBottom: '1px solid rgba(200, 155, 75, 0.14)' }}
										>
											<Table.Td>
												<Group gap={6} wrap="nowrap" align="center">
													{meta ? (
														<meta.Icon
															size={16}
															strokeWidth={1.8}
															color={meta.color}
															fill={meta.color}
															fillOpacity={0.22}
															aria-hidden="true"
														/>
													) : null}
													<Text span c="var(--text-sand)" fw={600} className="sylvenarr-tabular">
														{rank}
													</Text>
												</Group>
											</Table.Td>
											<Table.Td>
												<Group gap="sm" wrap="nowrap">
													<HeroImage
														code={row.code}
														alt={row.displayName}
														variant="portrait"
														w={42}
														h={42}
														radius={0}
													/>
													<Anchor
														component={Link}
														to={`/heroes/${row.code}`}
														c="var(--text-vellum)"
														fw={600}
														underline="never"
													>
														{row.displayName}
													</Anchor>
												</Group>
											</Table.Td>
											<Table.Td>
												<Progress
													value={pct}
													color={rank <= 3 ? 'brand' : 'crimson'}
													size="sm"
													radius="xs"
												/>
											</Table.Td>
											<Table.Td
												ta="right"
												c="var(--text-sand)"
												style={{ fontVariantNumeric: 'tabular-nums' }}
											>
												{share}
											</Table.Td>
											<Table.Td
												ta="right"
												fw={700}
												c="var(--gold-bright)"
												style={{
													fontFamily: 'var(--font-display, serif)',
													fontSize: '1.05rem',
													fontVariantNumeric: 'tabular-nums',
												}}
											>
												{row.pickCount}
											</Table.Td>
										</Table.Tr>
									);
								})}
							</Table.Tbody>
						</Table>
					</Box>
				) : null}
			</Stack>
		</PageFrame>
	);
};
