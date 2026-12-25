import { describe, expect, test } from 'bun:test';

import { formatBattleUnitLabel } from './formatBattleUnitLabel';

describe('CUT-2026-11-09 AC-16 formatBattleUnitLabel', () => {
	test('герой и саммон с позициями; два одинаковых саммона различимы', () => {
		const mage = {
			id: 'mage',
			displayName: 'Белый маг',
			row: 1 as const,
			column: 1,
			isSummon: false,
		};
		const ecto1 = {
			id: 'ecto1',
			displayName: 'Эктоплазма',
			row: 0 as const,
			column: 0,
			isSummon: true,
			summonerId: 'mage',
		};
		const ecto2 = {
			id: 'ecto2',
			displayName: 'Эктоплазма',
			row: 0 as const,
			column: 2,
			isSummon: true,
			summonerId: 'mage',
		};
		const units = [mage, ecto1, ecto2];
		expect(formatBattleUnitLabel(mage, units)).toBe('Белый маг (З2)');
		expect(formatBattleUnitLabel(ecto1, units)).toBe('✦ Эктоплазма (П1) — саммон Белый маг (З2)');
		expect(formatBattleUnitLabel(ecto2, units)).toBe('✦ Эктоплазма (П3) — саммон Белый маг (З2)');
		expect(formatBattleUnitLabel(ecto1, units)).not.toBe(formatBattleUnitLabel(ecto2, units));
		expect(formatBattleUnitLabel(ecto1, units)).not.toContain('←');
	});
});
