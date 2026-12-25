import { Button, Group, Text, Tooltip } from '@mantine/core';

import {
	formatAbilityPreview,
	getAbilityPreview,
	type HeroAbilitySlot,
	HeroImage,
	previewCtxFromUnit,
} from '@/entities/hero';
import type { AbilityInfo, BattleState, BattleUnit, InventoryStack } from '@/entities/match';
import { BattleInventoryPanel } from '@/features/battle-inventory';

import { formatAbilityBlockReason } from '../lib/formatAbilityBlockReason';
import { liveAbilityChargeLabel } from '../lib/liveAbilityChargeLabel';
import { AbilityTags } from './AbilityTags';
import styles from './BattlePanel.module.css';

const ABILITY_TOOLTIP_STYLES = {
	tooltip: {
		background: '#1A1410',
		color: '#F2E6CE',
		fontSize: 13.5,
		lineHeight: 1.44,
		padding: '0.62rem 0.82rem',
		border: '1px solid rgba(200, 155, 75, 0.38)',
		borderRadius: 2,
		boxShadow: '0 16px 36px rgba(0, 0, 0, 0.72)',
	},
} as const;

export type BattleActionKind =
	| 'attack'
	| 'defend'
	| 'wait'
	| 'skill'
	| 'ability'
	| 'move'
	| 'item'
	| 'perk_pick'
	| 'perk_skip'
	| 'fair_buy'
	| 'fair_sell'
	| 'fair_sell_all'
	| 'fair_stop';

export type PendingMode =
	| { kind: 'attack' }
	| { kind: 'skill' }
	| { kind: 'ability'; slot: 1 | 2 | 3 | 4 | 5 }
	| { kind: 'item'; itemCode: number; target: InventoryStack['target'] }
	| null;

export type ConfirmState = {
	title: string;
	detail: string;
	isAoe: boolean;
	payload: {
		unitId: string;
		action: BattleActionKind;
		targetId?: string;
		slot?: 1 | 2 | 3 | 4 | 5;
		choice?: string;
		itemCode?: number;
		perkId?: string;
	};
};

export type BattleActionToolbarProps = {
	readonly battle: BattleState;
	readonly active: BattleUnit | null;
	readonly activeEnemies: BattleUnit[];
	readonly playerId: string | null;
	readonly isSpectator: boolean;
	readonly isMyTurn: boolean;
	readonly phase: 'combat' | 'perks' | 'fair';
	readonly busy: boolean;
	readonly economyEnabled: boolean;
	readonly isPilot: boolean;
	readonly abilities: AbilityInfo[];
	readonly abilityDocs: HeroAbilitySlot[];
	readonly skillLabel: string | null;
	readonly skillNeedsTarget: boolean;
	readonly myInventory: readonly InventoryStack[];
	readonly bagOpen: boolean;
	readonly pendingMode: PendingMode;
	readonly confirm: ConfirmState | null;
	readonly prompt: BattleState['pendingPrompt'];
	readonly cachedMyAbilities: AbilityInfo[];
	readonly cachedAbilityUnitId: string | null;
	readonly onCommitConfirm: () => void;
	readonly onCancelConfirm: () => void;
	readonly onPromptChoice: (choiceId: string) => void;
	readonly onPromptHoverUnit: (unitId: string | null) => void;
	readonly onAbilityClick: (ability: AbilityInfo) => void;
	readonly onAttackClick: () => void;
	readonly onSkillClick: () => void;
	readonly onTacticalAction: (action: 'defend' | 'move' | 'wait') => void;
	readonly onToggleBag: () => void;
	readonly onItemSelect: (stack: InventoryStack) => void;
};

