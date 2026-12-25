import type { PreviewPart } from '@/entities/hero';
import type { AbilityInfo, AttackKind, BattleUnit } from '@/entities/match';

/**
 * Клиентская оценка удара/лечения по цели (CUT AC-13 п.25).
 * Дублирует формулы сервера (damage.ts / effects/index.ts): броня, пробитие,
 * тип атаки, перки, эффекты, резисты/варды и целевые модификаторы.
 */
export type AttackPreview = {
	mode: 'damage' | 'heal';
	/** Шанс попадания, %; null — не применяется (лечение). */
	hitChance: number | null;
	minDamage: number;
	maxDamage: number;
	/** Шанс крита, %; null — гарантированный крит из банка (при luck >= 0) или не применимо. */
	critChance: number | null;
	/** Шанс критического провала, % (при luck < 0); null — нет риска провала. */
	critFailChance?: number | null;
	blockedLabel: string | null;
	resistValue: number;
	source: string | null;
	/** CUT: урон 0 или &lt; 10 — красным. */
	lowDamage: boolean;
	/** Дополнительные заметки для тултипа (серии ударов, сплеш, казнь, метка и т.д.). */
	notes?: string[];
};

export type DamagePreviewOpts = {
	readonly damageMult?: number;
	readonly armorIgnore?: number;
	readonly source?: string;
	readonly accuracyPenalty?: number;
	readonly critChanceBonus?: number;
	readonly forceHit?: boolean;
	readonly evadeCoef?: number;
	readonly deadUnitsCount?: number;
	readonly allUnits?: readonly BattleUnit[];
	readonly luckOverride?: number;
	readonly notes?: string[];
};

const UNDEAD_CODES = new Set([
	'Archlich',
	'GhostWarrior',
	'Dracolich',
	'Zombie',
	'SkeletonChampion',
	'Specter',
]);

const DEMON_CODES = new Set(['DemonLord', 'Witch', 'Incub']);

const HOLY_CODES = new Set(['Paladin', 'Patriarch', 'Abbess', 'Angel']);

/** Нелюди (синхронизировано с sylvenarr-service/src/game/combat/races.ts). */
const UNHUMAN_CODES = new Set([
	'Titan',
	'OrcKing',
	'GoblinShaman',
	'GoblinTrapper',
	'Herbalist',
	'Pyro',
	'Mermaid',
	'Knight',
]);

function isUnholyClass(code: string): boolean {
	return UNDEAD_CODES.has(code) || DEMON_CODES.has(code);
}

function isHolyClass(code: string): boolean {
	return HOLY_CODES.has(code);
}

function isUnhumanClass(code: string): boolean {
	return UNHUMAN_CODES.has(code);
}

function hasEffect(unit: BattleUnit, id: string): boolean {
	return (unit.effects ?? []).some((effect) => effect.id === id);
}

function hasPerk(unit: BattleUnit, perkId: string): boolean {
	return (unit.perks ?? []).includes(perkId);
}

/** Python round (banker's rounding) — как pyRound на сервере для Патриарха. */
function pyRound(value: number): number {
	const floor = Math.floor(value);
	const diff = value - floor;
	if (Math.abs(diff - 0.5) < 1e-9) {
		return floor % 2 === 0 ? floor : floor + 1;
	}
	return Math.round(value);
}

/** Наведение на чужого невидимого: без прогноза урона. */
export function concealedTargetLabel(
	actor: { readonly id: string } | null,
	unit: {
		readonly id: string;
		readonly alive: boolean;
		readonly effects: readonly { id: string }[];
	},
): string | null {
	if (!actor || !unit.alive || unit.id === actor.id) {
		return null;
	}
	if (!unit.effects.some((effect) => effect.id === 'INVISIBLE')) {
		return null;
	}
	return 'Нельзя: цель невидима';
}

/** Fallback, если abilityMeta не передала previewSource (магия без source → FIRE). */
const SOURCE_BY_KIND: Record<AttackKind, string> = {
	melee: 'WEAPON',
	ranged: 'ARROWS',
	magic: 'FIRE',
};

/** Жизнь на нитке: +1% урона за 1% потерянного ОЗ, кап +75%. */
function lifeThreadDamageMult(attacker: BattleUnit): number {
	if (!hasEffect(attacker, 'LIFE_THREAD') || attacker.maxHp <= 0) {
		return 1;
	}
	const missing = Math.max(0, 1 - attacker.health / attacker.maxHp);
	return 1 + Math.min(0.75, missing);
}

