import { describe, expect, test } from 'bun:test';

import { getHeroAbilities } from './heroAbilities';
import { getSummonerSummons } from './heroSummons';

const slot = (code: string, n: number, isPlayable = true) =>
	getHeroAbilities(code, isPlayable).slots.find((item) => item.slot === n);

describe('аудит описаний и призывов героев', () => {
	test('enrichDoc сохраняет passiveMechanics для Assassin, Dracolich и GoldGolem', () => {
		for (const code of ['Assassin', 'Dracolich', 'GoldGolem'] as const) {
			const doc = getHeroAbilities(code, true);
			expect(doc.passive?.mechanics).toBeTruthy();
		}
	});

	test('Imp, GoblinShaman, GoblinTrapper и Ectoplasm имеют заполненные механики слотов', () => {
		for (const code of ['Imp', 'GoblinShaman', 'GoblinTrapper', 'Ectoplasm'] as const) {
			const doc = getHeroAbilities(code, false);
			expect(doc.slots.length).toBeGreaterThan(0);
			for (const s of doc.slots) {
				expect(s.mechanics).not.toBe('См. описание способности.');
			}
		}
		expect(slot('Imp', 1, false)?.title).toBe('Месть беса');
	});

	test('getSummonerSummons включает GhostWarrior, Incub и Witch', () => {
		expect(getSummonerSummons('GhostWarrior')?.entries.map((e) => e.code)).toContain(
			'SkeletonChampion',
		);
		expect(getSummonerSummons('Incub')?.entries.map((e) => e.code)).toContain('DemonLord');
		expect(getSummonerSummons('Witch')?.entries.map((e) => e.code)).toContain('Imp');
	});

	test('ключевые исправленные формулы и числа героев', () => {
		expect(getHeroAbilities('Titan', true).passive?.body).toContain('Старт атаки 40');
		expect(getHeroAbilities('Titan', true).passive?.mechanics).toContain('Старт ATK 40');
		expect(slot('Abbess', 3)?.mechanics).toContain('2+⌊L/4⌋');
		expect(slot('Abbess', 5)?.mechanics).toContain('2+⌊L/4⌋');
		expect(slot('Archlich', 1)?.mechanics).toContain('3 МР');
		expect(slot('Archlich', 3)?.mechanics).toContain('1+⌊L/7⌋');
		expect(slot('Assassin', 3)?.mechanics).toContain('КД 3');
		expect(slot('Assassin', 3)?.mechanics).toContain('морали');
		expect(slot('Assassin', 5)?.mechanics).toContain('морали');
		expect(slot('Knight', 1)?.mechanics).toContain('50+2L%');
		expect(slot('Knight', 2)?.mechanics).toContain('×0.75');
		expect(slot('Marauder', 2)?.mechanics).toContain('1+⌊L/5⌋');
		expect(slot('Werewolf', 4, false)?.mechanics).toContain('3+⌊L/5⌋');
		expect(slot('Oracle', 5)?.mechanics).toContain('КД 2');
		expect(slot('Demiurge', 1)?.mechanics).toContain('×1.25');
		expect(slot('Paladin', 5)?.mechanics).toContain('2+⌊L/5⌋');
		expect(slot('Pyro', 3)?.mechanics).toContain('100%');
		expect(slot('GoldGolem', 1)?.body).not.toContain('воскресить');
		expect(slot('GoldGolem', 2)?.mechanics).toContain('+10 морали');
		expect(slot('Incub', 4)?.mechanics).toContain('ур. ≥ ур. Инкуба');
	});
});
