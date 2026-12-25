import { describe, expect, test } from 'bun:test';

import type { BattleUnit } from '@/entities/match';

import {
	concealedTargetLabel,
	previewAbilityOnTarget,
	previewHeal,
	previewHealFromAbilityParts,
	previewWeaponAttack,
} from './attackPreview';

const unit = (over: Partial<BattleUnit> = {}): BattleUnit =>
	({
		id: 'u',
		playerId: 'p',
		team: 0,
		heroClassCode: 'A',
		displayName: 'A',
		row: 0,
		column: 0,
		health: 100,
		maxHp: 100,
		alive: true,
		defending: false,
		effects: [],
		isSummon: false,
		horseIsDead: false,
		mana: 0,
		maxMana: 0,
		damage: 40,
		armor: 0,
		initiative: 40,
		dodge: 0,
		luck: 0,
		accuracy: 100,
		power: 40,
		lvl: 1,
		critBank: 0,
		resists: [],
		...over,
	}) as BattleUnit;

describe('attackPreview AC-13', () => {
	test('melee range и lowDamage при max < 10', () => {
		const atk = unit({ damage: 5 });
		const def = unit({ armor: 20, id: 'd' });
		const preview = previewWeaponAttack(atk, def, 'melee');
		expect(preview.mode).toBe('damage');
		expect(preview.maxDamage).toBeLessThan(10);
		expect(preview.lowDamage).toBe(true);
		expect(preview.hitChance).toBe(100);
	});

	test('CUT AC-13: полный блок / иммунитет → ≈0 красным (не исключать)', () => {
		const atk = unit({ damage: 40 });
		const def = unit({
			id: 'd',
			armor: 0,
			resists: [{ source: 'WEAPON', value: 0, immune: true, wardCharges: null }],
		});
		const preview = previewWeaponAttack(atk, def, 'melee');
		expect(preview.minDamage).toBe(0);
		expect(preview.maxDamage).toBe(0);
		expect(preview.blockedLabel).toBe('иммунитет');
		expect(preview.lowDamage).toBe(true);
	});

	test('CUT AC-13: вард → ≈0 красным', () => {
		const atk = unit({ damage: 40 });
		const def = unit({
			id: 'd',
			armor: 0,
			resists: [{ source: 'WEAPON', value: 0, immune: false, wardCharges: 2 }],
		});
		const preview = previewWeaponAttack(atk, def, 'melee');
		expect(preview.minDamage).toBe(0);
		expect(preview.maxDamage).toBe(0);
		expect(preview.blockedLabel).toBe('вард ×2');
		expect(preview.lowDamage).toBe(true);
	});

	test('ability heal preview', () => {
		const preview = previewAbilityOnTarget(unit(), unit({ id: 'ally', health: 40, maxHp: 100 }), {
			slot: 2,
			label: 'heal',
			needsTarget: true,
			disabledReason: null,
			legalTargetIds: ['ally'],
			previewHealMin: 20,
			previewHealMax: 40,
		});
		expect(preview?.mode).toBe('heal');
		expect(preview?.minDamage).toBe(20);
		expect(preview?.maxDamage).toBe(40);
		expect(preview?.hitChance).toBeNull();
	});

	test('previewHeal helper', () => {
		const preview = previewHeal(10, 10);
		expect(preview.lowDamage).toBe(false);
		expect(preview.minDamage).toBe(10);
	});

	test('previewHealFromAbilityParts: null parts не падает', () => {
		expect(previewHealFromAbilityParts(null)).toBeNull();
		expect(previewHealFromAbilityParts([{ kind: 'damage', value: 10 }])).toBeNull();
		expect(previewHealFromAbilityParts([{ kind: 'heal', value: 25 }])).toEqual(previewHeal(25, 25));
		expect(previewHealFromAbilityParts([{ kind: 'healRange', min: 10, max: 40 }])).toEqual(
			previewHeal(10, 40),
		);
	});

	test('ability damage mult', () => {
		const atk = unit({ damage: 40 });
		const def = unit({ armor: 0, id: 'e' });
		const plain = previewWeaponAttack(atk, def, 'melee');
		const boosted = previewAbilityOnTarget(atk, def, {
			slot: 1,
			label: 'x',
			needsTarget: true,
			disabledReason: null,
			legalTargetIds: ['e'],
			attackKind: 'melee',
			previewDamageMult: 1.15,
		});
		expect(boosted).toBeTruthy();
		if (!boosted) {
			throw new Error('expected boosted preview');
		}
		expect(boosted.minDamage).toBeGreaterThan(plain.minDamage);
	});

	test('AC-13: previewSource DEATH учитывает резист 85% (Archlich → GhostWarrior)', () => {
		const archlich = unit({ id: 'lich', power: 100, accuracy: 100 });
		const ghost = unit({
			id: 'ghost',
			armor: 0,
			dodge: 0,
			resists: [{ source: 'DEATH', value: 85, immune: false, wardCharges: null }],
		});
		const base = {
			slot: 1 as const,
			label: 'Облако смерти',
			needsTarget: true,
			disabledReason: null,
			legalTargetIds: ['ghost'],
			attackKind: 'magic' as const,
			previewDamageMult: 1.1,
			previewArmorIgnore: 0.15,
		};

		const death = previewAbilityOnTarget(archlich, ghost, {
			...base,
			previewSource: 'DEATH',
		});
		const fire = previewAbilityOnTarget(archlich, ghost, {
			...base,
			previewSource: 'FIRE',
		});
		const missing = previewAbilityOnTarget(archlich, ghost, base);

		expect(death).toBeTruthy();
		expect(fire).toBeTruthy();
		expect(missing).toBeTruthy();
		if (!death || !fire || !missing) {
			throw new Error('expected ability previews');
		}
		expect(death.source).toBe('DEATH');
		expect(death.resistValue).toBe(85);
		expect(fire.source).toBe('FIRE');
		expect(missing.source).toBe('FIRE');
		expect(death.maxDamage).toBeLessThan(fire.maxDamage);
		expect(death.minDamage).toBeLessThan(fire.minDamage);
		expect(death.maxDamage).toBeLessThan(missing.maxDamage);
		// 85% резист → остаётся ~15% от урона без резиста.
		expect(death.maxDamage).toBeLessThanOrEqual(Math.round(fire.maxDamage * 0.15) + 1);
	});

	test('невидимая цель — отказ без прогноза', () => {
		const actor = unit({ id: 'me' });
		const hidden = unit({
			id: 'hid',
			effects: [{ id: 'INVISIBLE', rounds: 2, power: 0 }],
		});
		expect(concealedTargetLabel(actor, hidden)).toBe('Нельзя: цель невидима');
		expect(
			concealedTargetLabel(actor, unit({ id: 'me', effects: [{ id: 'INVISIBLE', rounds: 2 }] })),
		).toBe(null);
		expect(concealedTargetLabel(actor, unit())).toBeNull();
	});

	test('LIFE_THREAD, armorPenetration, CORPSE_BONUS, DARK_CREATURES_SLAYER, NONHUMAN_SLAYER', () => {
		const attacker = unit({
			damage: 40,
			health: 20,
			maxHp: 100,
			armorPenetration: 0.5,
			effects: [{ id: 'LIFE_THREAD', rounds: 2, power: 0 }],
			perks: ['CORPSE_BONUS', 'DARK_CREATURES_SLAYER', 'NONHUMAN_SLAYER'],
		});
		const undead = unit({ id: 'u1', heroClassCode: 'Archlich', armor: 20 });
		const dead = unit({ id: 'dead1', alive: false });
		const preview = previewWeaponAttack(attacker, undead, 'melee', {
			allUnits: [attacker, undead, dead],
		});
		// armor = 20 * 0.5 = 10 -> minBase = 30, maxBase = 32
		// mult = 1.75 (LIFE_THREAD cap) * 1.15 (1 corpse) * 1.2 (DARK_CREATURES_SLAYER) = 2.415
		expect(preview.minDamage).toBe(Math.round(30 * 1.75 * 1.15 * 1.2));
		expect(preview.maxDamage).toBe(Math.round(32 * 1.75 * 1.15 * 1.2));

		const nonhuman = unit({ id: 'u2', heroClassCode: 'OrcKing', armor: 0 });
		const vsNonhuman = previewWeaponAttack(
			unit({ damage: 50, perks: ['NONHUMAN_SLAYER'] }),
			nonhuman,
			'melee',
		);
		expect(vsNonhuman.minDamage).toBe(60);
	});

	test('dodgeBank > 0, forceHit, evadeCoef, critChanceBonus и critBank при luck < 0', () => {
		const atk = unit({ accuracy: 100, luck: -25, critBank: 2 });
		const dodger = unit({ id: 'd', dodge: 0, dodgeBank: 1 });
		const dodged = previewWeaponAttack(atk, dodger, 'melee');
		expect(dodged.hitChance).toBe(0);
		// При отрицательной удаче critBank не даёт гарантированный крит; показываем риск провала
		expect(dodged.critChance).toBe(0);
		expect(dodged.critFailChance).toBe(25);

		const forced = previewWeaponAttack(atk, dodger, 'melee', { forceHit: true });
		expect(forced.hitChance).toBe(100);

		const withEvadeCoef = previewWeaponAttack(
			unit({ accuracy: 100, luck: 10 }),
			unit({ id: 'd2', dodge: 10 }),
			'melee',
			{ evadeCoef: 11, critChanceBonus: 15 },
		);
		// miss = 10 + 11 + 95 - 100 = 16 -> hit = 84
		expect(withEvadeCoef.hitChance).toBe(84);
		expect(withEvadeCoef.critChance).toBe(25);
		expect(withEvadeCoef.critFailChance).toBeNull();
	});

	test('heal preview учитывает INTERDICT, BLESSED, healRate и кап maxHp − health', () => {
		const interdicted = unit({
			health: 20,
			maxHp: 100,
			effects: [{ id: 'INTERDICT', rounds: 2, power: 1 }],
		});
		const blocked = previewHeal(30, 40, interdicted);
		expect(blocked.minDamage).toBe(0);
		expect(blocked.maxDamage).toBe(0);
		expect(blocked.blockedLabel).toBe('запрет лечения');
		expect(blocked.lowDamage).toBe(true);

		const blessedTarget = unit({
			health: 50,
			maxHp: 100,
			healRate: 1.25,
			effects: [{ id: 'BLESSED', rounds: 2, power: 0.5 }],
		});
		// 20 * 1.5 = 30 -> * 1.25 = 38; 40 * 1.5 = 60 -> * 1.25 = 75 -> capped to missingHp = 50
		const healed = previewHeal(20, 40, blessedTarget);
		expect(healed.minDamage).toBe(38);
		expect(healed.maxDamage).toBe(50);
	});

	test('Patriarch slot 2 использует target.lvl * 4 вместо статического серверного превью', () => {
		const patriarch = unit({ heroClassCode: 'Patriarch', lvl: 1, power: 20 });
		const highLvlAlly = unit({ id: 'ally', lvl: 10, health: 10, maxHp: 200 });
		const preview = previewAbilityOnTarget(patriarch, highLvlAlly, {
			slot: 2,
			label: 'Изобильный свет',
			needsTarget: true,
			disabledReason: null,
			legalTargetIds: ['ally'],
			previewHealMin: 16,
			previewHealMax: 18,
		});
		// flat = 1*2 + 10*4 = 42; lo = 10, hi = 12 -> 52..54
		expect(preview?.minDamage).toBe(52);
		expect(preview?.maxDamage).toBe(54);
	});

	test('Angel slot 1: крит ×1.5, запрет крита по нежити и предупреждение о провале', () => {
		const angelPos = unit({ heroClassCode: 'Angel', power: 40, luck: 10, critBank: 1 });
		const human = unit({ id: 'h', heroClassCode: 'Knight', health: 20, maxHp: 100 });
		const undead = unit({ id: 'u', heroClassCode: 'Archlich', health: 20, maxHp: 100 });
		const ability = {
			slot: 1 as const,
			label: 'Прикосновение блаженства ×2',
			needsTarget: true,
			disabledReason: null,
			legalTargetIds: ['h', 'u'],
		};
		const critHeal = previewAbilityOnTarget(angelPos, human, ability);
		expect(critHeal?.minDamage).toBe(30); // floor(40/2) * 1.5
		expect(critHeal?.notes).toContain('крит лечения ×1.5 (банк)');

		const unholyHeal = previewAbilityOnTarget(angelPos, undead, ability);
		expect(unholyHeal?.minDamage).toBe(20);
		expect(unholyHeal?.notes).toContain('нежить/демон: без крита лечения');

		const angelNeg = unit({ heroClassCode: 'Angel', power: 40, luck: -15, critBank: 0 });
		const failWarn = previewAbilityOnTarget(angelNeg, human, ability);
		expect(failWarn?.notes).toContain('риск провала 15%: урон Светом');
	});

	test('целевые модификаторы: Marauder 1, Dracolich 5, Inquisitor 1, Pyro 2, Zombie 1, Antipaladin 5, Detective 1', () => {
		const marked = unit({
			id: 'm',
			armor: 40,
			health: 15,
			maxHp: 100,
			effects: [
				{ id: 'MARKED', rounds: 2 },
				{ id: 'BURNING', rounds: 2, power: 0.8 },
			],
		});

		const draco = previewAbilityOnTarget(unit({ heroClassCode: 'Dracolich', damage: 50 }), marked, {
			slot: 5,
			label: 'Пожирание гада',
			needsTarget: true,
			disabledReason: null,
			legalTargetIds: ['m'],
			attackKind: 'melee',
		});
		// armorIgnore 0.75 -> armor 10 -> minBase 40
		expect(draco?.minDamage).toBe(40);
		expect(draco?.notes).toContain('метка: игнор 75% брони');
		expect(draco?.notes).toContain('казнь (<20% ОЗ)');

		const inq = previewAbilityOnTarget(
			unit({ heroClassCode: 'Inquisitor', lvl: 6, luck: 10, damage: 40 }),
			marked,
			{
				slot: 1,
				label: 'Азарт добивания',
				needsTarget: true,
				disabledReason: null,
				legalTargetIds: ['m'],
				attackKind: 'melee',
			},
		);
		expect(inq?.critChance).toBe(30); // 10 + (14 + 6)

		const marauder = previewAbilityOnTarget(
			unit({ heroClassCode: 'Marauder', damage: 40 }),
			marked,
			{
				slot: 1,
				label: 'Композитный лук',
				needsTarget: true,
				disabledReason: null,
				legalTargetIds: ['m'],
				attackKind: 'ranged',
				previewArmorIgnore: 0.15,
			},
		);
		expect(marauder?.notes).toContain('метка: ×1.25 урона');

		const det = previewAbilityOnTarget(
			unit({ heroClassCode: 'Detective', damage: 40, luck: 25 }),
			marked,
			{
				slot: 1,
				label: 'Короткая рапира',
				needsTarget: true,
				disabledReason: null,
				legalTargetIds: ['m'],
				attackKind: 'melee',
				previewDamageMult: 1.1,
				previewArmorIgnore: 0.25,
			},
		);
		expect(det?.critChance).toBe(50);

		const zombie = previewAbilityOnTarget(
			unit({ heroClassCode: 'Zombie', accuracy: 80, damage: 30 }),
			unit({ id: 'm2', dodge: 10, effects: [{ id: 'MARKED', rounds: 2 }] }),
			{
				slot: 1,
				label: 'Укус вслепую',
				needsTarget: true,
				disabledReason: null,
				legalTargetIds: ['m2'],
				attackKind: 'melee',
			},
		);
		// miss = 10 + 1 + 95 - 80 - 25 = 1 -> hit = 99
		expect(zombie?.hitChance).toBe(99);

		const pyro = previewAbilityOnTarget(
			unit({ heroClassCode: 'Pyro', lvl: 10, damage: 40 }),
			marked,
			{
				slot: 2,
				label: 'Паровой арбалет',
				needsTarget: true,
				disabledReason: null,
				legalTargetIds: ['m'],
				attackKind: 'ranged',
				previewArmorIgnore: 0.2,
				previewSource: 'FIRE',
			},
		);
		expect(pyro?.notes?.[0]).toContain('горение: ×1.50');

		const apal = previewAbilityOnTarget(
			unit({ heroClassCode: 'Antipaladin', damage: 50 }),
			unit({ id: 'pal', heroClassCode: 'Paladin', armor: 0 }),
			{
				slot: 5,
				label: 'Неумолимый таран',
				needsTarget: true,
				disabledReason: null,
				legalTargetIds: ['pal'],
				attackKind: 'melee',
			},
		);
		expect(apal?.minDamage).toBe(60); // 50 * 1.2
		expect(apal?.notes).toContain('×1.2 по святым');
	});
});