/** Перки на множитель урона (синхронизировано с perkDamageMult в damage.ts). */
function perkDamageMult(
	attacker: BattleUnit,
	defender: BattleUnit,
	kind: AttackKind,
	deadUnitsCount: number,
): number {
	let mult = 1;
	if (hasPerk(attacker, 'CORPSE_BONUS') && deadUnitsCount > 0) {
		mult *= 1 + 0.15 * deadUnitsCount;
	}
	if (kind === 'melee') {
		if (hasPerk(attacker, 'DARK_CREATURES_SLAYER') && isUnholyClass(defender.heroClassCode)) {
			mult *= 1.2;
		}
		if (hasPerk(attacker, 'NONHUMAN_SLAYER') && isUnhumanClass(defender.heroClassCode)) {
			mult *= 1.2;
		}
	}
	return mult;
}

/** Порт tryEvade(): forceHit, dodgeBank, иначе miss = dodge + evadeCoef + 95 − accuracy + penalty. */
function previewHitChance(
	attacker: BattleUnit,
	defender: BattleUnit,
	opts: Pick<DamagePreviewOpts, 'forceHit' | 'evadeCoef' | 'accuracyPenalty'> = {},
): number {
	if (opts.forceHit) {
		return 100;
	}
	if ((defender.dodgeBank ?? 0) > 0) {
		return 0;
	}
	const evadeMod = opts.evadeCoef ?? 1;
	const missChance =
		defender.dodge + evadeMod + 95 - attacker.accuracy + (opts.accuracyPenalty ?? 0);
	return Math.max(0, Math.min(100, 100 - missChance));
}

function applyResist(
	defender: BattleUnit,
	source: string,
	minRaw: number,
	maxRaw: number,
): Pick<AttackPreview, 'minDamage' | 'maxDamage' | 'blockedLabel' | 'resistValue'> {
	const resist = (defender.resists ?? []).find((row) => row.source === source);
	let blockedLabel: string | null = null;
	if (resist?.immune) {
		blockedLabel = 'иммунитет';
	} else if (resist?.wardCharges != null && resist.wardCharges > 0) {
		blockedLabel = `вард ×${resist.wardCharges}`;
	}
	const resistValue = resist?.value ?? 0;
	const multiplier =
		resistValue > 0 ? Math.max(0, 1 - resistValue / 100) : 1 + Math.abs(resistValue) / 100;
	return {
		minDamage: Math.max(0, Math.round(minRaw * multiplier)),
		maxDamage: Math.max(0, Math.round(maxRaw * multiplier)),
		blockedLabel,
		resistValue,
	};
}

/**
 * Оценка урона оружием / способностью с тем же kind (и опциональным mult / ignore).
 */
export function previewWeaponAttack(
	attacker: BattleUnit,
	defender: BattleUnit,
	kind: AttackKind,
	opts: DamagePreviewOpts = {},
): AttackPreview {
	const hitChance = previewHitChance(attacker, defender, opts);
	const unitPenetration = Math.max(0, attacker.armorPenetration ?? 0);
	const armorIgnore = Math.min(1, Math.max(0, (opts.armorIgnore ?? 0) + unitPenetration));
	const armor = defender.armor * (1 - armorIgnore);
	const deadUnitsCount =
		opts.deadUnitsCount ?? (opts.allUnits ? opts.allUnits.filter((u) => !u.alive).length : 0);
	const damageMult =
		(opts.damageMult ?? 1) *
		lifeThreadDamageMult(attacker) *
		perkDamageMult(attacker, defender, kind, deadUnitsCount);

	let minBase: number;
	let maxBase: number;
	if (kind === 'magic') {
		minBase = Math.max(1, Math.round(attacker.power * 0.8 - 3 - armor * 0.15));
		maxBase = Math.max(1, Math.round(attacker.power * 0.8 + 3 - armor * 0.15));
	} else if (kind === 'ranged') {
		minBase = Math.max(1, Math.round(attacker.damage - armor * 0.5));
		maxBase = Math.max(1, Math.round(attacker.damage - armor * 0.5 + 2));
	} else {
		minBase = Math.max(1, Math.round(attacker.damage - armor));
		maxBase = Math.max(1, Math.round(attacker.damage - armor + 2));
	}

	const minRaw = Math.max(1, Math.round(minBase * damageMult));
	const maxRaw = Math.max(1, Math.round(maxBase * damageMult));
	const source = opts.source ?? SOURCE_BY_KIND[kind];
	const resist = applyResist(defender, source, minRaw, maxRaw);
	const minDamage = resist.blockedLabel ? 0 : resist.minDamage;
	const maxDamage = resist.blockedLabel ? 0 : resist.maxDamage;

	const effectiveLuck = opts.luckOverride ?? attacker.luck;
	let critChance: number | null;
	let critFailChance: number | null = null;
	if (effectiveLuck < 0) {
		// При отрицательной удаче движок игнорирует critBank и бросает |luck|% на крит-провал.
		critChance = 0;
		critFailChance = Math.min(100, Math.abs(effectiveLuck));
	} else if (attacker.critBank > 0) {
		critChance = null;
	} else {
		critChance = Math.min(100, Math.max(0, effectiveLuck + (opts.critChanceBonus ?? 0)));
	}

	return {
		mode: 'damage',
		hitChance: Math.round(hitChance),
		minDamage,
		maxDamage,
		critChance,
		critFailChance,
		blockedLabel: resist.blockedLabel,
		resistValue: resist.resistValue,
		source,
		// CUT-2026-11-05 AC-9: при полном блоке показываем «0» красным.
		lowDamage: Boolean(resist.blockedLabel) || maxDamage < 10 || minDamage < 10,
		notes: opts.notes && opts.notes.length > 0 ? opts.notes : undefined,
	};
}

