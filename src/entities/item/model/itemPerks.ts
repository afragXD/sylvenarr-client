import { ITEM_PERK_ID_BY_CATEGORY, PERK_NAME } from './perkNames';

export { ITEM_PERK_ID_BY_CATEGORY };

export function requiredPerkForCategory(category: number): { id: string; name: string } | null {
	const id = ITEM_PERK_ID_BY_CATEGORY[category];
	if (!id) {
		return null;
	}
	return { id, name: PERK_NAME[id] ?? id };
}

export function unitHasItemPerk(perks: readonly string[] | undefined, category: number): boolean {
	const need = requiredPerkForCategory(category);
	if (!need) {
		return true;
	}
	return (perks ?? []).includes(need.id);
}

/** Есть ли у кого-то из списка юнитов перк категории предмета. */
export function teamHasItemPerk(
	units: readonly { perks?: readonly string[] }[],
	category: number,
): boolean {
	const need = requiredPerkForCategory(category);
	if (!need) {
		return true;
	}
	return units.some((unit) => (unit.perks ?? []).includes(need.id));
}
