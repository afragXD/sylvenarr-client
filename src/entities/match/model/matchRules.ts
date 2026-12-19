export type HeroDupesMode = 'allow' | 'uniqueTeam' | 'uniqueMatch';

const HERO_DUPES_MODES: ReadonlySet<string> = new Set(['allow', 'uniqueTeam', 'uniqueMatch']);

export type MatchRules = {
	initialTeamSize: number;
	maxTeamSize: number;
	maxRowSize: number;
	maxRounds: number;
	/** Множитель стартового HP (0.5 = 50%). */
	healthBonus: number;
	/** Стартовый уровень юнитов в бою (1–30). */
	startingLevel: number;
	fairEnabled: boolean;
	fairFrequency: number;
	shopSize: number;
	goldBonus: number;
	/** Дубли классов в draft (не касается саммонов/эволюций). */
	heroDupes: HeroDupesMode;
	/** false = товарищеский матч без изменения ПТС. */
	rated: boolean;
	/** Разрешены ли сохранённые пресеты отряда на драфте. */
	presetsAllowed: boolean;
	/** Разрешено ли предложение ничьей по соглашению в бою. */
	allowDrawOffer: boolean;
	/** Разрешено ли наблюдение за боем в реальном времени. */
	spectatorsAllowed: boolean;
	/** Коды запрещённых классов героев. */
	bannedHeroCodes: string[];
};

export const DEFAULT_MATCH_RULES: MatchRules = {
	initialTeamSize: 3,
	maxTeamSize: 8,
	maxRowSize: 4,
	maxRounds: 20,
	healthBonus: 0.65,
	startingLevel: 1,
	fairEnabled: false,
	fairFrequency: 5,
	shopSize: 8,
	goldBonus: 1,
	heroDupes: 'allow',
	rated: true,
	presetsAllowed: true,
	allowDrawOffer: true,
	spectatorsAllowed: true,
	bannedHeroCodes: [],
};

export const MATCH_RULES_LIMITS = {
	initialTeamSize: { min: 1, max: 6 },
	maxTeamSize: { min: 2, max: 8 },
	maxRowSize: { min: 1, max: 4 },
	maxRounds: { min: 5, max: 40, step: 5 },
	healthPercent: { min: 25, max: 100, step: 5 },
	startingLevel: { min: 1, max: 30, step: 1 },
	fairFrequency: { min: 3, max: 10 },
	shopSize: { min: 4, max: 12 },
	goldBonus: { min: 0.5, max: 2, step: 0.25 },
} as const;

export type RulesPresetId = 'classic' | 'fast' | 'siege' | 'custom';

export const RULES_PRESETS: Record<
	Exclude<RulesPresetId, 'custom'>,
	Pick<
		MatchRules,
		'initialTeamSize' | 'maxTeamSize' | 'maxRowSize' | 'maxRounds' | 'healthBonus' | 'startingLevel'
	>
> = {
	classic: {
		initialTeamSize: 3,
		maxTeamSize: 8,
		maxRowSize: 4,
		maxRounds: 20,
		healthBonus: 0.65,
		startingLevel: 1,
	},
	fast: {
		initialTeamSize: 3,
		maxTeamSize: 6,
		maxRowSize: 3,
		maxRounds: 10,
		healthBonus: 0.35,
		startingLevel: 1,
	},
	siege: {
		initialTeamSize: 3,
		maxTeamSize: 6,
		maxRowSize: 3,
		maxRounds: 30,
		healthBonus: 0.75,
		startingLevel: 1,
	},
};

export function healthBonusToPercent(bonus: number): number {
	return Math.round(bonus * 100);
}

export function healthPercentToBonus(percent: number): number {
	return Math.round(percent) / 100;
}

function normalizeHeroDupes(value: unknown): HeroDupesMode {
	return typeof value === 'string' && HERO_DUPES_MODES.has(value)
		? (value as HeroDupesMode)
		: DEFAULT_MATCH_RULES.heroDupes;
}

export type ValidateMatchRulesResult =
	| { ok: true; rules: MatchRules }
	| { ok: false; message: string };

/**
 * Клиентская валидация (зеркало сервера).
 */