/** Превью лечения (с учётом INTERDICT, BLESSED, healRate и капа maxHp − health). */
export function previewHeal(
	min: number,
	max: number,
	target?: BattleUnit,
	notes?: string[],
): AttackPreview {
	if (target && hasEffect(target, 'INTERDICT')) {
		return {
			mode: 'heal',
			hitChance: null,
			minDamage: 0,
			maxDamage: 0,
			critChance: null,
			critFailChance: null,
			blockedLabel: 'запрет лечения',
			resistValue: 0,
			source: null,
			lowDamage: true,
			notes: notes && notes.length > 0 ? notes : undefined,
		};
	}

	let lo = Math.max(0, Math.round(min));
	let hi = Math.max(lo, Math.round(max));

	if (target) {
		const blessed = (target.effects ?? []).find((effect) => effect.id === 'BLESSED');
		if (blessed && typeof blessed.power === 'number' && blessed.power !== 0) {
			lo = Math.round(lo * (1 + blessed.power));
			hi = Math.round(hi * (1 + blessed.power));
		}
		const rate = target.healRate ?? 1;
		if (rate !== 1) {
			lo = Math.round(lo * rate);
			hi = Math.round(hi * rate);
		}
		const missingHp = Math.max(0, target.maxHp - target.health);
		lo = Math.min(lo, missingHp);
		hi = Math.min(hi, missingHp);
	}

	return {
		mode: 'heal',
		hitChance: null,
		minDamage: lo,
		maxDamage: hi,
		critChance: null,
		critFailChance: null,
		blockedLabel: null,
		resistValue: 0,
		source: null,
		lowDamage: false,
		notes: notes && notes.length > 0 ? notes : undefined,
	};
}

/**
 * Фоллбек превью лечения из частей getAbilityPreview.
 * null parts / без heal|healRange → null (не падать на .find).
 */
export function previewHealFromAbilityParts(
	parts: PreviewPart[] | null,
	target?: BattleUnit,
): AttackPreview | null {
	if (!parts) {
		return null;
	}
	const healExact = parts.find((part) => part.kind === 'heal');
	if (healExact && healExact.kind === 'heal') {
		return previewHeal(healExact.value, healExact.value, target);
	}
	const healRange = parts.find((part) => part.kind === 'healRange');
	if (healRange && healRange.kind === 'healRange') {
		return previewHeal(healRange.min, healRange.max, target);
	}
	return null;
}

