import { describe, expect, test } from 'bun:test';

import { liveAbilityChargeLabel } from './liveAbilityChargeLabel';

describe('liveAbilityChargeLabel', () => {
	test('обновляет Святилище, Револьвер, Дротик и Гоблины из живого юнита', () => {
		// CUT-2026-11-09 AC-24
		expect(liveAbilityChargeLabel('Святилище (1)', { ultaCharges: 3, gun: 0, darts: 0 })).toBe(
			'Святилище (3)',
		);
		expect(liveAbilityChargeLabel('Револьвер (2)', { ultaCharges: 0, gun: 7, darts: 0 })).toBe(
			'Револьвер (7)',
		);
		expect(liveAbilityChargeLabel('Дротик (1)', { ultaCharges: 0, gun: 0, darts: 4 })).toBe(
			'Дротик (4)',
		);
		expect(liveAbilityChargeLabel('Гоблины (1)', { ultaCharges: 0, authority: 3 })).toBe(
			'Гоблины (3)',
		);
	});

	test('не подменяет Револьвер / Дротик / Гоблины значением ultaCharges, если спец-поле отсутствует', () => {
		expect(liveAbilityChargeLabel('Револьвер (5)', { ultaCharges: 0 })).toBe('Револьвер (5)');
		expect(liveAbilityChargeLabel('Дротик (3)', { ultaCharges: 0 })).toBe('Дротик (3)');
		expect(liveAbilityChargeLabel('Гоблины (2)', { ultaCharges: 0 })).toBe('Гоблины (2)');
	});

	test('без юнита оставляет подпись', () => {
		expect(liveAbilityChargeLabel('Святилище (1)', null)).toBe('Святилище (1)');
	});
});