export function validateMatchRules(input: MatchRules): ValidateMatchRulesResult {
	const {
		initialTeamSize,
		maxTeamSize,
		maxRowSize,
		maxRounds,
		healthBonus,
		startingLevel,
		fairEnabled,
		fairFrequency,
		shopSize,
		goldBonus,
		heroDupes,
		rated,
		presetsAllowed,
		allowDrawOffer,
		spectatorsAllowed,
		bannedHeroCodes,
	} = input;

	if (
		!Number.isInteger(initialTeamSize) ||
		initialTeamSize < MATCH_RULES_LIMITS.initialTeamSize.min ||
		initialTeamSize > MATCH_RULES_LIMITS.initialTeamSize.max
	) {
		return { ok: false, message: 'Некорректный стартовый размер отряда' };
	}
	if (
		!Number.isInteger(maxTeamSize) ||
		maxTeamSize < MATCH_RULES_LIMITS.maxTeamSize.min ||
		maxTeamSize > MATCH_RULES_LIMITS.maxTeamSize.max
	) {
		return { ok: false, message: 'Некорректный максимум команды' };
	}
	if (
		!Number.isInteger(maxRowSize) ||
		maxRowSize < MATCH_RULES_LIMITS.maxRowSize.min ||
		maxRowSize > MATCH_RULES_LIMITS.maxRowSize.max
	) {
		return { ok: false, message: 'Некорректный размер ряда' };
	}
	if (
		!Number.isInteger(maxRounds) ||
		maxRounds < MATCH_RULES_LIMITS.maxRounds.min ||
		maxRounds > MATCH_RULES_LIMITS.maxRounds.max
	) {
		return { ok: false, message: 'Некорректный лимит раундов' };
	}
	const pct = healthBonusToPercent(healthBonus);
	if (
		pct < MATCH_RULES_LIMITS.healthPercent.min ||
		pct > MATCH_RULES_LIMITS.healthPercent.max ||
		pct % MATCH_RULES_LIMITS.healthPercent.step !== 0
	) {
		return { ok: false, message: 'Некорректное стартовое здоровье' };
	}
	if (
		!Number.isInteger(startingLevel) ||
		startingLevel < MATCH_RULES_LIMITS.startingLevel.min ||
		startingLevel > MATCH_RULES_LIMITS.startingLevel.max
	) {
		return { ok: false, message: 'Некорректный стартовый уровень' };
	}
	if (initialTeamSize > maxTeamSize) {
		return {
			ok: false,
			message: 'Стартовый размер отряда не может быть больше максимума команды',
		};
	}
	if (initialTeamSize > maxRowSize * 2) {
		return {
			ok: false,
			message: 'Стартовый размер отряда не помещается в два ряда',
		};
	}

	return {
		ok: true,
		rules: {
			initialTeamSize,
			maxTeamSize,
			maxRowSize,
			maxRounds,
			healthBonus: healthPercentToBonus(pct),
			startingLevel,
			fairEnabled: Boolean(fairEnabled),
			fairFrequency: Math.min(
				MATCH_RULES_LIMITS.fairFrequency.max,
				Math.max(MATCH_RULES_LIMITS.fairFrequency.min, Math.round(fairFrequency)),
			),
			shopSize: Math.min(
				MATCH_RULES_LIMITS.shopSize.max,
				Math.max(MATCH_RULES_LIMITS.shopSize.min, Math.round(shopSize)),
			),
			goldBonus: snapGoldBonus(goldBonus),
			heroDupes: normalizeHeroDupes(heroDupes),
			rated: typeof rated === 'boolean' ? rated : DEFAULT_MATCH_RULES.rated,
			presetsAllowed:
				typeof presetsAllowed === 'boolean' ? presetsAllowed : DEFAULT_MATCH_RULES.presetsAllowed,
			allowDrawOffer:
				typeof allowDrawOffer === 'boolean' ? allowDrawOffer : DEFAULT_MATCH_RULES.allowDrawOffer,
			spectatorsAllowed:
				typeof spectatorsAllowed === 'boolean'
					? spectatorsAllowed
					: DEFAULT_MATCH_RULES.spectatorsAllowed,
			bannedHeroCodes: Array.isArray(bannedHeroCodes)
				? [...new Set(bannedHeroCodes.map((code) => String(code).trim()).filter(Boolean))].slice(
						0,
						20,
					)
				: [],
		},
	};
}

function snapGoldBonus(value: number): number {
	const { min, max, step } = MATCH_RULES_LIMITS.goldBonus;
	const clamped = Math.min(max, Math.max(min, value));
	const steps = Math.round((clamped - min) / step);
	return Math.round((min + steps * step) * 100) / 100;
}

