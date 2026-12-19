import { describe, expect, test } from 'bun:test';

import type { BattleTeamEconomy, BattleUnit, TurnOrderEntry } from '@/entities/match';
import { legalItemTargetIds } from '@/features/battle-inventory';

const unit = (over: Partial<BattleUnit> = {}): BattleUnit =>
	({
		id: 'u',
		playerId: 'p',
		team: 0,
		heroClassCode: 'Knight',
		displayName: 'Рыцарь',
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
		damage: 20,
		armor: 10,
		initiative: 30,
		dodge: 0,
		luck: 0,
		accuracy: 100,
		power: 0,
		critBank: 0,
		ultaCharges: 0,
		morale: 0,
		...over,
	}) as BattleUnit;

describe('legalItemTargetIds preconditions', () => {
	test('613 (Сфера времени): только союзники с phase === acted', () => {
		const invoker = unit({ id: 'a1', team: 0 });
		const actedAlly = unit({ id: 'a2', team: 0 });
		const waitingAlly = unit({ id: 'a3', team: 0 });
		const enemy = unit({ id: 'e1', team: 1 });
		const turnOrder: TurnOrderEntry[] = [
			{
				unitId: 'a1',
				displayName: 'A1',
				heroClassCode: 'Knight',
				team: 0,
				alive: true,
				isActive: true,
				phase: 'active',
			},
			{
				unitId: 'a2',
				displayName: 'A2',
				heroClassCode: 'Knight',
				team: 0,
				alive: true,
				isActive: false,
				phase: 'acted',
			},
			{
				unitId: 'a3',
				displayName: 'A3',
				heroClassCode: 'Knight',
				team: 0,
				alive: true,
				isActive: false,
				phase: 'waiting',
			},
		];
		expect(
			legalItemTargetIds([invoker, actedAlly, waitingAlly, enemy], invoker, 'ally', {
				itemCode: 613,
				turnOrder,
			}),
		).toEqual(['a2']);
	});

	test('353 (Сфера страданий): требует morale в [-150, -1]', () => {
		const enemy = unit({ id: 'e1', team: 1 });
		const happy = unit({ id: 'a1', team: 0, morale: 10 });
		const zero = unit({ id: 'a1', team: 0, morale: 0 });
		const tooLow = unit({ id: 'a1', team: 0, morale: -151 });
		const valid = unit({ id: 'a1', team: 0, morale: -40 });

		expect(legalItemTargetIds([happy, enemy], happy, 'enemy', { itemCode: 353 })).toEqual([]);
		expect(legalItemTargetIds([zero, enemy], zero, 'enemy', { itemCode: 353 })).toEqual([]);
		expect(legalItemTargetIds([tooLow, enemy], tooLow, 'enemy', { itemCode: 353 })).toEqual([]);
		expect(legalItemTargetIds([valid, enemy], valid, 'enemy', { itemCode: 353 })).toEqual(['e1']);
	});

	test('797 (Конверт): требует invoker.health >= floor(maxHp / 2)', () => {
		const enemy = unit({ id: 'e1', team: 1 });
		const lowHp = unit({ id: 'a1', team: 0, health: 49, maxHp: 100 });
		const halfHp = unit({ id: 'a1', team: 0, health: 50, maxHp: 100 });

		expect(legalItemTargetIds([lowHp, enemy], lowHp, 'enemy', { itemCode: 797 })).toEqual([]);
		expect(legalItemTargetIds([halfHp, enemy], halfHp, 'enemy', { itemCode: 797 })).toEqual(['e1']);
	});

	test('448 (Посох вора): требует gold > 0 у команды цели', () => {
		const invoker = unit({ id: 'a1', team: 0 });
		const enemy = unit({ id: 'e1', team: 1 });
		const brokeTeams: [BattleTeamEconomy, BattleTeamEconomy] = [{ gold: 100 }, { gold: 0 }];
		const richTeams: [BattleTeamEconomy, BattleTeamEconomy] = [{ gold: 100 }, { gold: 50 }];

		expect(
			legalItemTargetIds([invoker, enemy], invoker, 'enemy', { itemCode: 448, teams: brokeTeams }),
		).toEqual([]);
		expect(
			legalItemTargetIds([invoker, enemy], invoker, 'enemy', { itemCode: 448, teams: richTeams }),
		).toEqual(['e1']);
	});

	test('444 (Свиток разграбления): требует непустой инвентарь у команды цели', () => {
		const invoker = unit({ id: 'a1', team: 0 });
		const enemy = unit({ id: 'e1', team: 1 });
		const emptyTeams: [BattleTeamEconomy, BattleTeamEconomy] = [
			{ gold: 0, inventory: [] },
			{ gold: 0, inventory: [] },
		];
		const loadedTeams: [BattleTeamEconomy, BattleTeamEconomy] = [
			{ gold: 0, inventory: [] },
			{
				gold: 0,
				inventory: [
					{
						code: 367,
						name: 'Зелье',
						description: '',
						quantity: 1,
						category: 7,
						tier: 3,
						target: 'ally',
					},
				],
			},
		];

		expect(
			legalItemTargetIds([invoker, enemy], invoker, 'enemy', { itemCode: 444, teams: emptyTeams }),
		).toEqual([]);
		expect(
			legalItemTargetIds([invoker, enemy], invoker, 'enemy', { itemCode: 444, teams: loadedTeams }),
		).toEqual(['e1']);
	});
});
