import { Stack, Text, Tooltip } from '@mantine/core';
import type { ReactNode } from 'react';

import { HeroImage } from '@/entities/hero';
import { perkName } from '@/entities/item';
import type { BattleUnit } from '@/entities/match';
import { PerkGlyph } from '@/shared/ui/PerkGlyph';

import type { AttackPreview } from '../lib/attackPreview';
import { BattleFieldUnitName } from './BattleFieldUnitName';
import styles from './BattlePanel.module.css';
import { CombatStat, CombatStatRow } from './CombatStat';
import { PortraitHpCurtain } from './PortraitHpCurtain';
import { PresetCallsign } from './PresetNamesBanner';
import { TeamWallet } from './TeamWallet';
import { UnitEffects } from './UnitEffects';

export type DamageFloat = {
	readonly id: string;
	readonly unitId: string;
	readonly amount: number;
	readonly heal: boolean;
};

export const FIELD_PORTRAIT = 52;

const sortRowUnits = (units: BattleUnit[]): BattleUnit[] =>
	[...units].sort((a, b) => {
		if (a.alive !== b.alive) {
			return a.alive ? -1 : 1;
		}
		return a.column - b.column;
	});

type RowColumnProps = {
	readonly label: string;
	readonly units: BattleUnit[];
	readonly allUnits: BattleUnit[];
	readonly activeId: string | null;
	readonly legalTargets: string[];
	readonly promptHoverUnitId: string | null;
	readonly onUnitClick: (unit: BattleUnit) => void;
	readonly onInspectUnit: (unitId: string) => void;
	readonly attackPreviewFor: (unit: BattleUnit) => AttackPreview | null;
	readonly concealedHint: (unit: BattleUnit) => string | null;
	readonly damageFloats: DamageFloat[];
};