export function detectPreset(rules: MatchRules): RulesPresetId {
	if (
		rules.fairEnabled ||
		rules.fairFrequency !== DEFAULT_MATCH_RULES.fairFrequency ||
		rules.shopSize !== DEFAULT_MATCH_RULES.shopSize ||
		rules.goldBonus !== DEFAULT_MATCH_RULES.goldBonus
	) {
		return 'custom';
	}
	for (const id of ['classic', 'fast', 'siege'] as const) {
		const preset = RULES_PRESETS[id];
		if (
			rules.initialTeamSize === preset.initialTeamSize &&
			rules.maxTeamSize === preset.maxTeamSize &&
			rules.maxRowSize === preset.maxRowSize &&
			rules.maxRounds === preset.maxRounds &&
			healthBonusToPercent(rules.healthBonus) === healthBonusToPercent(preset.healthBonus) &&
			rules.startingLevel === preset.startingLevel
		) {
			return id;
		}
	}
	return 'custom';
}

export function applyPreset(id: Exclude<RulesPresetId, 'custom'>, base: MatchRules): MatchRules {
	return {
		...base,
		...RULES_PRESETS[id],
		// Пресеты всегда сбрасывают экономику в выкл. (CUT-2026-11-03b T14).
		fairEnabled: false,
		fairFrequency: DEFAULT_MATCH_RULES.fairFrequency,
		shopSize: DEFAULT_MATCH_RULES.shopSize,
		goldBonus: DEFAULT_MATCH_RULES.goldBonus,
	};
}

export function formatRulesSummary(rules: MatchRules): string {
	const hp = healthBonusToPercent(rules.healthBonus);
	const lvl = rules.startingLevel > 1 ? ` · ур. ${rules.startingLevel}` : '';
	const ratedMark = rules.rated ? '' : ' · товарищеский';
	const presetsMark = rules.presetsAllowed === false ? ' · без пресетов' : '';
	const drawMark = rules.allowDrawOffer === false ? ' · без ничьих' : '';
	const specMark = rules.spectatorsAllowed === false ? ' · без зрителей' : '';
	const bansMark =
		rules.bannedHeroCodes && rules.bannedHeroCodes.length > 0
			? ` · банов: ${rules.bannedHeroCodes.length}`
			: '';
	const base = `Отряд ${rules.initialTeamSize}/${rules.maxTeamSize} · ряд ${rules.maxRowSize} · ${rules.maxRounds} р. · ОЗ ${hp}%${lvl}${ratedMark}${presetsMark}${drawMark}${specMark}${bansMark}`;
	if (rules.heroDupes === 'uniqueTeam') {
		return `${base} · без дублей`;
	}
	if (rules.heroDupes === 'uniqueMatch') {
		return `${base} · уникальны в матче`;
	}
	return base;
}

/**
 * AC-7: правила словами для лобби / ожидания.
 * Пример: «3 героя из 8 слотов · до 4 в ряду · 20 раундов · старт с 65 % здоровья».
 */
export function formatRulesPlain(rules: MatchRules): string {
	const hp = healthBonusToPercent(rules.healthBonus);
	const heroWord =
		rules.initialTeamSize === 1 ? 'герой' : rules.initialTeamSize < 5 ? 'героя' : 'героев';
	const parts = [
		`${rules.initialTeamSize} ${heroWord} из ${rules.maxTeamSize} слотов`,
		`до ${rules.maxRowSize} в ряду`,
		`${rules.maxRounds} раундов`,
		`старт с ${hp} % здоровья`,
	];
	if (rules.startingLevel > 1) {
		parts.push(`старт с ур. ${rules.startingLevel}`);
	}
	if (!rules.rated) {
		parts.push('товарищеский');
	}
	if (rules.presetsAllowed === false) {
		parts.push('без пресетов');
	}
	if (rules.allowDrawOffer === false) {
		parts.push('без предложения ничьей');
	}
	if (rules.spectatorsAllowed === false) {
		parts.push('без зрителей');
	}
	if (rules.bannedHeroCodes && rules.bannedHeroCodes.length > 0) {
		parts.push(`запрещено героев: ${rules.bannedHeroCodes.length}`);
	}
	if (rules.heroDupes === 'uniqueTeam') {
		parts.push('без дублей в отряде');
	}
	if (rules.heroDupes === 'uniqueMatch') {
		parts.push('классы уникальны в матче');
	}
	return parts.join(' · ');
}
