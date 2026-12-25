// Автоматически синхронизировано скриптом `bun run sync-contracts` из sylvenarr-service.
export type HeroDupesMode = 'allow' | 'uniqueTeam' | 'uniqueMatch';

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
