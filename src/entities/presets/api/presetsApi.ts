import { z } from 'zod';

import { apiFetchJson } from '@/shared/api/http';

import type { SquadPreset, SquadPresetListScope, SquadPresetWritePayload } from '../model/types';

const squadPresetSlotSchema = z.object({
	id: z.string(),
	slotOrder: z.number(),
	heroClassCode: z.string(),
	displayName: z.string(),
	size: z.number(),
	row: z.number(),
});

const squadPresetSchema: z.ZodType<SquadPreset> = z.object({
	id: z.string(),
	name: z.string(),
	teamSize: z.number(),
	isGlobal: z.boolean(),
	catalogCode: z.string().nullable(),
	createdAt: z.string(),
	updatedAt: z.string(),
	slots: z.array(squadPresetSlotSchema),
});

const parsePreset = (data: unknown): SquadPreset => {
	const parsed = squadPresetSchema.safeParse(data);
	if (!parsed.success) {
		throw new Error('Некорректный ответ пресета');
	}
	return parsed.data;
};

/**
 * Список пресетов (свои и/или глобальные).
 */
export async function fetchPresets(input?: {
	readonly teamSize?: number;
	readonly scope?: SquadPresetListScope;
}): Promise<SquadPreset[]> {
	const params = new URLSearchParams();
	if (typeof input?.teamSize === 'number') {
		params.set('teamSize', String(input.teamSize));
	}
	if (input?.scope) {
		params.set('scope', input.scope);
	}
	const query = params.toString();
	return apiFetchJson(
		`/presets${query ? `?${query}` : ''}`,
		undefined,
		(data) => {
			if (!Array.isArray(data)) {
				throw new Error('Некорректный список пресетов');
			}
			return data.map(parsePreset);
		},
		'Не удалось загрузить пресеты',
	);
}

/**
 * Создать пресет (global: true — только admin).
 */
export async function createPreset(payload: SquadPresetWritePayload): Promise<SquadPreset> {
	return apiFetchJson(
		'/presets',
		{ method: 'POST', body: JSON.stringify(payload) },
		parsePreset,
		'Не удалось создать пресет',
	);
}

/**
 * Обновить пресет.
 */
export async function updatePreset(
	id: string,
	payload: Partial<SquadPresetWritePayload>,
): Promise<SquadPreset> {
	return apiFetchJson(
		`/presets/${encodeURIComponent(id)}`,
		{ method: 'PATCH', body: JSON.stringify(payload) },
		parsePreset,
		'Не удалось обновить пресет',
	);
}

/**
 * Удалить пресет.
 */
export async function deletePreset(id: string): Promise<void> {
	await apiFetchJson(
		`/presets/${encodeURIComponent(id)}`,
		{ method: 'DELETE' },
		() => undefined,
		'Не удалось удалить пресет',
	);
}
