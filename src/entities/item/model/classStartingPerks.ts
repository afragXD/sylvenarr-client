// Автоматически синхронизировано скриптом `bun run sync-contracts` из sylvenarr-service.
/** Стартовые перки класса при включённой ярмарке (зеркало service class-setup). */
const BASE = ['MISC'] as const;

const CLASS_STARTING_PERKS: Record<string, readonly string[]> = {
	Knight: ['MISC', 'LOWHP_EXTRATURN'],
	OrcKing: ['MISC', 'MILITARY'],
	Archlich: ['MISC', 'ORBS'],
	DemonLord: ['MISC', 'TALISMANS'],
	Abbess: ['MISC', 'RELICS'],
	Witch: ['TECHNO', 'TALISMANS'],
	Marauder: ['MISC', 'DOUBLE_USING_INVENTORY'],
	Oracle: ['MISC', 'SCROLLS'],
	Pyro: ['MISC', 'TECHNO'],
	Specter: ['MISC', 'BONUS_MOVEMENT'],
	Antipaladin: ['MISC', 'CORPSE_BONUS'],
	Angel: ['MISC', 'RELICS'],
	Titan: ['MISC', 'GRAND_MERCHANT'],
	Incub: ['MISC', 'STAFFS'],
};

/** Стартовые перки героя в матче с ярмаркой; иначе базовый MISC. */
export function classStartingPerks(heroClassCode: string): readonly string[] {
	return CLASS_STARTING_PERKS[heroClassCode] ?? [...BASE];
}
