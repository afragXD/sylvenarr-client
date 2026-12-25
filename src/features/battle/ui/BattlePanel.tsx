import { Button, Group, Modal, Text } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { useEffect, useRef, useState } from 'react';

import { getAbilityPreview, getHeroAbilities, previewCtxFromUnit } from '@/entities/hero';
import type { AbilityInfo, BattleState, BattleUnit, InventoryStack, Match } from '@/entities/match';
import { BattleFairBar, battleFairStyles } from '@/features/battle-fair';
import { legalItemTargetIds } from '@/features/battle-inventory';
import { BattlePerksPanel } from '@/features/battle-perks';
import { PlayerIdentity } from '@/shared/ui/PlayerAvatar';

import {
	type AttackPreview,
	concealedTargetLabel,
	previewAbilityOnTarget,
	previewHealFromAbilityParts,
	previewWeaponAttack,
} from '../lib/attackPreview';
import { playBattleSfxEvents, preloadUnitSfx, unlockBattleSfx } from '../lib/battleSfx';
import { playYourTurnSound, unlockTurnAudio } from '../lib/turnNotify';
import {
	type BattleActionKind,
	BattleActionToolbar,
	type ConfirmState,
	type PendingMode,
} from './BattleActionToolbar';
import { type DamageFloat, FIELD_PORTRAIT, TeamSide } from './BattleFieldGrid';
import { renderBattleLogLine } from './BattleLogLine';
import styles from './BattlePanel.module.css';
import { BattleTopBar } from './BattleTopBar';
import { type MatchResultKind, MatchResultOverlay } from './MatchResultOverlay';
import { TurnOrderStrip } from './TurnOrderStrip';
import { UnitInspectModal } from './UnitInspectModal';

type BattlePanelProps = {
	match: Match;
	playerId: string | null;
	mode?: 'player' | 'spectator';
	spectatorCount?: number;
	busy?: boolean;
	onAction?: (input: {
		unitId: string;
		action: BattleActionKind;
		targetId?: string;
		slot?: 1 | 2 | 3 | 4 | 5;
		choice?: string;
		itemCode?: number;
		perkId?: string;
	}) => void;
	onSurrender?: () => void;
	onOfferDraw?: () => void;
	onAcceptDraw?: () => void;
	onDeclineDraw?: () => void;
	/** Итог матча: реванш / навигация (AC-1). */
	onRematch?: () => void;
	onLobby?: () => void;
	onMatches?: () => void;
	onTournament?: () => void;
	/** Ждём myRating / durationSeconds после battle:ended. */
	resultMetaLoading?: boolean;
};

/**
 * Поле боя: очередь, лог справа, слоты 1–5, подтверждение, инспектор.
 */