export const BattleActionToolbar = ({
	battle,
	active,
	activeEnemies,
	playerId,
	isSpectator,
	isMyTurn,
	phase,
	busy,
	economyEnabled,
	isPilot,
	abilities,
	abilityDocs,
	skillLabel,
	skillNeedsTarget,
	myInventory,
	bagOpen,
	pendingMode,
	confirm,
	prompt,
	cachedMyAbilities,
	cachedAbilityUnitId,
	onCommitConfirm,
	onCancelConfirm,
	onPromptChoice,
	onPromptHoverUnit,
	onAbilityClick,
	onAttackClick,
	onSkillClick,
	onTacticalAction,
	onToggleBag,
	onItemSelect,
}: BattleActionToolbarProps) => (
	<>
		{confirm && isMyTurn && (
			<div className={styles.confirm} data-aoe={confirm.isAoe ? 'true' : undefined}>
				<Text size="sm" fw={600}>
					{confirm.title}
				</Text>
				<Text size="sm" c="var(--app-text-muted)">
					{confirm.detail}
				</Text>
				<Group gap="sm" mt={8}>
					<Button color="crimson" loading={busy} onClick={onCommitConfirm}>
						Подтвердить
					</Button>
					<Button variant="default" disabled={busy} onClick={onCancelConfirm}>
						Отмена
					</Button>
				</Group>
			</div>
		)}

		{battle.outcome === 'ongoing' && isMyTurn && active && prompt && (
			<div className={styles.prompt}>
				<Text size="sm" fw={600} mb={6}>
					{prompt.kind === 'lich_final_form' ? 'Выберите финальную форму' : 'Выберите вариант'}
				</Text>
				<div className={styles.promptOptions}>
					{prompt.options.map((option) => {
						const isFieldUnit = battle.units.some((unit) => unit.id === option.id);
						return (
							<div key={option.id} className={styles.promptOption}>
								<Button
									color="brand"
									variant="light"
									className={styles.abilityBtn}
									loading={busy}
									onClick={() => onPromptChoice(option.id)}
									onMouseEnter={() => {
										if (isFieldUnit) {
											onPromptHoverUnit(option.id);
										}
									}}
									onMouseLeave={() => onPromptHoverUnit(null)}
									fullWidth
								>
									{option.label}
								</Button>
								{option.description ? (
									<Text size="xs" c="var(--app-text-muted)" mt={4}>
										{option.description}
									</Text>
								) : null}
							</div>
						);
					})}
				</div>
			</div>
		)}

		{!isSpectator && battle.outcome === 'ongoing' && phase === 'combat' && !prompt && !confirm && (
			<div className={styles.actions} data-opponent={isMyTurn ? undefined : 'true'}>
				{pendingMode && isMyTurn ? (
					<output className={styles.targetHint}>Выберите цель · Esc — отмена</output>
				) : null}
				{!isMyTurn && active ? (
					<div className={styles.opponentTurn}>
						<span className={styles.opponentPortrait}>
							<HeroImage
								code={active.heroClassCode}
								alt={active.displayName}
								w={40}
								h={40}
								radius={0}
							/>
						</span>
						<div className={styles.opponentCopy}>
							<Text size="sm" fw={600}>
								Ходит соперник: {active.displayName}
							</Text>
							<Text size="sm" c="var(--app-text-muted)">
								Ожидание хода
							</Text>
						</div>
						<span className={styles.opponentWait} role="img" aria-label="Ожидание" />
					</div>
				) : null}
				{isMyTurn && active ? (
					<>
						{isPilot ? (
							abilities.map((ability) => {
								const selecting =
									pendingMode?.kind === 'ability' && pendingMode.slot === ability.slot;
								const doc = abilityDocs.find((slot) => slot.slot === ability.slot);
								const preview =
									active && doc
										? formatAbilityPreview(
												getAbilityPreview(
													active.heroClassCode,
													ability.slot,
													previewCtxFromUnit(
														{
															...active,
															gold: battle.teams?.[active.team]?.gold ?? 0,
															economyEnabled,
														},
														activeEnemies,
													),
												),
											)
										: null;
								const blockReason = ability.disabledReason
									? formatAbilityBlockReason(ability.disabledReason, active.mana, active.maxMana)
									: null;
								const tip = (
									<div className={styles.abilityTip}>
										<strong>{doc?.title ?? ability.label}</strong>
										{doc ? <span>{doc.body}</span> : null}
										{doc?.mechanics ? (
											<span className={styles.abilityTipMeta}>{doc.mechanics}</span>
										) : null}
										{ability.hint ? (
											<span className={styles.abilityTipMeta}>{ability.hint}</span>
										) : null}
										{preview ? <span className={styles.abilityTipMeta}>{preview}</span> : null}
										{blockReason ? (
											<span className={styles.abilityTipMeta}>{blockReason}</span>
										) : null}
									</div>
								);
								const button = (
									<Button
										variant="default"
										className={[
											ability.slot === 1 ? styles.abilityBtnPrimary : styles.abilityBtn,
											selecting ? styles.abilityBtnSelecting : null,
										]
											.filter(Boolean)
											.join(' ')}
										loading={busy}
										disabled={Boolean(ability.disabledReason)}
										onClick={() => onAbilityClick(ability)}
										leftSection={doc ? <AbilityTags tags={doc.tags} size={12} /> : undefined}
									>
										[{ability.slot}] {ability.label}
										{selecting ? ' — цель' : ''}
										{blockReason ? (
											<span className={styles.abilityBtnReason}>{blockReason}</span>
										) : null}
									</Button>
								);
								return (
									<Tooltip
										key={ability.slot}
										label={tip}
										multiline
										maw={300}
										events={{ hover: true, focus: true, touch: true }}
										styles={ABILITY_TOOLTIP_STYLES}
									>
										<span>{button}</span>
									</Tooltip>
								);
							})
						) : (
							<>
								<Button
									variant="default"
									className={[
										styles.abilityBtnPrimary,
										pendingMode?.kind === 'attack' ? styles.abilityBtnSelecting : null,
									]
										.filter(Boolean)
										.join(' ')}
									loading={busy}
									onClick={onAttackClick}
									disabled={battle.legalTargetIds.length === 0}
								>
									Атака
									{pendingMode?.kind === 'attack' ? ' — выберите цель' : ''}
								</Button>
								{skillLabel && (
									<Button
										variant="default"
										className={[
											styles.abilityBtn,
											pendingMode?.kind === 'skill' ? styles.abilityBtnSelecting : null,
										]
											.filter(Boolean)
											.join(' ')}
										loading={busy}
										onClick={onSkillClick}
										disabled={skillNeedsTarget && battle.legalSkillTargetIds.length === 0}
									>
										{skillLabel}
										{pendingMode?.kind === 'skill' ? ' — выберите цель' : ''}
									</Button>
								)}
							</>
						)}
						<Button
							variant="default"
							className={styles.tacticalBtn}
							loading={busy}
							onClick={() => onTacticalAction('defend')}
						>
							Защита
						</Button>
						<Button
							variant="default"
							className={styles.tacticalBtn}
							loading={busy}
							onClick={() => onTacticalAction('move')}
						>
							Сменить ряд
						</Button>
						<Button
							variant="default"
							className={styles.tacticalBtn}
							loading={busy}
							onClick={() => onTacticalAction('wait')}
						>
							Ждать
						</Button>
						{economyEnabled ? (
							<BattleInventoryPanel
								inventory={myInventory}
								actor={active}
								open={bagOpen}
								selectedCode={pendingMode?.kind === 'item' ? pendingMode.itemCode : null}
								busy={busy}
								onToggle={onToggleBag}
								onSelect={onItemSelect}
							/>
						) : null}
					</>
				) : (
					(cachedMyAbilities.length > 0 ? cachedMyAbilities : abilities).map((ability) => {
						const owner =
							battle?.units.find((u) => u.id === cachedAbilityUnitId) ??
							battle?.units.find((u) => u.playerId === playerId && u.alive) ??
							null;
						const label = liveAbilityChargeLabel(ability.label, owner);
						return (
							<Button
								key={`opp-${ability.slot}`}
								variant="default"
								className={ability.slot === 1 ? styles.abilityBtnPrimary : styles.abilityBtn}
								disabled
							>
								[{ability.slot}] {label}
							</Button>
						);
					})
				)}
			</div>
		)}
	</>
);
