import { Box, Group, Loader, Stack, Table, Text, UnstyledButton } from '@mantine/core';
import { useLoaderData } from '@tanstack/react-router';
import { useUnit } from 'effector-react';
import { Crown, type LucideIcon, Medal } from 'lucide-react';
import { type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { $player } from '@/entities/player';
import { fetchRating, type RatingRow } from '@/entities/rating';
import { ApiError } from '@/shared/api/http';
import { getSceneUrl } from '@/shared/lib/staticUrl';
import { getPtsColor, getPtsTitle, START_PTS } from '@/shared/lib/stats';
import { HeraldicBanner } from '@/shared/ui/Filigree';
import { PageFrame } from '@/shared/ui/PageFrame';
import { PlayerIdentity } from '@/shared/ui/PlayerAvatar';

import {
	pickVisibleObserveTarget,
	shouldShowShowMeLink,
	thresholdInsertIndex,
} from '../lib/ratingUi';
import styles from './RatingPage.module.css';

const TOP_RANK_META: Record<number, { Icon: LucideIcon; color: string; title: string }> = {
	1: { Icon: Crown, color: '#F0D28A', title: '1-е место · Чемпион арены' },
	2: { Icon: Medal, color: '#D6CEC2', title: '2-е место · Серебряный призёр' },
	3: { Icon: Medal, color: '#CD884E', title: '3-е место · Бронзовый призёр' },
};

const SELF_ATTR = 'data-rating-self';

export const RatingPage = () => {
	const loaderRows = useLoaderData({ from: '/rating' });
	const storePlayer = useUnit($player);
	const [rows, setRows] = useState<RatingRow[]>(loaderRows);
	const [error, setError] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(loaderRows.length === 0);
	const [myRowVisible, setMyRowVisible] = useState(true);
	const myRowRef = useRef<HTMLTableRowElement | null>(null);
	const myListRef = useRef<HTMLLIElement | null>(null);

	const myId = storePlayer?.id ?? null;

	useEffect(() => {
		if (loaderRows.length > 0) {
			return;
		}
		let isMounted = true;
		const load = async () => {
			try {
				const items = await fetchRating();
				if (!isMounted) {
					return;
				}
				setRows(items);
				setError(null);
			} catch (err) {
				if (isMounted) {
					setError(err instanceof ApiError ? err.message : 'Ошибка загрузки рейтинга');
				}
			} finally {
				if (isMounted) {
					setIsLoading(false);
				}
			}
		};
		void load();
		return () => {
			isMounted = false;
		};
	}, [loaderRows.length]);

	const myRank = myId ? rows.findIndex((row) => row.playerId === myId) + 1 : 0;
	const myPts = myRank > 0 ? rows[myRank - 1]?.pts : undefined;
	const splitAt = useMemo(() => thresholdInsertIndex(rows), [rows]);
	const showMe = shouldShowShowMeLink({ myRank, rowVisible: myRowVisible });

	useLayoutEffect(() => {
		if (myRank <= 0 || isLoading || rows.length === 0) {
			setMyRowVisible(true);
			return;
		}

		const resolveNode = (): Element | null =>
			pickVisibleObserveTarget([
				myRowRef.current,
				myListRef.current,
				...Array.from(document.querySelectorAll(`[${SELF_ATTR}="1"]`)),
			]);

		let observer: IntersectionObserver | null = null;
		let cancelled = false;
		let tries = 0;

		const attach = () => {
			if (cancelled) {
				return;
			}
			const node = resolveNode();
			if (!node) {
				tries += 1;
				if (tries < 30) {
					requestAnimationFrame(attach);
				}
				return;
			}
			observer?.disconnect();
			observer = new IntersectionObserver(
				([entry]) => {
					setMyRowVisible(Boolean(entry?.isIntersecting));
				},
				{ root: null, threshold: 0, rootMargin: '0px' },
			);
			observer.observe(node);
			const rect = node.getBoundingClientRect();
			const inView =
				rect.bottom > 0 &&
				rect.top < (window.innerHeight || document.documentElement.clientHeight) &&
				rect.right > 0 &&
				rect.left < (window.innerWidth || document.documentElement.clientWidth);
			setMyRowVisible(inView);
		};

		attach();
		return () => {
			cancelled = true;
			observer?.disconnect();
		};
	}, [myRank, rows.length, isLoading]);

	const scrollToMe = () => {
		const marked = Array.from(document.querySelectorAll(`[${SELF_ATTR}="1"]`));
		const node =
			pickVisibleObserveTarget([myRowRef.current, myListRef.current, ...marked]) ??
			myRowRef.current ??
			myListRef.current;
		node?.scrollIntoView({
			behavior: 'smooth',
			block: 'center',
		});
	};

	const renderPts = (pts: number, className: string) => (
		<span className={className} style={{ color: getPtsColor(pts) }} title={getPtsTitle(pts)}>
			{pts}
		</span>
	);

	const thresholdRow = (
		<Table.Tr key="pts-threshold" className={styles.thresholdRow}>
			<Table.Td colSpan={6}>
				<span className={styles.thresholdLabel}>{START_PTS} очков · начальный рейтинг игрока</span>
			</Table.Td>
		</Table.Tr>
	);

	const thresholdItem = (
		<li key="pts-threshold" className={styles.thresholdMobile}>
			<span className={styles.thresholdLabel}>{START_PTS} очков · начальный рейтинг игрока</span>
		</li>
	);

	const desktopBody: ReactNode[] = [];
	const mobileBody: ReactNode[] = [];
	rows.forEach((row, index) => {
		if (index === splitAt) {
			desktopBody.push(thresholdRow);
			mobileBody.push(thresholdItem);
		}
		const rank = index + 1;
		const meta = TOP_RANK_META[rank];
		const isYou = Boolean(myId && row.playerId === myId);
		desktopBody.push(
			<Table.Tr
				key={row.playerId}
				ref={isYou ? myRowRef : undefined}
				{...(isYou ? { [SELF_ATTR]: '1' } : {})}
				className={isYou ? styles.youRow : undefined}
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
						<Text span fw={600} c="var(--text-sand)" className="sylvenarr-tabular">
							{rank}
						</Text>
					</Group>
				</Table.Td>
				<Table.Td>
					<Group gap={8} wrap="nowrap">
						<PlayerIdentity name={row.displayName} avatarUrl={row.avatarUrl} size={30} />
						{isYou ? <span className={styles.youBadge}>вы</span> : null}
					</Group>
				</Table.Td>
				<Table.Td fw={700} style={{ fontVariantNumeric: 'tabular-nums' }}>
					{renderPts(row.pts, styles.ptsValue)}
				</Table.Td>
				<Table.Td c="var(--emerald-life)" fw={600} style={{ fontVariantNumeric: 'tabular-nums' }}>
					{row.wins}
				</Table.Td>
				<Table.Td c="var(--text-sand)" style={{ fontVariantNumeric: 'tabular-nums' }}>
					{row.losses}
				</Table.Td>
				<Table.Td c="var(--text-ash)" style={{ fontVariantNumeric: 'tabular-nums' }}>
					{row.draws}
				</Table.Td>
			</Table.Tr>,
		);
		mobileBody.push(
			<li
				key={row.playerId}
				ref={isYou ? myListRef : undefined}
				{...(isYou ? { [SELF_ATTR]: '1' } : {})}
				className={[styles.mobileRow, isYou ? styles.youRow : null].filter(Boolean).join(' ')}
			>
				<span className={styles.mobileRank}>{rank}</span>
				<span className={styles.mobilePlayer}>
					<PlayerIdentity name={row.displayName} avatarUrl={row.avatarUrl} size={28} />
					{isYou ? <span className={styles.youBadge}>вы</span> : null}
				</span>
				{renderPts(row.pts, styles.mobilePts)}
			</li>,
		);
	});
	if (splitAt === rows.length && rows.length > 0) {
		desktopBody.push(thresholdRow);
		mobileBody.push(thresholdItem);
	}

	const podium = rows.slice(0, 3);
	const bannerOrder =
		podium.length === 3
			? [
					{ leader: podium[1], rank: 2 as const },
					{ leader: podium[0], rank: 1 as const },
					{ leader: podium[2], rank: 3 as const },
				]
			: podium.map((leader, idx) => ({ leader, rank: (idx + 1) as 1 | 2 | 3 }));

	return (
		<PageFrame
			width="wide"
			eyebrow="Зал славы"
			title="Лучшие игроки арены"
			lead={`Каждый игрок начинает путь с отметки ${START_PTS} очков рейтинга. Победа над сильным соперником приносит больше очков и поднимает выше в Зале славы.`}
			scene={getSceneUrl('larian-warhall.webp')}
			compactOnMobile
		>
			<div className={styles.topControls}>
				{myRank > 0 && myPts !== undefined ? (
					<div className={styles.myPlaceBar}>
						<span>
							Ваше место: <strong className={styles.myPlaceNum}>{myRank}-е</strong> из{' '}
							<span className={styles.myPlaceNum}>{rows.length}</span> ·{' '}
							{renderPts(myPts, styles.myPlaceNum)} очков
						</span>
						{showMe ? (
							<UnstyledButton type="button" className={styles.showMe} onClick={scrollToMe}>
								Показать меня в таблице
							</UnstyledButton>
						) : null}
					</div>
				) : null}

				<details className={`${styles.details} ${styles.explain}`}>
					<summary className={styles.summary}>Как начисляются очки рейтинга</summary>
					<Stack gap={6} mt="sm">
						<Text size="sm" c="var(--text-sand)" style={{ lineHeight: 1.6, maxWidth: '72ch' }}>
							Начальный рейтинг каждого игрока — {START_PTS} очков. Изменение после боя зависит от
							соотношения сил: победа над лидером таблицы вознаграждается щедрее, а ничья мягко
							сближает показатели соперников.
						</Text>
					</Stack>
				</details>
			</div>

			{isLoading ? (
				<Group gap="sm" py="xl">
					<Loader color="brand" size="sm" />
					<Text size="sm" c="var(--app-text-muted)">
						Открываем скрижали Зала славы…
					</Text>
				</Group>
			) : null}

			{error ? (
				<Text c="red" role="alert">
					{error}
				</Text>
			) : null}

			{!isLoading && !error && rows.length === 0 ? (
				<Text c="var(--app-text-muted)">В этом сезоне ещё нет завершённых рейтинговых боёв.</Text>
			) : null}

			{!isLoading && rows.length > 0 ? (
				<>
					{bannerOrder.length > 0 ? (
						<div className={styles.podiumGrid}>
							{bannerOrder.map(({ leader, rank }) => {
								const meta = TOP_RANK_META[rank];
								const totalGames = leader.wins + leader.losses + leader.draws;
								const winShare =
									totalGames > 0 ? `${Math.round((leader.wins / totalGames) * 100)}% побед` : '';
								return (
									<HeraldicBanner
										key={leader.playerId}
										rank={rank}
										className={rank === 1 ? styles.bannerChampion : styles.bannerFlank}
									>
										{meta ? <meta.Icon size={22} color={meta.color} aria-hidden="true" /> : null}
										<span className={styles.podiumRank} style={{ color: meta?.color }}>
											{meta?.title}
										</span>
										<PlayerIdentity
											name={leader.displayName}
											avatarUrl={leader.avatarUrl}
											size={rank === 1 ? 48 : 40}
										/>
										{renderPts(leader.pts, styles.podiumPts)}
										<span className={styles.ptsCaption}>
											очков рейтинга{winShare ? ` · ${winShare}` : ''}
										</span>
										<div className={styles.podiumRecord}>
											<span>{leader.wins} побед</span>
											<span>{leader.losses} пораж.</span>
											<span>{leader.draws} ничьих</span>
										</div>
									</HeraldicBanner>
								);
							})}
						</div>
					) : null}

					<div className={styles.desktopTable}>
						<Box style={{ overflowX: 'auto' }}>
							<Table
								className="sylvenarr-registry-table"
								highlightOnHover
								horizontalSpacing="md"
								verticalSpacing="sm"
								style={{ borderCollapse: 'collapse', minWidth: 580 }}
							>
								<Table.Thead>
									<Table.Tr>
										<Table.Th w={88}>Место</Table.Th>
										<Table.Th>Игрок</Table.Th>
										<Table.Th>Очки рейтинга</Table.Th>
										<Table.Th>Победы</Table.Th>
										<Table.Th>Поражения</Table.Th>
										<Table.Th>Ничьи</Table.Th>
									</Table.Tr>
								</Table.Thead>
								<Table.Tbody>{desktopBody}</Table.Tbody>
							</Table>
						</Box>
					</div>

					<ol className={styles.mobileList}>{mobileBody}</ol>
				</>
			) : null}
		</PageFrame>
	);
};