/** Оценка по AbilityInfo: урон (attackKind) или явное лечение + целевые модификаторы. */
export function previewAbilityOnTarget(
	attacker: BattleUnit,
	defender: BattleUnit,
	ability: AbilityInfo,
	allUnits?: readonly BattleUnit[],
): AttackPreview | null {
	const attackerLvl = attacker.lvl ?? 1;
	const defenderLvl = defender.lvl ?? 1;

	// Патриарх слот 2: лечение зависит от уровня цели (target.lvl * 4), не от статического actor.lvl.
	if (attacker.heroClassCode === 'Patriarch' && ability.slot === 2) {
		const lo = pyRound(attacker.power * 0.5);
		const hi = pyRound(attacker.power * 0.6);
		const flat = attackerLvl * 2 + defenderLvl * 4;
		return previewHeal(flat + Math.min(lo, hi), flat + Math.max(lo, hi), defender);
	}

	// Ангел слот 1: лечение ×2 цели, крит ×1.5 (не по нежити/демонам), риск провала при luck < 0.
	if (attacker.heroClassCode === 'Angel' && ability.slot === 1) {
		let base = Math.floor(attacker.power / 2);
		const notes: string[] = [];
		const unholy = isUnholyClass(defender.heroClassCode);
		if (unholy) {
			notes.push('нежить/демон: без крита лечения');
		} else if (attacker.critBank > 0 && attacker.luck >= 0) {
			base = Math.round(base * 1.5);
			notes.push('крит лечения ×1.5 (банк)');
		} else if (attacker.luck > 0) {
			notes.push(`крит лечения ×1.5 (${Math.min(100, attacker.luck)}%)`);
		}
		if (attacker.luck < 0) {
			notes.push(`риск провала ${Math.min(100, Math.abs(attacker.luck))}%: урон Светом`);
		}
		return previewHeal(base, base, defender, notes);
	}

	if (typeof ability.previewHealMin === 'number' && typeof ability.previewHealMax === 'number') {
		return previewHeal(ability.previewHealMin, ability.previewHealMax, defender);
	}
	if (!ability.attackKind) {
		return null;
	}

	let damageMult = ability.previewDamageMult ?? 1;
	let armorIgnore = ability.previewArmorIgnore ?? 0;
	let accuracyPenalty = ability.previewAccuracyPenalty ?? 0;
	let critChanceBonus = 0;
	let luckOverride: number | undefined;
	const notes: string[] = [];

	const code = attacker.heroClassCode;
	const slot = ability.slot;

	// Целевые модификаторы и заметки о сериях/сплеше.
	if (code === 'Antipaladin' && slot === 5) {
		if (isHolyClass(defender.heroClassCode)) {
			damageMult *= 1.2;
			notes.push('×1.2 по святым');
		}
		notes.push('таран сквозь цель');
	} else if (code === 'Antipaladin' && slot === 2) {
		const hits = 3 + Math.floor(attackerLvl / 5);
		notes.push(`×${hits} ударов (−5% точности за удар)`);
	} else if (code === 'Detective' && slot === 1 && hasEffect(defender, 'MARKED')) {
		luckOverride = Math.min(80, attacker.luck * 2);
		notes.push('метка: удача ×2');
	} else if (code === 'Dracolich' && slot === 5) {
		if (hasEffect(defender, 'MARKED')) {
			armorIgnore = Math.max(armorIgnore, 0.75);
			notes.push('метка: игнор 75% брони');
		}
		if (defender.maxHp > 0 && defender.health < defender.maxHp * 0.2) {
			notes.push('казнь (<20% ОЗ)');
		}
	} else if (
		code === 'Inquisitor' &&
		slot === 1 &&
		defender.maxHp > 0 &&
		defender.health < defender.maxHp * 0.33
	) {
		const bonus = 14 + attackerLvl;
		critChanceBonus += bonus;
		notes.push(`азарт добивания: +${bonus}% крита`);
	} else if (code === 'Marauder' && slot === 1 && hasEffect(defender, 'MARKED')) {
		damageMult *= 1.25;
		notes.push('метка: ×1.25 урона');
	} else if (code === 'Pyro' && slot === 2 && hasEffect(defender, 'BURNING')) {
		const bonus = 10 + attackerLvl;
		const burnMult = 1 + bonus / 40;
		damageMult *= burnMult;
		notes.push(`горение: ×${burnMult.toFixed(2)} урона`);
	} else if (code === 'Zombie' && slot === 1 && hasEffect(defender, 'MARKED')) {
		accuracyPenalty -= 25;
		notes.push('метка: +25 точности');
	} else if (code === 'Paladin' && slot === 1) {
		notes.push('×2 удара');
	} else if (code === 'Paladin' && slot === 4) {
		if (isUnholyClass(defender.heroClassCode)) {
			damageMult *= 1.25;
			notes.push('×1.25 по нежити и демонам');
		}
		notes.push('удар по колонне');
	} else if (code === 'Archlich' && slot === 1) {
		const extraCount = Math.max(1, Math.floor(attackerLvl / 5) + 1);
		notes.push(`сплеш до +${extraCount} цел. (1 МР/цель)`);
	} else if (code === 'Knight' && slot === 1) {
		notes.push(`сплеш по заднему ряду ×0.6 (${50 + 2 * attackerLvl}%)`);
	} else if (code === 'OrcKing' && slot === 4) {
		notes.push('×2 удара');
	}

	return previewWeaponAttack(attacker, defender, ability.attackKind, {
		damageMult,
		armorIgnore,
		source: ability.previewSource,
		accuracyPenalty,
		critChanceBonus,
		luckOverride,
		allUnits,
		notes,
	});
}
