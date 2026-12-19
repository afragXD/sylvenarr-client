import { Button, Text } from '@mantine/core';
import { Crown, Equal, Skull } from 'lucide-react';
import type { ReactNode } from 'react';

import type { MatchMyRating } from '@/entities/match';
import { formatDuration } from '@/shared/lib/formatDuration';
import { getMatchResultColor, MATCH_RESULT_LOSS, MATCH_RESULT_WIN } from '@/shared/lib/stats';

import styles from './MatchResultOverlay.module.css';

export type MatchResultKind = 'win' | 'loss' | 'draw';

type MatchResultOverlayProps = {
	result: MatchResultKind;
	myRating: MatchMyRating | null | undefined;
	durationSeconds: number | null | undefined;
	/** Пока тянем ПТС/длительность после окончания — не показывать «без рейтинга». */
	metaLoading?: boolean;
	busy?: boolean;
	/** Если передано — режим зрителя (нейтральный заголовок с именем победителя или «Ничья»). */
	spectatorWinnerName?: string | null;
	isSpectator?: boolean;
	tournamentTitle?: string | null;
	onTournament?: () => void;
	onRematch?: () => void;
	onLobby?: () => void;
	onMatches?: () => void;
};

const TITLE: Record<MatchResultKind, string> = {
	win: 'Победа',
	loss: 'Поражение',
	draw: 'Ничья',
};

/**
 * Оверлей итога матча поверх поля боя (AC-1).
 */
export const MatchResultOverlay = ({
	result,
	myRating,
	durationSeconds,
	metaLoading = false,
	busy = false,
	spectatorWinnerName = null,
	isSpectator = false,
	tournamentTitle = null,
	onTournament,
	onRematch,
	onLobby,
	onMatches,
}: MatchResultOverlayProps) => {
	const color = isSpectator
		? spectatorWinnerName
			? MATCH_RESULT_WIN
			: 'var(--app-text-muted)'
		: (getMatchResultColor(result) ?? 'var(--app-text-muted)');
	const headline = isSpectator
		? spectatorWinnerName
			? `Победил ${spectatorWinnerName}`
			: 'Ничья'
		: TITLE[result];
	const iconKind: MatchResultKind = isSpectator ? (spectatorWinnerName ? 'win' : 'draw') : result;
	return (
		<div className={styles.overlay} role="dialog" aria-label={`Итог матча: ${headline}`}>
			<div className={styles.card}>
				<div className={styles.titleRow} style={{ color }}>
					{resultIcon(iconKind)}
					<h2 className={styles.title}>{headline}</h2>
				</div>
				<div className={styles.meta}>
					{tournamentTitle ? (
						<Text size="sm" fw={600} c="var(--gold-ink, #D6B46C)">
							{tournamentTitle}
						</Text>
					) : null}
					{!isSpectator ? (
						<Text size="md" c="var(--app-text)">
							{metaLoading ? 'Загрузка…' : formatRatingLine(myRating)}
						</Text>
					) : null}
					<Text size="sm" c="var(--app-text-muted)">
						Длительность: {metaLoading ? '…' : formatDuration(durationSeconds ?? null)}
					</Text>
				</div>
				<div className={styles.actions}>
					{onTournament ? (
						<Button className={styles.primaryBtn} radius={0} disabled={busy} onClick={onTournament}>
							К сетке турнира
						</Button>
					) : !isSpectator && onRematch ? (
						<Button className={styles.primaryBtn} radius={0} loading={busy} onClick={onRematch}>
							Реванш
						</Button>
					) : null}
					{onLobby ? (
						<Button
							className={styles.secondaryBtn}
							radius={0}
							variant="default"
							disabled={busy}
							onClick={onLobby}
						>
							В Зал поединков
						</Button>
					) : null}
					{!isSpectator && onMatches ? (
						<Button
							className={styles.secondaryBtn}
							radius={0}
							variant="default"
							disabled={busy}
							onClick={onMatches}
						>
							История боёв
						</Button>
					) : null}
				</div>
			</div>
		</div>
	);
};

const resultIcon = (result: MatchResultKind): ReactNode => {
	const size = 36;
	const stroke = 1.75;
	if (result === 'win') {
		return <Crown size={size} strokeWidth={stroke} color={MATCH_RESULT_WIN} aria-hidden="true" />;
	}
	if (result === 'loss') {
		return <Skull size={size} strokeWidth={stroke} color={MATCH_RESULT_LOSS} aria-hidden="true" />;
	}
	return (
		<Equal size={size} strokeWidth={stroke} color="var(--app-text-muted)" aria-hidden="true" />
	);
};

const formatRatingLine = (myRating: MatchMyRating | null | undefined): string => {
	if (!myRating) {
		return 'Товарищеский поединок — очки рейтинга не меняются';
	}
	const sign = myRating.ptsDelta > 0 ? '+' : '';
	return `Очки рейтинга: ${myRating.ptsBefore} → ${myRating.ptsAfter} (${sign}${myRating.ptsDelta})`;
};
