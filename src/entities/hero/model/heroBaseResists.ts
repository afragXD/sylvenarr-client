import { BASE_RESISTS_DATA } from './heroBaseResists.data';

/**
 * Базовые сопротивления и варды классов — синхронизируются с серверным `defaultResists.ts`
 * скриптом `bun run sync-contracts`.
 */
export type BaseResistEntry = {
	readonly source: string;
	readonly label: string;
	/** % снижения урона; отрицательный — уязвимость. */
	readonly value: number;
	readonly wardCharges: number | null;
	readonly immune: boolean;
};

/** Базовые резисты/варды класса (пусто, если не заданы). */
export function getHeroBaseResists(code: string): BaseResistEntry[] {
	return BASE_RESISTS_DATA[code] ?? [];
}

/** Только % / иммунитет (без варда). */
export function formatBaseResistPercent(resist: BaseResistEntry): string {
	if (resist.immune) {
		return 'Иммунитет';
	}
	if (resist.value > 0) {
		return `${resist.value}%`;
	}
	if (resist.value < 0) {
		return `−${Math.abs(resist.value)}%`;
	}
	return '0%';
}

/** «Вард×N» или null. */
export function formatBaseWardCharges(resist: BaseResistEntry): string | null {
	if (resist.wardCharges == null || resist.wardCharges <= 0) {
		return null;
	}
	return `Вард×${resist.wardCharges}`;
}

/**
 * Короткое значение: процент/иммун, иначе вард (не склеивает оба).
 * Предпочтительно formatBaseResistPercent / formatBaseWardCharges.
 */
export function formatBaseResistValue(resist: BaseResistEntry): string {
	const ward = formatBaseWardCharges(resist);
	if (resist.immune || resist.value !== 0) {
		return formatBaseResistPercent(resist);
	}
	return ward ?? '0%';
}

/** Варды базового набора. */
export function listBaseWards(resists: BaseResistEntry[]): BaseResistEntry[] {
	return resists.filter((resist) => resist.wardCharges != null && resist.wardCharges > 0);
}

/** %-сопротивления / иммунитеты базового набора. */
export function listBasePercentResists(resists: BaseResistEntry[]): BaseResistEntry[] {
	return resists.filter((resist) => resist.immune || resist.value !== 0);
}

/** Одна строка для краткой карточки: варды и % отдельно; null если нет. */
export function formatBaseResistsLine(code: string): string | null {
	const resists = getHeroBaseResists(code);
	if (resists.length === 0) {
		return null;
	}
	const parts: string[] = [];
	for (const resist of listBaseWards(resists)) {
		parts.push(`${resist.label} ${formatBaseWardCharges(resist)}`);
	}
	for (const resist of listBasePercentResists(resists)) {
		parts.push(`${resist.label} ${formatBaseResistPercent(resist)}`);
	}
	return parts.length > 0 ? parts.join(' · ') : null;
}