const RowColumn = ({
	label,
	units,
	allUnits,
	activeId,
	legalTargets,
	promptHoverUnitId,
	onUnitClick,
	onInspectUnit,
	attackPreviewFor,
	concealedHint,
	damageFloats,
}: RowColumnProps) => {
	const ordered = sortRowUnits(units);
	return (
		<div>
			<Text size="xs" c="var(--app-text-muted)" mb={4}>
				{label}
			</Text>
			<div className={styles.row}>
				{ordered.length === 0 ? (
					<Text size="sm" c="var(--app-text-muted)">
						—
					</Text>
				) : (
					ordered.map((unit) => {
						const blocked = concealedHint(unit);
						const preview = blocked ? null : attackPreviewFor(unit);
						const isTarget = legalTargets.includes(unit.id);
						const ratio = unit.maxHp > 0 ? Math.max(0, Math.min(1, unit.health / unit.maxHp)) : 0;
						const hpBand = ratio >= 0.5 ? 'high' : ratio >= 0.25 ? 'mid' : 'low';
						const floats = damageFloats.filter((item) => item.unitId === unit.id);
						const button = (
							// biome-ignore lint/a11y/noStaticElementInteractions: карточка юнита содержит вложенную кнопку сведений и получает role="button" только в режиме выбора цели
							<div
								key={unit.id}
								className={styles.unit}
								style={{ position: 'relative' }}
								data-active={unit.id === activeId ? 'true' : undefined}
								data-target={isTarget ? 'true' : undefined}
								data-prompt-hover={unit.id === promptHoverUnitId ? 'true' : undefined}
								data-dead={unit.alive ? undefined : 'true'}
								data-summon={unit.isSummon ? 'true' : undefined}
								role={isTarget ? 'button' : undefined}
								tabIndex={isTarget ? 0 : undefined}
								onClick={() => onUnitClick(unit)}
								onKeyDown={(event) => {
									if (!isTarget) {
										return;
									}
									if (event.key === 'Enter' || event.key === ' ') {
										event.preventDefault();
										onUnitClick(unit);
									}
								}}
								onContextMenu={(event) => {
									event.preventDefault();
									onInspectUnit(unit.id);
								}}
							>
								{floats.map((item) => (
									<span
										key={item.id}
										className={styles.damageFloat}
										data-heal={item.heal ? 'true' : undefined}
										aria-hidden
									>
										{item.heal ? `+${item.amount}` : `−${item.amount}`}
									</span>
								))}
								<div className={styles.unitHead}>
									<PortraitHpCurtain health={unit.health} maxHp={unit.maxHp}>
										<HeroImage
											code={unit.heroClassCode}
											alt={unit.displayName}
											w={FIELD_PORTRAIT}
											h={FIELD_PORTRAIT}
											radius={0}
										/>
									</PortraitHpCurtain>
									<div className={styles.unitHeadMain}>
										<div className={styles.unitHeadTop}>
											<span className={styles.slotIndex} title="Место на поле">
												{unit.row === 0 ? 'П' : 'З'}
												{unit.column + 1}
											</span>
											<span className={styles.unitHeadSpacer} />
											{typeof unit.lvl === 'number' ? (
												<span className={styles.lvl} title={`Уровень ${unit.lvl}`}>
													Ур.{unit.lvl}
												</span>
											) : null}
											<button
												type="button"
												className={styles.unitInfoBtn}
												aria-label={`Сведения: ${unit.displayName}`}
												title="Сведения о герое"
												onClick={(event) => {
													event.stopPropagation();
													onInspectUnit(unit.id);
												}}
											>
												i
											</button>
										</div>
										<BattleFieldUnitName
											unit={unit}
											allUnits={allUnits}
											className={styles.unitName}
										/>
									</div>
								</div>
								{(unit.perks?.length ?? 0) > 0 ? (
									<div
										className={styles.unitPerks}
										title={(unit.perks ?? []).map(perkName).join(', ')}
									>
										{(unit.perks ?? []).map((id) => (
											<span key={id} className={styles.unitPerkChip}>
												<PerkGlyph perkId={id} size={18} />
												<span>{perkName(id)}</span>
											</span>
										))}
									</div>
								) : null}
								<div className={styles.hpBar} title={`ОЗ: ${unit.health} из ${unit.maxHp}`}>
									<div className={styles.hpBarTrack}>
										<div
											className={styles.hpBarFill}
											data-band={hpBand === 'high' ? undefined : hpBand}
											style={{ width: `${Math.round(ratio * 100)}%` }}
										/>
									</div>
									<span
										className={styles.hpBarValue}
										data-band={hpBand === 'low' ? 'low' : undefined}
									>
										{unit.health}/{unit.maxHp}
									</span>
								</div>
								<CombatStatRow className={styles.hp}>
									{typeof unit.armor === 'number' ? (
										<CombatStat kind="armor" value={unit.armor} size={14} textSize="sm" muted />
									) : null}
									{unit.alive && (unit.mana > 0 || unit.maxMana > 0) ? (
										<CombatStat
											kind="mana"
											value={`${unit.mana}/${unit.maxMana || unit.mana}`}
											size={14}
											textSize="sm"
											muted
										/>
									) : null}
									{!unit.alive ? <CombatStat kind="fallen" size={14} textSize="sm" /> : null}
								</CombatStatRow>
								<UnitEffects effects={unit.effects ?? []} resists={unit.resists ?? []} />
							</div>
						);
						if (blocked) {
							return (
								<Tooltip key={unit.id} withArrow label={blocked}>
									{button}
								</Tooltip>
							);
						}
						if (!preview) {
							return button;
						}
						const amountColor = preview.lowDamage ? 'red' : undefined;
						const amountLabel =
							preview.minDamage === preview.maxDamage
								? `≈${preview.minDamage}`
								: `≈${preview.minDamage}–${preview.maxDamage}`;
						return (
							<Tooltip
								key={unit.id}
								multiline
								w={220}
								withArrow
								label={
									<Stack gap={2}>
										<Text size="xs" fw={600}>
											{preview.mode === 'heal' ? 'Прогноз лечения' : 'Прогноз урона'}
										</Text>
										<Text size="xs" c={amountColor} fw={preview.lowDamage ? 700 : undefined}>
											{amountLabel} {preview.mode === 'heal' ? 'лечения' : 'урона'}
										</Text>
										{preview.blockedLabel ? (
											<Text size="xs">
												{preview.mode === 'heal'
													? `Лечение заблокировано: ${preview.blockedLabel}`
													: `Удар заблокирован: ${preview.blockedLabel}`}
											</Text>
										) : null}
										{preview.hitChance !== null ? (
											<Text size="xs" c="dimmed">
												Попадание {preview.hitChance}%
												{preview.mode === 'damage'
													? preview.critFailChance != null
														? ` · риск провала ${preview.critFailChance}%`
														: ` · крит ${preview.critChance === null ? 'гарантирован' : `${preview.critChance}%`}`
													: ''}
											</Text>
										) : null}
										{preview.resistValue !== 0 ? (
											<Text size="xs" c="dimmed">
												Резист цели: {preview.resistValue > 0 ? '−' : '+'}
												{Math.abs(preview.resistValue)}% урона
											</Text>
										) : null}
										{preview.notes?.map((note) => (
											<Text key={note} size="xs" c="dimmed">
												{note}
											</Text>
										))}
									</Stack>
								}
							>
								{button}
							</Tooltip>
						);
					})
				)}
			</div>
		</div>
	);
};

