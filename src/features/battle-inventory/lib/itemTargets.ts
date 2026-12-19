import type {
	BattleTeamEconomy,
	BattleUnit,
	InventoryStack,
	TurnOrderEntry,
} from '@/entities/match';

import { isUnholyClass } from './unholyClasses';

export type LegalItemTargetOpts = {
	readonly itemCode?: number;
	readonly turnOrder?: readonly TurnOrderEntry[];
	readonly teams?: readonly [BattleTeamEconomy, BattleTeamEconomy];
};

export function legalItemTargetIds(
	units: readonly BattleUnit[],
	invoker: BattleUnit,
	target: InventoryStack['target'],
	opts?: LegalItemTargetOpts,
): string[] {
	if (target === 'sellOnly' || target === 'self') {
		return target === 'self' ? [invoker.id] : [];
	}
	const itemCode = opts?.itemCode;
	// 353 (Сфера страданий): требуется боевой дух в диапазоне [-150, -1].
	if (itemCode === 353) {
		const morale = invoker.morale;
		if (typeof morale === 'number' && (morale >= 0 || morale < -150)) {
			return [];
		}
	}
	// 797 (Конверт): требуется ОЗ >= floor(maxHp / 2).
	if (itemCode === 797 && invoker.health < Math.floor(invoker.maxHp / 2)) {
		return [];
	}
	return units
		.filter((unit) => {
			if (!unit.alive) {
				return false;
			}
			if (
				unit.id !== invoker.id &&
				(unit.effects ?? []).some((effect) => effect.id === 'INVISIBLE')
			) {
				return false;
			}
			switch (target) {
				case 'ally':
					if (unit.team !== invoker.team) {
						return false;
					}
					// 613 (Сфера времени): только союзник, который уже походил в этом раунде.
					if (itemCode === 613 && opts?.turnOrder) {
						return opts.turnOrder.some(
							(entry) => entry.unitId === unit.id && entry.phase === 'acted',
						);
					}
					return true;
				case 'allySummon':
					return unit.team === invoker.team && unit.isSummon;
				case 'enemy':
					if (unit.team === invoker.team) {
						return false;
					}
					// 448 (Посох вора): у команды цели должно быть золото > 0.
					if (itemCode === 448 && opts?.teams) {
						return (opts.teams[unit.team]?.gold ?? 0) > 0;
					}
					// 444 (Свиток разграбления): у команды цели должен быть непустой инвентарь.
					if (itemCode === 444 && opts?.teams) {
						const enemyInventory = opts.teams[unit.team]?.inventory;
						if (enemyInventory !== undefined) {
							return enemyInventory.some((stack) => stack.quantity > 0);
						}
					}
					return true;
				case 'enemySummon':
					return unit.team !== invoker.team && unit.isSummon && isUnholyClass(unit.heroClassCode);
				default:
					return false;
			}
		})
		.map((unit) => unit.id);
}

export function inventoryTotalCount(stacks: readonly InventoryStack[] | undefined): number {
	if (!stacks) {
		return 0;
	}
	return stacks.reduce((sum, stack) => sum + stack.quantity, 0);
}
