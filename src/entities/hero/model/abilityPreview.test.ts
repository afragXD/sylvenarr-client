import { describe, expect, test } from 'bun:test';

import {
	formatAbilityPreview,
	getAbilityPreview,
	type PreviewCtx,
	previewCtxFromHero,
} from './abilityPreview';

const base = (over: Partial<PreviewCtx> = {}): PreviewCtx => ({
	lvl: 1,
	damage: 20,
	power: 0,
	health: 100,
	maxHp: 100,
	luck: 0,
	gold: 300,
	cumRage: 0,
	...over,
});

describe('abilityPreview', () => {
	test('Assassin slot 1: damage ×1.15', () => {
		const parts = getAbilityPreview('Assassin', 1, base({ damage: 20 }));
		expect(parts).toEqual([{ kind: 'damage', value: 23 }]);
		expect(formatAbilityPreview(parts)).toBe('≈23 урона до брони и попадания');
	});

	test('physAtk и magicAtk используют профильный стат и ×0.8 для магии', () => {
		// EvilTree слот 2 (магия): power=30 → round(30 × 0.8 × 1.2) = 29
		expect(getAbilityPreview('EvilTree', 2, base({ damage: 50, power: 30 }))).toEqual([
			{ kind: 'damage', value: 29 },
		]);
		// Assassin слот 1 (физ): damage=20, power=30 → round(20 × 1.15) = 23 (не power!)
		expect(getAbilityPreview('Assassin', 1, base({ damage: 20, power: 30 }))).toEqual([
			{ kind: 'damage', value: 23 },
		]);
	});

	test('Patriarch slot 2: 2L + 4L + round(P×0.5…0.6)', () => {
		// lvl=10, power=30 → 60 + round(15)…round(18) = 75…78
		const parts = getAbilityPreview('Patriarch', 2, base({ lvl: 10, power: 30 }));
		expect(parts).toEqual([{ kind: 'healRange', min: 75, max: 78 }]); // CUT-2026-11-09 AC-12
	});

	test('Herbalist slot 4: heal 15+2L…15+3L без экономики и крафт при economyEnabled', () => {
		const parts = getAbilityPreview('Herbalist', 4, base({ lvl: 3 }));
		expect(parts).toEqual([
			{ kind: 'healRange', min: 21, max: 24 },
			{ kind: 'armor', value: 21 },
		]); // CUT-2026-11-09 AC-9
		const econParts = getAbilityPreview('Herbalist', 4, base({ lvl: 3, economyEnabled: true }));
		expect(econParts).toEqual([{ kind: 'text', value: 'крафт зелья · 30% доп. ход' }]);
	});

	test('Mermaid slot 1: heal range without target; exact with ratio', () => {
		// mermaid.ts слот 1: 2L + round(P×(1+0.5×(1−ratio))), без точности, 2 МР.
		// L=2, power=20 → без цели 24…34, при полном ОЗ ровно 24.
		const range = getAbilityPreview('Mermaid', 1, base({ lvl: 2, power: 20 }));
		expect(range).toEqual([
			{ kind: 'healRange', min: 24, max: 34 },
			{ kind: 'text', value: '2 МР' },
		]); // CUT-2026-11-09 AC-2
		const exact = getAbilityPreview('Mermaid', 1, base({ lvl: 2, power: 20, targetHpRatio: 1 }));
		expect(exact).toEqual([
			{ kind: 'heal', value: 24 },
			{ kind: 'text', value: '2 МР' },
		]); // CUT-2026-11-09 AC-2
	});

	test('OrcKing passive: luck steal lvl−1', () => {
		const parts = getAbilityPreview('OrcKing', 'passive', base({ lvl: 5 }));
		expect(parts).toEqual([{ kind: 'luck', value: 4, note: 'если удача < −10' }]);
		expect(formatAbilityPreview(parts)).toContain('−4 удачи');
	});

	test('OrcKing slot 1: damage ×1.1×rage at full HP', () => {
		// rage at full HP, cumRage 0 → 1.0; mult 1.1; dmg 20 → 22
		const parts = getAbilityPreview(
			'OrcKing',
			1,
			base({ damage: 20, health: 100, maxHp: 100, cumRage: 0 }),
		);
		expect(parts).toEqual([{ kind: 'damage', value: 22 }]);
	});

	test('Knight slot 1: damage ×1.05', () => {
		const parts = getAbilityPreview('Knight', 1, base({ damage: 20 }));
		expect(parts).toEqual([{ kind: 'damage', value: 21 }]);
	});

	test('Knight slot 3: STRENGTH +(15+L) без экономики и +(20+2L) с экономикой', () => {
		const parts = getAbilityPreview('Knight', 3, base({ lvl: 10 }));
		expect(parts).toEqual([
			{ kind: 'gold', value: 120 },
			{ kind: 'strength', value: 25 },
			{ kind: 'duration', value: 3, label: 'р. «Сила»' },
			{ kind: 'duration', value: 2, label: 'р. «Благословение»' },
		]); // CUT-2026-11-09 AC-11
		const econParts = getAbilityPreview('Knight', 3, base({ lvl: 10, economyEnabled: true }));
		expect(econParts?.[1]).toEqual({ kind: 'strength', value: 40 });
	});

	test('Knight slot 4: только длительность охраны', () => {
		expect(getAbilityPreview('Knight', 4, base())).toEqual([
			{ kind: 'duration', value: 2, label: 'р. «Под охраной»' },
		]);
	});

	test('Herbalist slot 1: формула от атаки цели (targetDamage) и процент без цели', () => {
		const withoutTarget = getAbilityPreview('Herbalist', 1, base({ lvl: 10, damage: 40 }));
		expect(withoutTarget).toEqual([
			{ kind: 'text', value: '+95% атаки цели («Сила»)' },
			{ kind: 'duration', value: 2, label: 'р.' },
		]);
		const withTarget = getAbilityPreview(
			'Herbalist',
			1,
			base({ lvl: 10, damage: 10, targetDamage: 40 }),
		);
		expect(withTarget).toEqual([
			{ kind: 'strength', value: 38 },
			{ kind: 'duration', value: 2, label: 'р.' },
		]);
	});

	test('EvilTree: Запретное слово 2 р.; Взращивание 1+⌊L/5⌋', () => {
		expect(getAbilityPreview('EvilTree', 3, base({ lvl: 20 }))).toEqual([
			{ kind: 'duration', value: 2, label: 'р. запрет лечения' },
		]);
		expect(getAbilityPreview('EvilTree', 5, base({ lvl: 4 }))).toEqual([
			{ kind: 'text', value: '+1 ур. цели' },
		]);
		expect(getAbilityPreview('EvilTree', 5, base({ lvl: 5 }))).toEqual([
			{ kind: 'text', value: '+2 ур. цели' },
		]);
		expect(getAbilityPreview('EvilTree', 5, base({ lvl: 10 }))).toEqual([
			{ kind: 'text', value: '+3 ур. цели' },
		]);
	});

	test('registry label на 1 ур.', () => {
		const ctx = previewCtxFromHero({
			damage: 16,
			power: 28,
			health: 115,
			luck: 5,
			gold: 350,
		});
		expect(ctx.lvl).toBe(1);
		const text = formatAbilityPreview(getAbilityPreview('Paladin', 1, ctx), {
			atLevelLabel: 'на 1 ур.',
		});
		expect(text).toContain('на 1 ур.');
		expect(text).toContain('урона до брони');
	});

	test('Angel slot 3: урон от текущего ОЗ каждого врага', () => {
		// lvl=5 → 20%; 150 ОЗ → 30, 7 ОЗ → max(1, 1)
		const parts = getAbilityPreview(
			'Angel',
			3,
			base({
				lvl: 5,
				enemies: [
					{ displayName: 'Рыцарь', health: 150 },
					{ displayName: 'Бес', health: 7 },
				],
			}),
		);
		expect(formatAbilityPreview(parts)).toBe('20% текущего ОЗ врага · Рыцарь: −30 ОЗ · Бес: −1 ОЗ');
		expect(getAbilityPreview('Angel', 3, base({ lvl: 5 }))).toEqual([
			{ kind: 'text', value: '20% текущего ОЗ врага' },
		]);
	});

	test('Antipaladin slot 3: ⌊атака/3⌋ + 2L и шанс кровотечения', () => {
		// antipaladin.ts слот 3: урон ⌊damage/3⌋+2L, шанс 50+2L.
		// Цели: |ряд актёра − ряд цели| ≤ 1 и не задний→задний (оба row === 1).
		// L=2, damage=24 → 12 урона, шанс 54.
		expect(getAbilityPreview('Antipaladin', 3, base({ lvl: 2, damage: 24 }))).toEqual([
			{ kind: 'damage', value: 12 },
			{ kind: 'chance', value: 54, label: 'кровотечение' },
			{ kind: 'text', value: 'через ≤1 ряд; не З→З' },
		]);
	});

	test('unknown slot returns null', () => {
		expect(getAbilityPreview('Assassin', 5, base())).toBeNull();
		expect(formatAbilityPreview(null)).toBeNull();
	});

	test('Witch slot 3: −броня, без урона', () => {
		// L=1 → −(5+⌊27/10⌋)=−7; Метка 2+⌊1/6⌋=2
		expect(getAbilityPreview('Witch', 3, base({ lvl: 1, damage: 74, power: 74 }))).toEqual([
			{ kind: 'text', value: '−7 брони' },
			{ kind: 'duration', value: 2, label: 'р. «Смертный приговор»' },
			{ kind: 'duration', value: 2, label: 'р. «Метка»' },
		]);
		// L=5 → −(5+⌊35/10⌋)=−8; Метка 2; L=6 → Метка 3
		expect(getAbilityPreview('Witch', 3, base({ lvl: 5 }))).toEqual([
			{ kind: 'text', value: '−8 брони' },
			{ kind: 'duration', value: 2, label: 'р. «Смертный приговор»' },
			{ kind: 'duration', value: 2, label: 'р. «Метка»' },
		]);
		expect(getAbilityPreview('Witch', 3, base({ lvl: 6 }))?.[2]).toEqual({
			kind: 'duration',
			value: 3,
			label: 'р. «Метка»',
		});
		expect(formatAbilityPreview(getAbilityPreview('Witch', 3, base({ lvl: 5 })))).not.toContain(
			'урона',
		);
	});

	test('Incub slot 2: огненный хлыст (магия ×0.8), без мнимых ОЗ', () => {
		const parts = getAbilityPreview('Incub', 2, base({ lvl: 1, damage: 0, power: 30 }));
		expect(parts).toEqual([
			{ kind: 'damage', value: 24 },
			{ kind: 'duration', value: 2, label: 'р. «Извержение»' },
			{ kind: 'text', value: '−5 пп Огню навсегда' },
		]);
		expect(formatAbilityPreview(parts)).not.toContain('мнимых');
	});

	test('Titan slot 5: дрожь земли (магия power×0.8×0.75), без инициативы Восточного ветра', () => {
		// CUT-2026-11-09 AC-6
		const parts = getAbilityPreview('Titan', 5, base({ lvl: 1, damage: 40, power: 30 }));
		expect(parts).toEqual([
			{ kind: 'damage', value: 18 }, // 30 × 0.8 × 0.75
			{ kind: 'text', value: 'Земля ×0,75' },
			{ kind: 'chance', value: 81, label: 'слабость' },
			{ kind: 'text', value: '2 МР + 1 заряд' },
		]); // CUT-2026-11-09 AC-6
		expect(formatAbilityPreview(parts)).not.toContain('инициатив');
	});

	test('Oracle slot 5: мнимые ОЗ Чудесного доктора', () => {
		expect(getAbilityPreview('Oracle', 5, base({ lvl: 1 }))).toEqual([
			{ kind: 'text', value: '+55 мнимых ОЗ' },
		]);
	});

	test('Paladin: урон ×1.1 на слоте 3 (магия), не на слоте 2 (бафф)', () => {
		expect(getAbilityPreview('Paladin', 2, base({ damage: 30, power: 25 }))).toBeNull();
		expect(getAbilityPreview('Paladin', 3, base({ damage: 30, power: 25 }))).toEqual([
			{ kind: 'damage', value: 22 }, // 25 × 0.8 × 1.1
		]);
	});

	test('Specter slot 1: без фейкового урона оружием', () => {
		const parts = getAbilityPreview('Specter', 1, base({ lvl: 3, damage: 30, power: 30 }));
		expect(parts).toEqual([{ kind: 'text', value: 'паралич; при провале Разум 11–15' }]);
	});

	test('Marauder slot 1: базовый урон без вшитого ×1.25 и пометка про Метку', () => {
		const parts = getAbilityPreview('Marauder', 1, base({ damage: 40 }));
		expect(parts).toEqual([
			{ kind: 'damage', value: 40 },
			{ kind: 'text', value: '×1.25 по «Метке»' },
		]);
	});

	test('Dracolich slot 1: учитывает lowHpDamageMult при неполном ОЗ', () => {
		const full = getAbilityPreview('Dracolich', 1, base({ power: 50, health: 100, maxHp: 100 }));
		const half = getAbilityPreview('Dracolich', 1, base({ power: 50, health: 50, maxHp: 100 }));
		expect(full).toEqual([{ kind: 'damage', value: 40 }]); // 50 × 0.8
		expect(half).toEqual([{ kind: 'damage', value: 47 }]); // 50 × 0.8 × 1.18
	});

	test('Angel slot 1: крит ×1.5 и предупреждение о крит-провале при luck < 0', () => {
		const positive = getAbilityPreview('Angel', 1, base({ power: 40, luck: 15 }));
		expect(positive).toEqual([
			{ kind: 'heal', value: 20 },
			{ kind: 'text', value: '×2 цели' },
			{ kind: 'text', value: 'крит ×1.5 (не по нежити/демонам)' },
		]);
		const negative = getAbilityPreview('Angel', 1, base({ power: 40, luck: -20 }));
		expect(negative).toEqual([
			{ kind: 'heal', value: 20 },
			{ kind: 'text', value: '×2 цели' },
			{ kind: 'text', value: 'провал 20%: урон Светом' },
		]);
	});
});
