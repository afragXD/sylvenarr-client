import { Badge, Button, Group, Stack, Text } from '@mantine/core';
import { Link } from '@tanstack/react-router';
import { Eye, RefreshCw, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';

import { fetchLiveMatches, formatRulesSummary, type LiveMatchItem } from '@/entities/match';
import { FiligreePlaque } from '@/shared/ui/Filigree';
import { PlayerIdentity } from '@/shared/ui/PlayerAvatar';

import styles from './LiveMatchesPanel.module.css';

const REFRESH_MS = 15_000;

type LiveMatchesPanelProps = {
	onlyTournament?: boolean;
	title?: string;
	limit?: number;
	onCountChange?: (count: number) => void;
};

/**
 * Список активных публичных боёв с переходом в режим зрителя (/watch/:matchId).
 */
export const LiveMatchesPanel = ({
	onlyTournament = false,
	title = 'Идут бои сейчас',
	limit = 12,
	onCountChange,
}: LiveMatchesPanelProps) => {
	const [matches, setMatches] = useState<LiveMatchItem[]>([]);
	const [loading, setLoading] = useState(true);
	const [refreshing, setRefreshing] = useState(false);

	const load = async (silent = false) => {
		if (!silent) {
			setRefreshing(true);
		}
		try {
			const list = await fetchLiveMatches({ onlyTournament, limit });
			setMatches(list);
			onCountChange?.(list.length);
		} catch {
			/* ignore transient errors */
		} finally {
			setLoading(false);
			setRefreshing(false);
		}
	};

	useEffect(() => {
		let active = true;
		const run = async () => {
			try {
				const list = await fetchLiveMatches({ onlyTournament, limit });
				if (active) {
					setMatches(list);
					onCountChange?.(list.length);
				}
			} catch {
				/* ignore */
			} finally {
				if (active) {
					setLoading(false);
				}
			}
		};
		void run();
		const timer = window.setInterval(() => {
			void run();
		}, REFRESH_MS);
		return () => {
			active = false;
			window.clearInterval(timer);
		};
	}, [onlyTournament, limit, onCountChange]);

	return (
		<FiligreePlaque padded>
			<Stack gap="md">
				<Group justify="space-between" align="center" wrap="wrap">
					<Group gap="xs" align="center">
						<span className={styles.liveDot} aria-hidden />
						<Text
							fw={700}
							style={{
								fontFamily: 'var(--font-display, serif)',
								fontSize: '1.3rem',
								lineHeight: 1.1,
							}}
						>
							{title}
						</Text>
						<Badge variant="light" color="brand" radius="xs">
							{matches.length}
						</Badge>
					</Group>
					<Button
						variant="subtle"
						color="brand"
						size="compact-sm"
						leftSection={<RefreshCw size={14} aria-hidden />}
						loading={refreshing}
						onClick={() => void load(false)}
					>
						Обновить
					</Button>
				</Group>

				{loading ? (
					<Text size="sm" c="var(--app-text-muted)">
						Поиск активных поединков…
					</Text>
				) : matches.length === 0 ? (
					<Text size="sm" c="var(--app-text-muted)">
						Сейчас нет открытых боёв для просмотра. Как только бойцы начнут драфт или битву,
						поединок появится здесь.
					</Text>
				) : (
					<div className={styles.grid}>
						{matches.map((item) => (
							<div key={item.id} className={styles.card}>
								<Group justify="space-between" gap="xs" wrap="nowrap">
									<Group gap={6} wrap="nowrap">
										<Badge
											size="xs"
											radius="xs"
											variant="filled"
											color={item.status === 'fighting' ? 'crimson' : 'brand'}
										>
											{item.status === 'fighting'
												? item.stage
													? `LIVE · Раунд ${item.stage}`
													: 'LIVE · Бой'
												: 'Драфт'}
										</Badge>
										{item.tournamentContext ? (
											<Badge
												size="xs"
												radius="xs"
												variant="light"
												color="brand"
												leftSection={<Trophy size={11} aria-hidden />}
											>
												Турнир
											</Badge>
										) : null}
									</Group>
									<Group gap={4} wrap="nowrap" c="var(--app-text-muted)">
										<Eye size={13} aria-hidden />
										<Text size="xs">{item.spectatorCount}</Text>
									</Group>
								</Group>

								{item.tournamentContext ? (
									<Text size="xs" c="var(--gold-ink, #d6b46c)" lineClamp={1}>
										{item.tournamentContext.tournamentTitle} · {item.tournamentContext.roundName}
									</Text>
								) : null}

								<div className={styles.vsRow}>
									<PlayerIdentity
										name={item.host.displayName}
										avatarUrl={item.host.avatarUrl}
										size={24}
									/>
									<span className={styles.vsMark}>VS</span>
									<PlayerIdentity
										name={item.guest?.displayName ?? 'Ожидание'}
										avatarUrl={item.guest?.avatarUrl ?? null}
										size={24}
									/>
								</div>

								<Text size="xs" c="var(--app-text-muted)" lineClamp={1}>
									{formatRulesSummary(item.rules)}
								</Text>

								<Button
									component={Link}
									to={`/watch/${item.id}`}
									variant="light"
									color="brand"
									size="xs"
									leftSection={<Eye size={14} aria-hidden />}
									fullWidth
								>
									Смотреть бой
								</Button>
							</div>
						))}
					</div>
				)}
			</Stack>
		</FiligreePlaque>
	);
};
