import { describe, expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import { classStartingPerks, ITEM_PERK_ID_BY_CATEGORY, PERK_NAME } from '@/entities/item';
import { DEFAULT_MATCH_RULES, MATCH_RULES_LIMITS } from '@/entities/match';
import {
	getEffectMeta,
	MENTAL_ILLNESS_META,
	type MentalIllnessKind,
} from '@/features/battle/model/effectMeta';

import { getHeroBaseResists } from './heroBaseResists';

const serviceGameDir = resolve(import.meta.dir, '../../../../../sylvenarr-service/src/game');

describe('Service <-> Client game contracts parity', () => {
	test.skipIf(!existsSync(serviceGameDir))(
		'MatchRules, perks, starting perks, base resists, EffectId and MentalIllnessKind match sylvenarr-service 1:1',
		async () => {
			const [srvMatchRules, srvPerks, srvClassSetup, srvRegistry, srvDefaultResists, srvTypes] =
				await Promise.all([
					import('../../../../../sylvenarr-service/src/game/matchRules'),
					import('../../../../../sylvenarr-service/src/game/perks/catalog'),
					import('../../../../../sylvenarr-service/src/game/economy/class-setup'),
					import('../../../../../sylvenarr-service/src/game/combat/abilities/registry'),
					import('../../../../../sylvenarr-service/src/game/combat/defaultResists'),
					import('../../../../../sylvenarr-service/src/game/combat/types'),
				]);

			// 1. Дефолты и диапазоны правил матча
			expect(DEFAULT_MATCH_RULES).toEqual(srvMatchRules.DEFAULT_MATCH_RULES);
			expect(MATCH_RULES_LIMITS.initialTeamSize).toEqual(
				srvMatchRules.MATCH_RULES_LIMITS.initialTeamSize,
			);
			expect(MATCH_RULES_LIMITS.maxTeamSize).toEqual(srvMatchRules.MATCH_RULES_LIMITS.maxTeamSize);
			expect(MATCH_RULES_LIMITS.maxRowSize).toEqual(srvMatchRules.MATCH_RULES_LIMITS.maxRowSize);
			expect(MATCH_RULES_LIMITS.maxRounds.min).toBe(srvMatchRules.MATCH_RULES_LIMITS.maxRounds.min);
			expect(MATCH_RULES_LIMITS.maxRounds.max).toBe(srvMatchRules.MATCH_RULES_LIMITS.maxRounds.max);
			expect(MATCH_RULES_LIMITS.startingLevel.min).toBe(
				srvMatchRules.MATCH_RULES_LIMITS.startingLevel.min,
			);
			expect(MATCH_RULES_LIMITS.startingLevel.max).toBe(
				srvMatchRules.MATCH_RULES_LIMITS.startingLevel.max,
			);
			expect(MATCH_RULES_LIMITS.healthPercent.min).toBe(
				Math.round(srvMatchRules.MATCH_RULES_LIMITS.healthBonus.min * 100),
			);
			expect(MATCH_RULES_LIMITS.healthPercent.max).toBe(
				Math.round(srvMatchRules.MATCH_RULES_LIMITS.healthBonus.max * 100),
			);

			// 2. Каталог перков и категории предметов
			expect(Object.keys(PERK_NAME).sort()).toEqual(
				srvPerks.PERK_CATALOG.map((p: { id: string }) => p.id).sort(),
			);
			for (const perk of srvPerks.PERK_CATALOG) {
				expect(PERK_NAME[perk.id]).toBe(perk.name);
				if (perk.kind === 'item' && typeof perk.category === 'number') {
					expect(ITEM_PERK_ID_BY_CATEGORY[perk.category]).toBe(perk.id);
				}
			}

			// 3. Стартовые перки всех 34 классов
			for (const code of srvRegistry.PILOT_CLASS_CODES) {
				expect([...classStartingPerks(code)]).toEqual([...srvClassSetup.expectedClassPerks(code)]);
			}

			// 4. Базовые сопротивления и варды всех классов
			for (const code of srvRegistry.PILOT_CLASS_CODES) {
				const srvMap = srvDefaultResists.DEFAULT_RESISTS[code] ?? {};
				const cliList = getHeroBaseResists(code);
				expect(cliList.map((r) => r.source).sort()).toEqual(Object.keys(srvMap).sort());
				for (const cliEntry of cliList) {
					const srvEntry = srvMap[cliEntry.source as keyof typeof srvMap];
					expect(cliEntry.value).toBe(srvEntry?.value ?? 0);
					expect(cliEntry.immune).toBe(Boolean(srvEntry?.immune));
					expect(cliEntry.wardCharges).toBe(
						srvEntry?.wardCharges && srvEntry.wardCharges > 0 ? srvEntry.wardCharges : null,
					);
				}
			}

			// 5. Все 62 EffectId и 5 MentalIllnessKind описаны на клиенте без неизвестного фолбэка
			for (const effectId of srvTypes.ALL_EFFECT_IDS) {
				const meta = getEffectMeta(effectId);
				expect(meta.id).toBe(effectId);
				expect(meta.label).not.toBe(effectId);
				expect(meta.description.length).toBeGreaterThan(3);
			}
			for (const illness of srvTypes.MENTAL_ILLNESS_KINDS) {
				const meta = MENTAL_ILLNESS_META[illness as MentalIllnessKind];
				expect(meta).toBeDefined();
				expect(meta.label.length).toBeGreaterThan(2);
			}
		},
	);
});
