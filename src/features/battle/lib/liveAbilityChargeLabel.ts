/**
 * CUT-2026-11-09 AC-24: при сером снимке способностей подставляет живые заряды из юнита.
 */
export type ChargeLabelUnit = {
	ultaCharges?: number;
	gun?: number;
	darts?: number;
	authority?: number;
};

export function liveAbilityChargeLabel(label: string, unit?: ChargeLabelUnit | null): string {
	if (!unit) {
		return label;
	}
	if (/^Револьвер\s*\(/i.test(label)) {
		return typeof unit.gun === 'number' ? label.replace(/\(\d+\)/, `(${unit.gun})`) : label;
	}
	if (/^Дротик\s*\(/i.test(label)) {
		return typeof unit.darts === 'number' ? label.replace(/\(\d+\)/, `(${unit.darts})`) : label;
	}
	if (/^Гоблины\s*\(/i.test(label)) {
		return typeof unit.authority === 'number'
			? label.replace(/\(\d+\)/, `(${unit.authority})`)
			: label;
	}
	if (/\(\d+\)/.test(label) && typeof unit.ultaCharges === 'number') {
		// Святилище / Дрожь земли / Катавасия / … — число в скобках = ultaCharges.
		return label.replace(/\((\d+)\)/, `(${unit.ultaCharges})`);
	}
	return label;
}
