import { z } from 'zod';

import { apiFetchJson } from '@/shared/api/http';

import type { HeroClass } from '../model/types';

const heroRoleTagSchema = z.object({
	id: z.string(),
	label: z.string(),
	mood: z.string(),
});

const heroClassSchema: z.ZodType<HeroClass> = z.object({
	code: z.string(),
	displayName: z.string(),
	description: z.string(),
	roleSummary: z.string(),
	tags: z.array(heroRoleTagSchema),
	isPlayable: z.boolean(),
	sortOrder: z.number(),
	health: z.number(),
	damage: z.number(),
	armor: z.number(),
	initiative: z.number(),
	dodge: z.number(),
	luck: z.number(),
	morale: z.number(),
	mana: z.number(),
	maxMana: z.number(),
	power: z.number(),
	gold: z.number(),
	accuracy: z.number(),
	size: z.number(),
});

const heroListResponseSchema = z.object({
	items: z.array(heroClassSchema),
});

const favoriteHeroStatSchema = z.object({
	code: z.string(),
	displayName: z.string(),
	pickCount: z.number(),
});

const parseHero = (data: unknown): HeroClass => {
	const parsed = heroClassSchema.safeParse(data);
	if (!parsed.success) {
		throw new Error('Некорректный ответ героя');
	}
	return parsed.data;
};

/**
 * Загружает список героев. По умолчанию возвращает только играбельных (`playableOnly: true`);
 * для полного реестра книги знаний (включая призывы и боевые облики) передайте `{ playableOnly: false }`.
 */
export async function fetchHeroes(options?: {
	readonly playableOnly?: boolean;
}): Promise<HeroClass[]> {
	const path = options?.playableOnly === false ? '/heroes?playableOnly=false' : '/heroes';
	return apiFetchJson(
		path,
		undefined,
		(data) => {
			const parsed = heroListResponseSchema.safeParse(data);
			if (!parsed.success) {
				throw new Error('Некорректный список героев');
			}
			return parsed.data.items;
		},
		'Не удалось загрузить героев',
	);
}

/**
 * Загружает карточку героя по коду.
 */
export async function fetchHeroByCode(code: string): Promise<HeroClass> {
	return apiFetchJson(
		`/heroes/${encodeURIComponent(code)}`,
		undefined,
		parseHero,
		'Герой не найден',
	);
}

export type FavoriteHeroStat = z.infer<typeof favoriteHeroStatSchema>;

/**
 * Глобальный топ героев по числу выборов на арене.
 */
export async function fetchFavoriteHeroes(limit = 24): Promise<FavoriteHeroStat[]> {
	const suffix = limit === 24 ? '' : `?limit=${encodeURIComponent(String(limit))}`;
	return apiFetchJson(
		`/heroes/favorites${suffix}`,
		undefined,
		(data) => {
			if (!Array.isArray(data)) {
				throw new Error('Некорректный список популярных героев');
			}
			return data.flatMap((entry) => {
				const parsed = favoriteHeroStatSchema.safeParse(entry);
				return parsed.success ? [parsed.data] : [];
			});
		},
		'Не удалось загрузить популярных героев',
	);
}
