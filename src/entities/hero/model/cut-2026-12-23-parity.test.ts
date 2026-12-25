import { describe, expect, test } from 'bun:test';

import { getEffectMeta } from '@/features/battle/model/effectMeta';

import { heroStatsAtLevel } from '../lib/heroStatsAtLevel';
import { getAbilityPreview } from './abilityPreview';
import { getHeroAbilities } from './heroAbilities';
import type { HeroClass } from './types';

const slot = (code: string, n: number) =>
	getHeroAbilities(code, true).slots.find((item) => item.slot === n);

describe('клиентский паритет CUT-2026-12-23', () => {
	test('слоты Пиромана, Паладина, Кентавра, Антипаладина и Золотого голема', () => {
		expect(slot('Pyro', 4)?.title).toBe('Адреналин');
		expect(slot('Pyro', 4)?.mechanics).toContain('КД 5');
		expect(slot('Pyro', 4)?.mechanics).toContain('−10');

		expect(slot('Paladin', 4)?.title).toBe('Святое копьё');
		expect(slot('Paladin', 4)?.mechanics).toContain('колонне');
		expect(slot('Paladin', 4)?.tags).toContain('aoe');

		expect(slot('Knight', 5)?.title).toBe('Падение дисциплины');
		expect(slot('Knight', 5)?.mechanics).toContain('КД 3');

		expect(slot('Antipaladin', 4)?.title).toBe('Начистить топор');
		expect(slot('Antipaladin', 4)?.mechanics).toContain('5–7');
		expect(slot('Antipaladin', 4)?.mechanics).toContain('⌊L/2⌋');

		expect(slot('Witch', 1)?.mechanics).not.toContain('2-го выстрела');

		expect(slot('GoldGolem', 5)?.title).toBe('Руна берсерка');
		expect(slot('GoldGolem', 5)?.mechanics).toContain('КД 2');
	});

	test('превью способностей и карточка эффекта ADRENALINE', () => {
		expect(getEffectMeta('ADRENALINE').label).toBe('Адреналин');
		expect(getEffectMeta('ADRENALINE').kind).toBe('debuff');

		const pyroAdr = getAbilityPreview('Pyro', 4, { lvl: 5, damage: 30, power: 33 });
		expect(pyroAdr?.some((p) => p.kind === 'text' && p.value.includes('−10 точности'))).toBe(true);

		const palSpear = getAbilityPreview('Paladin', 4, { lvl: 5, damage: 30, power: 28 });
		expect(palSpear?.some((p) => p.kind === 'damage' && p.value === 30)).toBe(true);

		const apalAxe = getAbilityPreview('Antipaladin', 4, { lvl: 6, damage: 30, power: 0 });
		expect(apalAxe?.some((p) => p.kind === 'text' && p.value.includes('+8…10'))).toBe(true);

		const golemRune = getAbilityPreview('GoldGolem', 5, { lvl: 10, damage: 35, power: 0 });
		expect(golemRune?.some((p) => p.kind === 'text' && p.value.includes('1.10'))).toBe(true);
	});

	test('heroStatsAtLevel для Пиромана: база 20 и прирост 2 + ⌊L/3⌋', () => {
		const pyro: HeroClass = {
			id: 'pyro',
			code: 'Pyro',
			displayName: 'Гном-пироман',
			description: '',
			roleSummary: '',
			health: 230,
			damage: 20,
			armor: 10,
			initiative: 41,
			dodge: 7,
			luck: 12,
			morale: 0,
			mana: 2,
			maxMana: 2,
			power: 23,
			gold: 350,
			accuracy: 88,
			size: 1,
			isPlayable: true,
			sortOrder: 1,
		};
		const at7 = heroStatsAtLevel(pyro, 7);
		// L1→L7: +2+2+3+3+3+4 = +17
		expect(at7.damage).toBe(37);
		expect(at7.power).toBe(40);
	});
});