export const BattlePanel = ({
	match,
	playerId,
	mode = 'player',
	spectatorCount,
	busy = false,
	onAction = () => undefined,
	onSurrender = () => undefined,
	onOfferDraw = () => undefined,
	onAcceptDraw = () => undefined,
	onDeclineDraw = () => undefined,
	onRematch,
	onLobby,
	onMatches,
	onTournament,
	resultMetaLoading = false,
}: BattlePanelProps) => {
	const isSpectator = mode === 'spectator';
	const liveSpectators = spectatorCount ?? match.spectatorCount ?? 0;
	const battle = match.battle;
	const [pendingMode, setPendingMode] = useState<PendingMode>(null);
	const [confirm, setConfirm] = useState<ConfirmState | null>(null);
	const [promptHoverUnitId, setPromptHoverUnitId] = useState<string | null>(null);
	const [inspectUnitId, setInspectUnitId] = useState<string | null>(null);
	const [sidesSwapped, setSidesSwapped] = useState(false);
	const [bagOpen, setBagOpen] = useState(false);
	const [surrenderOpened, surrenderHandlers] = useDisclosure(false);
	const [damageFloats, setDamageFloats] = useState<DamageFloat[]>([]);
	const [cachedMyAbilities, setCachedMyAbilities] = useState<AbilityInfo[]>([]);
	const [cachedAbilityUnitId, setCachedAbilityUnitId] = useState<string | null>(null);
	const wasMyTurnRef = useRef(false);
	const prevPhaseRef = useRef<string | null>(null);
	const logRef = useRef<HTMLDivElement>(null);
	const prevHpRef = useRef<Map<string, number> | null>(null);
	const floatSeqRef = useRef(0);

	const phase = battle?.phase ?? 'combat';
	const economyEnabled = Boolean(battle?.economyEnabled);
	const isMyTurn =
		!isSpectator &&
		Boolean(playerId) &&
		battle?.outcome === 'ongoing' &&
		(phase === 'perks'
			? Boolean(battle.perkOffers?.some((o) => o.playerId === playerId && !o.done))
			: battle.turnPlayerId === playerId);

	useEffect(() => {
		if (isSpectator) {
			return;
		}
		if (isMyTurn && !wasMyTurnRef.current && phase === 'combat') {
			playYourTurnSound();
		}
		if (!isMyTurn && phase === 'combat') {
			setPendingMode(null);
			setConfirm(null);
			setBagOpen(false);
		}
		wasMyTurnRef.current = isMyTurn;
	}, [isMyTurn, isSpectator, phase]);

	useEffect(() => {
		if (isSpectator || !battle || battle.outcome !== 'ongoing') {
			prevPhaseRef.current = phase;
			return;
		}
		const prev = prevPhaseRef.current;
		prevPhaseRef.current = phase;
		if (prev && prev !== phase && (phase === 'fair' || phase === 'perks')) {
			playYourTurnSound();
		}
	}, [battle, isSpectator, phase]);

	/** AC-5: Esc отменяет выбор цели. */
	useEffect(() => {
		if (!pendingMode) {
			return;
		}
		const onKey = (event: KeyboardEvent) => {
			if (event.key === 'Escape') {
				event.preventDefault();
				setPendingMode(null);
			}
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, [pendingMode]);

	/** AC-5: всплывающие числа урона/лечения по diff ОЗ. */
	useEffect(() => {
		if (!battle) {
			prevHpRef.current = null;
			return;
		}
		const next = new Map(battle.units.map((unit) => [unit.id, unit.health]));
		const prev = prevHpRef.current;
		prevHpRef.current = next;
		if (!prev) {
			return;
		}
		const spawned: DamageFloat[] = [];
		for (const unit of battle.units) {
			const before = prev.get(unit.id);
			if (typeof before !== 'number' || before === unit.health) {
				continue;
			}
			const delta = unit.health - before;
			floatSeqRef.current += 1;
			spawned.push({
				id: `${unit.id}-${floatSeqRef.current}`,
				unitId: unit.id,
				amount: Math.abs(delta),
				heal: delta > 0,
			});
		}
		if (spawned.length === 0) {
			return;
		}
		setDamageFloats((list) => [...list, ...spawned]);
		const timers = spawned.map((item) =>
			window.setTimeout(() => {
				setDamageFloats((list) => list.filter((entry) => entry.id !== item.id));
			}, 950),
		);
		return () => {
			for (const timer of timers) {
				window.clearTimeout(timer);
			}
		};
	}, [battle]);

	/** Свои способности на ход соперника — серый снимок последнего своего хода (AC-5). */
	useEffect(() => {
		if (!battle || battle.outcome !== 'ongoing') {
			return;
		}
		if (battle.turnPlayerId === playerId && (battle.abilities?.length ?? 0) > 0) {
			setCachedMyAbilities(battle.abilities ?? []);
			setCachedAbilityUnitId(battle.activeUnitId);
		}
	}, [battle, playerId]);

	const unitCodesKey = battle
		? [...new Set(battle.units.map((unit) => unit.heroClassCode))].sort().join(',')
		: '';
	useEffect(() => {
		if (unitCodesKey) {
			preloadUnitSfx(unitCodesKey.split(','));
		}
	}, [unitCodesKey]);

	// Первый снимок только запоминает хвост: после входа в бой старые события не звучат.
	const sfxEvents = battle?.sfxEvents;
	const lastSfxSeqRef = useRef<number | null>(null);
	useEffect(() => {
		if (!sfxEvents) {
			return;
		}
		const maxSeq = sfxEvents.reduce((max, event) => Math.max(max, event.seq), 0);
		const lastSeq = lastSfxSeqRef.current;
		lastSfxSeqRef.current = Math.max(lastSeq ?? 0, maxSeq);
		if (lastSeq === null) {
			return;
		}
		const fresh = sfxEvents.filter((event) => event.seq > lastSeq);
		if (fresh.length > 0) {
			playBattleSfxEvents(fresh);
		}
	}, [sfxEvents]);

	// Автопрокрутка журнала к последним событиям.
	const logLines = battle?.log;
	useEffect(() => {
		const el = logRef.current;
		if (el && logLines) {
			el.scrollTop = el.scrollHeight;
		}
	}, [logLines]);

	const winnerDisplayName = (() => {
		const winnerId = battle?.winnerPlayerId ?? match.winnerPlayerId;
		if (!winnerId) {
			return null;
		}
		if (winnerId === match.host.id) {
			return match.host.displayName;
		}
		if (match.guest && winnerId === match.guest.id) {
			return match.guest.displayName;
		}
		return null;
	})();

	if (!battle) {
		if (match.status === 'finished' && (isSpectator || (onRematch && onLobby && onMatches))) {
			return (
				<div className={styles.panel}>
					<div className={styles.battlefield} style={{ minHeight: '18rem' }}>
						<MatchResultOverlay
							result={resultFromMatch(match, playerId ?? '')}
							myRating={match.myRating}
							durationSeconds={match.durationSeconds}
							metaLoading={resultMetaLoading}
							busy={busy}
							isSpectator={isSpectator}
							spectatorWinnerName={winnerDisplayName}
							tournamentTitle={match.tournamentContext?.tournamentTitle ?? null}
							onTournament={onTournament}
							onRematch={onRematch}
							onLobby={onLobby}
							onMatches={onMatches}
						/>
					</div>
				</div>
			);
		}
		return <Text c="var(--app-text-muted)">Загрузка боя…</Text>;
	}

	const active = battle.units.find((unit) => unit.id === battle.activeUnitId) ?? null;
	const activeEnemies = active
		? battle.units.filter((unit) => unit.alive && unit.team !== active.team)
		: [];
	const inspectUnit =
		inspectUnitId === null
			? null
			: (battle.units.find((unit) => unit.id === inspectUnitId) ?? null);
	const drawOfferBy = battle.drawOfferByPlayerId ?? null;
	const myDrawOffer = !isSpectator && Boolean(playerId) && drawOfferBy === playerId;
	const opponentDrawOffer = !isSpectator && Boolean(drawOfferBy) && drawOfferBy !== playerId;
	const allowDrawOffer = match.rules.allowDrawOffer !== false;
	const hostUnits = battle.units.filter((unit) => unit.team === 0);
	const guestUnits = battle.units.filter((unit) => unit.team === 1);
	const hpByUnitId = new Map(
		battle.units.map((unit) => [unit.id, { health: unit.health, maxHp: unit.maxHp }]),
	);
	const abilities = battle.abilities ?? [];
	const isPilot = abilities.length > 0;
	const skillLabel = battle.skillLabel;
	const skillNeedsTarget = (battle.legalSkillTargetIds?.length ?? 0) > 0;
	const prompt = battle.pendingPrompt;
	const abilityDocs = active ? getHeroAbilities(active.heroClassCode, true).slots : [];

	const myTeam: 0 | 1 = match.host.id === playerId ? 0 : 1;
	const myInventory = battle.teams?.[myTeam]?.inventory ?? [];
	const activeFair = phase === 'fair' ? battle.fair : null;
	const fairActor = activeFair
		? (battle.units.find((u) => u.id === activeFair.traderIds[myTeam]) ??
			battle.units.find((u) => (u.enslavedOriginTeam ?? u.team) === myTeam && u.alive) ??
			null)
		: null;
	const logEntries = (() => {
		const seen = new Map<string, number>();
		return battle.log.map((line) => {
			const count = (seen.get(line) ?? 0) + 1;
			seen.set(line, count);
			return { line, key: `${count}-${line}` };
		});
	})();

	const highlightTargets = (() => {
		if (!pendingMode) {
			return [];
		}
		if (pendingMode.kind === 'attack') {
			return battle.legalTargetIds;
		}
		if (pendingMode.kind === 'skill') {
			return battle.legalSkillTargetIds ?? [];
		}
		if (pendingMode.kind === 'item' && active) {
			return legalItemTargetIds(battle.units, active, pendingMode.target, {
				itemCode: pendingMode.itemCode,
				turnOrder: battle.turnOrder,
				teams: battle.teams,
			});
		}
		if (pendingMode.kind === 'ability') {
			const ability = abilities.find((item) => item.slot === pendingMode.slot);
			return ability?.legalTargetIds ?? [];
		}
		return [];
	})();

	const openConfirm = (next: ConfirmState) => {
		setConfirm(next);
		setPendingMode(null);
	};

	const commitConfirm = () => {
		if (!confirm) {
			return;
		}
		onAction(confirm.payload);
		setConfirm(null);
	};

	/** Confirm-панель только для действий без цели (некого кликнуть на поле). */
	const requestAbilityNoTarget = (ability: AbilityInfo) => {
		if (!active) {
			return;
		}
		const doc = abilityDocs.find((slot) => slot.slot === ability.slot);
		const isAoe = Boolean(doc?.tags.includes('aoe'));
		openConfirm({
			title: ability.label,
			detail: isAoe ? 'Действие затронет несколько целей или область.' : 'Подтвердите применение.',
			isAoe,
			payload: {
				unitId: active.id,
				action: 'ability',
				slot: ability.slot,
			},
		});
	};

	const castNow = (payload: ConfirmState['payload']) => {
		setPendingMode(null);
		setConfirm(null);
		onAction(payload);
	};

	const handleAttackClick = () => {
		if (!active || !isMyTurn || prompt || phase !== 'combat') {
			return;
		}
		if (battle.legalTargetIds.length === 0) {
			return;
		}
		setPendingMode({ kind: 'attack' });
		setConfirm(null);
	};

	const handleSkillClick = () => {
		if (!active || !isMyTurn || !skillLabel || prompt || phase !== 'combat') {
			return;
		}
		if (!skillNeedsTarget) {
			openConfirm({
				title: skillLabel,
				detail: 'Действие без выбора цели.',
				isAoe: true,
				payload: { unitId: active.id, action: 'skill' },
			});
			return;
		}
		setPendingMode({ kind: 'skill' });
		setConfirm(null);
	};

	const handleAbilityClick = (ability: AbilityInfo) => {
		if (!active || !isMyTurn || prompt || ability.disabledReason || phase !== 'combat') {
			return;
		}
		if (!ability.needsTarget) {
			requestAbilityNoTarget(ability);
			return;
		}
		setPendingMode({ kind: 'ability', slot: ability.slot });
		setConfirm(null);
	};

	const castAtUnitId = (unitId: string) => {
		if (!pendingMode || !active || !isMyTurn || prompt || !highlightTargets.includes(unitId)) {
			return;
		}
		if (pendingMode.kind === 'ability') {
			const ability = abilities.find((item) => item.slot === pendingMode.slot);
			if (ability) {
				castNow({
					unitId: active.id,
					action: 'ability',
					slot: ability.slot,
					targetId: unitId,
				});
			}
			return;
		}
		if (pendingMode.kind === 'item') {
			castNow({
				unitId: active.id,
				action: 'item',
				itemCode: pendingMode.itemCode,
				targetId: unitId,
			});
			setBagOpen(false);
			return;
		}
		if (pendingMode.kind === 'attack') {
			castNow({ unitId: active.id, action: 'attack', targetId: unitId });
			return;
		}
		castNow({ unitId: active.id, action: 'skill', targetId: unitId });
	};

	const handleItemSelect = (stack: InventoryStack) => {
		if (!active || !isMyTurn || prompt || phase !== 'combat') {
			return;
		}
		if (stack.target === 'self') {
			openConfirm({
				title: stack.name,
				detail: stack.description || 'Применить на себя?',
				isAoe: false,
				payload: { unitId: active.id, action: 'item', itemCode: stack.code },
			});
			setBagOpen(false);
			return;
		}
		setPendingMode({ kind: 'item', itemCode: stack.code, target: stack.target });
		setConfirm(null);
	};

	/** AC-5: клик по юниту бьёт только в режиме цели; в режиме зрителя открывает инспектор. */
	const handleUnitClick = (unit: BattleUnit) => {
		if (isSpectator) {
			setInspectUnitId(unit.id);
			return;
		}
		if (pendingMode) {
			castAtUnitId(unit.id);
		}
	};

	const handlePromptChoice = (choiceId: string) => {
		if (!active || !isMyTurn || !prompt) {
			return;
		}
		const isItemPrompt = prompt.source === 'item';
		onAction({
			unitId: active.id,
			action: isItemPrompt ? 'item' : 'ability',
			slot: prompt.slot ?? undefined,
			choice: choiceId,
			itemCode: isItemPrompt ? (prompt.itemCode ?? undefined) : undefined,
		});
		setPendingMode(null);
		setConfirm(null);
		setPromptHoverUnitId(null);
	};

	/** CUT-2026-11-09 AC-1: невидимого нельзя выбрать — подсказка без прогноза. */
	const concealedHint = (unit: BattleUnit): string | null => {
		if (!pendingMode || !active || !isMyTurn || prompt) {
			return null;
		}
		return concealedTargetLabel(active, unit);
	};

	/** CUT AC-13 п.25: прогноз урона/лечения/попадания при наведении на цель. */
	const attackPreviewFor = (unit: BattleUnit): AttackPreview | null => {
		if (concealedHint(unit)) {
			return null;
		}
		if (!active || !pendingMode || !highlightTargets.includes(unit.id)) {
			return null;
		}
		if (pendingMode.kind === 'attack') {
			return previewWeaponAttack(active, unit, battle.attackKind ?? 'melee', {
				allUnits: battle.units,
			});
		}
		if (pendingMode.kind === 'ability') {
			const ability = abilities.find((item) => item.slot === pendingMode.slot);
			if (!ability) {
				return null;
			}
			const fromServer = previewAbilityOnTarget(active, unit, ability, battle.units);
			if (fromServer) {
				return fromServer;
			}
			// Фоллбек: формулы страницы героя (лечение и т.п. без attackKind).
			return previewHealFromAbilityParts(
				getAbilityPreview(active.heroClassCode, ability.slot, {
					...previewCtxFromUnit({
						...active,
						gold: battle.teams?.[active.team]?.gold ?? 0,
						economyEnabled,
					}),
					targetHpRatio: unit.maxHp > 0 ? unit.health / unit.maxHp : 1,
					targetLvl: unit.lvl,
					targetDamage: unit.damage,
					targetMana: unit.mana,
				}),
				unit,
			);
		}
		return null;
	};

	return (
		<div
			className={styles.panel}
			onPointerDownCapture={() => {
				unlockTurnAudio();
				unlockBattleSfx();
			}}
		>
			<BattleTopBar
				match={match}
				battle={battle}
				active={active}
				isSpectator={isSpectator}
				isMyTurn={isMyTurn}
				liveSpectators={liveSpectators}
				busy={busy}
				allowDrawOffer={allowDrawOffer}
				drawOfferBy={drawOfferBy}
				myDrawOffer={myDrawOffer}
				opponentDrawOffer={opponentDrawOffer}
				onSwapSides={() => setSidesSwapped((prev) => !prev)}
				onOfferDraw={onOfferDraw}
				onAcceptDraw={onAcceptDraw}
				onDeclineDraw={onDeclineDraw}
				onOpenSurrender={surrenderHandlers.open}
			/>

			<TurnOrderStrip
				entries={battle.turnOrder ?? []}
				stage={battle.stage}
				hpByUnitId={hpByUnitId}
				targeting={Boolean(pendingMode && isMyTurn && !prompt)}
				targetUnitIds={highlightTargets}
				onCastAtUnit={castAtUnitId}
				onInspectUnit={(unitId) => setInspectUnitId(unitId)}
			/>

			<div className={styles.battlefield}>
				{battle.outcome !== 'ongoing' && (isSpectator || (onRematch && onLobby && onMatches)) && (
					<MatchResultOverlay
						result={toMatchResultKind(battle, playerId ?? '')}
						myRating={match.myRating}
						durationSeconds={match.durationSeconds}
						metaLoading={resultMetaLoading}
						busy={busy}
						isSpectator={isSpectator}
						spectatorWinnerName={winnerDisplayName}
						tournamentTitle={match.tournamentContext?.tournamentTitle ?? null}
						onTournament={onTournament}
						onRematch={onRematch}
						onLobby={onLobby}
						onMatches={onMatches}
					/>
				)}
				<p className={styles.rowLegend}>П — передний ряд, З — задний</p>
				<div className={styles.board}>
					<div
						className={`${styles.field}${phase === 'fair' ? ` ${battleFairStyles.dimmed}` : ''}`}
					>
						{(() => {
							const leftSide = (
								<TeamSide
									key="host"
									title={
										<PlayerIdentity
											name={match.host.displayName}
											avatarUrl={match.host.avatarUrl}
											prefix="Игрок 1"
											size={FIELD_PORTRAIT}
										/>
									}
									teamGold={battle.teams?.[0]?.gold ?? 0}
									playerName={match.host.displayName}
									presetName={match.draft.hostPresetName}
									presetActive={battle.outcome === 'ongoing'}
									presetAlign={sidesSwapped ? 'end' : 'start'}
									units={hostUnits}
									allUnits={battle.units}
									mirror={!sidesSwapped}
									activeId={battle.activeUnitId}
									legalTargets={highlightTargets}
									promptHoverUnitId={promptHoverUnitId}
									onUnitClick={handleUnitClick}
									onInspectUnit={(unitId) => setInspectUnitId(unitId)}
									attackPreviewFor={attackPreviewFor}
									concealedHint={concealedHint}
									damageFloats={damageFloats}
								/>
							);
							const rightSide = (
								<TeamSide
									key="guest"
									title={
										<PlayerIdentity
											name={match.guest?.displayName ?? '…'}
											avatarUrl={match.guest?.avatarUrl}
											prefix="Игрок 2"
											size={FIELD_PORTRAIT}
										/>
									}
									teamGold={battle.teams?.[1]?.gold ?? 0}
									playerName={match.guest?.displayName ?? '…'}
									presetName={match.draft.guestPresetName}
									presetActive={battle.outcome === 'ongoing'}
									presetAlign={sidesSwapped ? 'start' : 'end'}
									units={guestUnits}
									allUnits={battle.units}
									mirror={sidesSwapped}
									activeId={battle.activeUnitId}
									legalTargets={highlightTargets}
									promptHoverUnitId={promptHoverUnitId}
									onUnitClick={handleUnitClick}
									onInspectUnit={(unitId) => setInspectUnitId(unitId)}
									attackPreviewFor={attackPreviewFor}
									concealedHint={concealedHint}
									damageFloats={damageFloats}
								/>
							);
							return sidesSwapped ? (
								<>
									{rightSide}
									{leftSide}
								</>
							) : (
								<>
									{leftSide}
									{rightSide}
								</>
							);
						})()}
					</div>
					<div className={styles.logCell}>
						<div className={styles.log} aria-live="polite" ref={logRef}>
							<Text size="sm" c="var(--app-text-muted)" mb={6}>
								Журнал
							</Text>
							{logEntries.map(({ line, key }) => (
								<span key={key}>{renderBattleLogLine(line)}</span>
							))}
						</div>
					</div>
				</div>
			</div>

			{battle.outcome === 'ongoing' &&
			phase === 'fair' &&
			battle.fair &&
			(isSpectator || fairActor) ? (
				<BattleFairBar
					fair={battle.fair}
					units={battle.units}
					myInventory={myInventory}
					hostGold={battle.teams?.[0]?.gold ?? 0}
					guestGold={battle.teams?.[1]?.gold ?? 0}
					myTeam={isSpectator ? 0 : myTeam}
					isMyTurn={!isSpectator && battle.turnPlayerId === playerId}
					busy={busy}
					hostName={match.host.displayName}
					guestName={match.guest?.displayName ?? '…'}
					onBuy={(itemCode) =>
						fairActor && onAction({ unitId: fairActor.id, action: 'fair_buy', itemCode })
					}
					onSell={(itemCode) =>
						fairActor && onAction({ unitId: fairActor.id, action: 'fair_sell', itemCode })
					}
					onSellAll={() => fairActor && onAction({ unitId: fairActor.id, action: 'fair_sell_all' })}
					onStop={() => fairActor && onAction({ unitId: fairActor.id, action: 'fair_stop' })}
				/>
			) : null}

			{battle.outcome === 'ongoing' && phase === 'perks' ? (
				isSpectator ? (
					<output className={styles.confirm}>
						<Text size="sm" fw={600}>
							Фаза выбора особых навыков
						</Text>
						<Text size="sm" c="var(--app-text-muted)">
							Бойцы втайне выбирают усиления для своих героев. Бой продолжится автоматически.
						</Text>
					</output>
				) : (
					<BattlePerksPanel
						offers={battle.perkOffers ?? []}
						units={battle.units}
						playerId={playerId ?? ''}
						busy={busy}
						onPick={(unitId, perkId) => onAction({ unitId, action: 'perk_pick', perkId })}
						onSkip={(unitId) => onAction({ unitId, action: 'perk_skip' })}
					/>
				)
			) : null}

			<BattleActionToolbar
				battle={battle}
				active={active}
				activeEnemies={activeEnemies}
				playerId={playerId}
				isSpectator={isSpectator}
				isMyTurn={isMyTurn}
				phase={phase}
				busy={busy}
				economyEnabled={economyEnabled}
				isPilot={isPilot}
				abilities={abilities}
				abilityDocs={abilityDocs}
				skillLabel={skillLabel}
				skillNeedsTarget={skillNeedsTarget}
				myInventory={myInventory}
				bagOpen={bagOpen}
				pendingMode={pendingMode}
				confirm={confirm}
				prompt={prompt}
				cachedMyAbilities={cachedMyAbilities}
				cachedAbilityUnitId={cachedAbilityUnitId}
				onCommitConfirm={commitConfirm}
				onCancelConfirm={() => setConfirm(null)}
				onPromptChoice={handlePromptChoice}
				onPromptHoverUnit={setPromptHoverUnitId}
				onAbilityClick={handleAbilityClick}
				onAttackClick={handleAttackClick}
				onSkillClick={handleSkillClick}
				onTacticalAction={(action) => {
					if (!active) {
						return;
					}
					setPendingMode(null);
					setConfirm(null);
					onAction({ unitId: active.id, action });
				}}
				onToggleBag={() => {
					setBagOpen((v) => !v);
					setPendingMode(null);
					setConfirm(null);
				}}
				onItemSelect={handleItemSelect}
			/>

			<UnitInspectModal
				unit={inspectUnit}
				economyEnabled={economyEnabled}
				onClose={() => setInspectUnitId(null)}
			/>

			<Modal
				opened={surrenderOpened}
				onClose={surrenderHandlers.close}
				title="Сдаться"
				centered
				radius={0}
			>
				<Text size="sm" mb="md">
					Матч завершится поражением.
				</Text>
				<Group justify="flex-end" gap="sm">
					<Button variant="default" radius={0} onClick={surrenderHandlers.close} disabled={busy}>
						Отмена
					</Button>
					<Button
						radius="xs"
						loading={busy}
						styles={{
							root: {
								background: 'var(--crimson-vow, #E04F5F)',
								color: '#07080C',
								border: '1px solid rgba(224, 79, 95, 0.7)',
							},
						}}
						onClick={() => {
							surrenderHandlers.close();
							onSurrender();
						}}
					>
						Сдаться
					</Button>
				</Group>
			</Modal>
		</div>
	);
};

const toMatchResultKind = (battle: BattleState, playerId: string): MatchResultKind => {
	if (battle.outcome === 'draw') {
		return 'draw';
	}
	if (battle.winnerPlayerId === playerId) {
		return 'win';
	}
	return 'loss';
};

const resultFromMatch = (match: Match, playerId: string): MatchResultKind => {
	if (!match.winnerPlayerId) {
		return 'draw';
	}
	if (match.winnerPlayerId === playerId) {
		return 'win';
	}
	return 'loss';
};
