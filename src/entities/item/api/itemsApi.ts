import { z } from 'zod';

import { apiFetchJson } from '@/shared/api/http';

import type { ItemBrief, PerkBrief } from '../model/types';

const itemTargetSchema = z.enum(['self', 'ally', 'allySummon', 'enemy', 'enemySummon', 'sellOnly']);

const itemBriefSchema: z.ZodType<ItemBrief> = z.object({
	code: z.number(),
	name: z.string(),
	cost: z.number(),
	description: z.string(),
	category: z.number(),
	tier: z.number(),
	target: itemTargetSchema,
	sellOnly: z.boolean(),
});

const perkBriefSchema: z.ZodType<PerkBrief> = z.object({
	id: z.string(),
	name: z.string(),
	description: z.string(),
	kind: z.enum(['item', 'other']),
	category: z.number().optional(),
});

const listEnvelopeSchema = z.object({
	items: z.array(z.unknown()),
});

/**
 * Публичный каталог предметов.
 */
export async function fetchItems(): Promise<ItemBrief[]> {
	return apiFetchJson(
		'/items',
		undefined,
		(data) => {
			const envelope = listEnvelopeSchema.safeParse(data);
			if (!envelope.success) {
				throw new Error('Некорректный список предметов');
			}
			return envelope.data.items.flatMap((entry) => {
				const parsed = itemBriefSchema.safeParse(entry);
				return parsed.success ? [parsed.data] : [];
			});
		},
		'Не удалось загрузить предметы',
	);
}

/**
 * Публичный каталог перков.
 */
export async function fetchPerks(): Promise<PerkBrief[]> {
	return apiFetchJson(
		'/perks',
		undefined,
		(data) => {
			const envelope = listEnvelopeSchema.safeParse(data);
			if (!envelope.success) {
				throw new Error('Некорректный список перков');
			}
			return envelope.data.items.flatMap((entry) => {
				const parsed = perkBriefSchema.safeParse(entry);
				return parsed.success ? [parsed.data] : [];
			});
		},
		'Не удалось загрузить перки',
	);
}