export type TeamSideProps = {
	readonly title: ReactNode;
	readonly teamGold: number;
	readonly playerName: string;
	readonly presetName: string | null | undefined;
	readonly presetActive: boolean;
	readonly presetAlign: 'start' | 'end';
	readonly units: BattleUnit[];
	readonly allUnits: BattleUnit[];
	readonly mirror: boolean;
	readonly activeId: string | null;
	readonly legalTargets: string[];
	readonly promptHoverUnitId: string | null;
	readonly onUnitClick: (unit: BattleUnit) => void;
	readonly onInspectUnit: (unitId: string) => void;
	readonly attackPreviewFor: (unit: BattleUnit) => AttackPreview | null;
	readonly concealedHint: (unit: BattleUnit) => string | null;
	readonly damageFloats: DamageFloat[];
};

export const TeamSide = ({
	title,
	teamGold,
	playerName,
	presetName,
	presetActive,
	presetAlign,
	units,
	allUnits,
	mirror,
	activeId,
	legalTargets,
	promptHoverUnitId,
	onUnitClick,
	onInspectUnit,
	attackPreviewFor,
	concealedHint,
	damageFloats,
}: TeamSideProps) => {
	const front = units.filter((unit) => unit.row === 0);
	const back = units.filter((unit) => unit.row === 1);
	const left = mirror ? back : front;
	const right = mirror ? front : back;
	const leftLabel = mirror ? 'Задний ряд' : 'Передний ряд';
	const rightLabel = mirror ? 'Передний ряд' : 'Задний ряд';

	return (
		<div className={styles.side}>
			<div className={styles.sideTitle}>
				{title}
				<TeamWallet gold={teamGold} />
			</div>
			<PresetCallsign
				playerName={playerName}
				presetName={presetName}
				active={presetActive}
				align={presetAlign}
			/>
			<div className={styles.rows}>
				<RowColumn
					label={leftLabel}
					units={left}
					allUnits={allUnits}
					activeId={activeId}
					legalTargets={legalTargets}
					promptHoverUnitId={promptHoverUnitId}
					onUnitClick={onUnitClick}
					onInspectUnit={onInspectUnit}
					attackPreviewFor={attackPreviewFor}
					concealedHint={concealedHint}
					damageFloats={damageFloats}
				/>
				<RowColumn
					label={rightLabel}
					units={right}
					allUnits={allUnits}
					activeId={activeId}
					legalTargets={legalTargets}
					promptHoverUnitId={promptHoverUnitId}
					onUnitClick={onUnitClick}
					onInspectUnit={onInspectUnit}
					attackPreviewFor={attackPreviewFor}
					concealedHint={concealedHint}
					damageFloats={damageFloats}
				/>
			</div>
		</div>
	);
};
