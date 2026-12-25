import { Text } from '@mantine/core';
import { useScrollIntoView } from '@mantine/hooks';
import { useEffect } from 'react';

import { HeroImage } from '@/entities/hero';
import type { TurnOrderEntry, TurnOrderPhase } from '@/entities/match';

import { PortraitHpCurtain } from './PortraitHpCurtain';
import styles from './TurnOrderStrip.module.css';

export type UnitHpSnapshot = {
	health: number;
	maxHp: number;
};

type TurnOrderStripProps = {
	entries: TurnOrderEntry[];
	stage: number;
	hpByUnitId?: ReadonlyMap<string, UnitHpSnapshot>;
	/** Режим выбора цели: клик по портрету бьёт, если id в targetUnitIds (AC-5). */
	targeting?: boolean;
	targetUnitIds?: readonly string[];
	onCastAtUnit?: (unitId: string) => void;
	onInspectUnit?: (unitId: string) => void;
};

function resolvePhase(entry: TurnOrderEntry): TurnOrderPhase {
	if (entry.phase) {
		return entry.phase;
	}
	if (!entry.alive) {
		return 'dead';
	}
	if (entry.isActive) {
		return 'active';
	}
	return 'waiting';
}

function entryTitle(entry: TurnOrderEntry, phase: TurnOrderPhase): string {
	const lvlPart = typeof entry.lvl === 'number' ? ` · ур. ${entry.lvl}` : '';
	if (phase === 'delayed') {
		return `${entry.displayName}${lvlPart} · ожидает`;
	}
	if (phase === 'acted') {
		return `${entry.displayName}${lvlPart} · уже ходил`;
	}
	if (phase === 'active') {
		return `${entry.displayName}${lvlPart} · сейчас`;
	}
	if (phase === 'dead') {
		return `${entry.displayName}${lvlPart} · пал`;
	}
	return `${entry.displayName}${lvlPart}`;
}

/**
 * Шкала текущего раунда: ходившие → активный (playhead) → ожидающие.
 * AC-5: в режиме цели клик бьёт; модалка — «i» / ПКМ.
 */
export const TurnOrderStrip = ({
	entries,
	stage,
	hpByUnitId,
	targeting = false,
	targetUnitIds = [],
	onCastAtUnit,
	onInspectUnit,
}: TurnOrderStripProps) => {
	const reduceMotion =
		typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	const { scrollIntoView, targetRef, scrollableRef } = useScrollIntoView<
		HTMLButtonElement,
		HTMLDivElement
	>({
		axis: 'x',
		duration: reduceMotion ? 0 : 280,
		offset: 48,
	});

	const activeId = entries.find((entry) => entry.isActive || entry.phase === 'active')?.unitId;
	const targets = new Set(targetUnitIds);

	useEffect(() => {
		if (!activeId) {
			return;
		}
		scrollIntoView({ alignment: 'center' });
	}, [activeId, scrollIntoView]);

	if (entries.length === 0) {
		return null;
	}

	return (
		<section className={styles.strip} aria-label={`Раунд ${stage}, очередь хода`}>
			<Text size="xs" c="var(--app-text-muted)" className={styles.label}>
				Раунд {stage}
			</Text>
			<div className={styles.trackWrap}>
				<div className={styles.axis} aria-hidden />
				<div ref={scrollableRef} className={styles.track}>
					{entries.map((entry) => {
						const phase = resolvePhase(entry);
						const isActive = phase === 'active' || entry.isActive;
						const isLegalTarget = targeting && entry.alive && targets.has(entry.unitId);
						const canCast = Boolean(targeting && isLegalTarget && onCastAtUnit);
						const canInspect = Boolean(onInspectUnit);
						/** CUT AC-13 п.16: +25% к прежним 44/36. */
						const size = isActive ? 55 : 45;
						const hp = hpByUnitId?.get(entry.unitId);
						const image = (
							<HeroImage
								code={entry.heroClassCode}
								alt={entry.displayName}
								w={size}
								h={size}
								radius={0}
							/>
						);
						return (
							<div key={entry.unitId} className={styles.slot}>
								<button
									type="button"
									ref={isActive ? targetRef : undefined}
									className={styles.portrait}
									data-phase={phase}
									data-active={isActive ? 'true' : undefined}
									data-team={entry.team}
									data-target={isLegalTarget ? 'true' : undefined}
									title={entryTitle(entry, phase)}
									aria-current={isActive ? 'true' : undefined}
									aria-label={
										targeting
											? isLegalTarget
												? `${entryTitle(entry, phase)} · выбрать целью`
												: `${entryTitle(entry, phase)} · нельзя выбрать`
											: entryTitle(entry, phase)
									}
									disabled={!entry.alive && !canInspect}
									onClick={() => {
										if (targeting) {
											if (canCast) {
												onCastAtUnit?.(entry.unitId);
											}
											return;
										}
									}}
									onContextMenu={(event) => {
										event.preventDefault();
										if (canInspect) {
											onInspectUnit?.(entry.unitId);
										}
									}}
								>
									{hp ? (
										<PortraitHpCurtain health={hp.health} maxHp={hp.maxHp}>
											{image}
										</PortraitHpCurtain>
									) : (
										image
									)}
								</button>
								{canInspect ? (
									<button
										type="button"
										className={styles.infoBtn}
										aria-label={`Сведения: ${entry.displayName}`}
										title="Сведения о герое"
										onClick={() => onInspectUnit?.(entry.unitId)}
									>
										i
									</button>
								) : null}
							</div>
						);
					})}
				</div>
			</div>
		</section>
	);
};
