import { ApiError, apiFetch, apiFetchJson } from '@/shared/api/http';
import { API_BASE_URL } from '@/shared/constants';

import type { AuthProvider, Player } from '../model/types';

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null;

const parsePlayer = (data: unknown): Player => {
	if (!isRecord(data) || typeof data.id !== 'string' || typeof data.displayName !== 'string') {
		throw new Error('Некорректный ответ игрока');
	}
	const providers = Array.isArray(data.providers)
		? data.providers.filter((item): item is string => typeof item === 'string')
		: [];
	const role = data.role === 'admin' || data.role === 'creator' ? data.role : 'player';
	return {
		id: data.id,
		displayName: data.displayName,
		email: typeof data.email === 'string' ? data.email : null,
		avatarUrl: typeof data.avatarUrl === 'string' ? data.avatarUrl : null,
		role,
		providers,
		createdAt: String(data.createdAt),
	};
};

export type FavoriteHero = {
	code: string;
	displayName: string;
	pickCount: number;
};

const parseFavoriteHeroes = (data: unknown): FavoriteHero[] => {
	if (!Array.isArray(data)) {
		throw new Error('Некорректный список любимых героев');
	}
	return data
		.filter(isRecord)
		.filter(
			(item) =>
				typeof item.code === 'string' &&
				typeof item.displayName === 'string' &&
				typeof item.pickCount === 'number',
		)
		.map((item) => ({
			code: item.code as string,
			displayName: item.displayName as string,
			pickCount: item.pickCount as number,
		}));
};

/**
 * Текущий игрок из сессии; null — гость (200 + JSON null / пустое тело / 401 / 204).
 */
export async function fetchCurrentPlayer(): Promise<Player | null> {
	const response = await apiFetch('/players/me');
	if (response.status === 401 || response.status === 204) {
		return null;
	}
	if (!response.ok) {
		let message = 'Не удалось проверить сессию';
		try {
			const data: unknown = await response.json();
			if (
				typeof data === 'object' &&
				data !== null &&
				'message' in data &&
				typeof (data as { message: unknown }).message === 'string'
			) {
				message = (data as { message: string }).message;
			}
		} catch {
			/* ignore */
		}
		throw new ApiError(message, response.status);
	}
	const text = await response.text();
	const trimmed = text.trim();
	if (!trimmed || trimmed === 'null') {
		return null;
	}
	let data: unknown;
	try {
		data = JSON.parse(trimmed) as unknown;
	} catch {
		return null;
	}
	if (data === null) {
		return null;
	}
	return parsePlayer(data);
}

/**
 * Любимые герои текущего игрока по числу выборов.
 */
export async function fetchMyFavoriteHeroes(limit = 5): Promise<FavoriteHero[]> {
	const suffix = limit === 5 ? '' : `?limit=${encodeURIComponent(String(limit))}`;
	return apiFetchJson(
		`/players/me/favorite-heroes${suffix}`,
		undefined,
		parseFavoriteHeroes,
		'Не удалось загрузить любимых героев',
	);
}

/**
 * Смена displayName.
 */
export async function updateMyProfile(displayName: string): Promise<Player> {
	return apiFetchJson(
		'/players/me',
		{ method: 'PATCH', body: JSON.stringify({ displayName }) },
		parsePlayer,
		'Не удалось сохранить профиль',
	);
}

const AVATAR_MAX_SIDE = 256;
const AVATAR_WEBP_QUALITY = 0.85;

/**
 * Сжимает аватар на клиенте (квадратный кроп до 256×256 WebP), чтобы не слать мегабайтные оригиналы.
 * Для GIF или при ошибке Canvas возвращает исходный файл.
 */
async function compressAvatarFile(file: File): Promise<File> {
	if (typeof document === 'undefined' || file.type === 'image/gif') {
		return file;
	}
	const objectUrl = URL.createObjectURL(file);
	try {
		const img = await new Promise<HTMLImageElement>((resolve, reject) => {
			const el = new Image();
			el.onload = () => resolve(el);
			el.onerror = () => reject(new Error('Image decode failed'));
			el.src = objectUrl;
		});
		const srcW = img.naturalWidth;
		const srcH = img.naturalHeight;
		if (!srcW || !srcH) {
			return file;
		}
		const side = Math.min(srcW, srcH);
		const sx = Math.floor((srcW - side) / 2);
		const sy = Math.floor((srcH - side) / 2);
		const target = Math.min(side, AVATAR_MAX_SIDE);

		const canvas = document.createElement('canvas');
		canvas.width = target;
		canvas.height = target;
		const ctx = canvas.getContext('2d');
		if (!ctx) {
			return file;
		}
		ctx.drawImage(img, sx, sy, side, side, 0, 0, target, target);

		const blob = await new Promise<Blob | null>((resolve) =>
			canvas.toBlob(resolve, 'image/webp', AVATAR_WEBP_QUALITY),
		);
		if (!blob || blob.size <= 0 || blob.size >= file.size) {
			return file;
		}
		const stem = file.name.replace(/\.[^.]+$/, '') || 'avatar';
		return new File([blob], `${stem}.webp`, { type: 'image/webp' });
	} catch {
		return file;
	} finally {
		URL.revokeObjectURL(objectUrl);
	}
}

/**
 * Загрузка аватара на volume (`/static/images/avatars/…`).
 */
export async function uploadMyAvatar(file: File): Promise<Player> {
	const prepared = await compressAvatarFile(file);
	const form = new FormData();
	form.append('file', prepared);
	return apiFetchJson(
		'/players/me/avatar',
		{ method: 'POST', body: form },
		parsePlayer,
		'Не удалось загрузить аватар',
	);
}

/**
 * Список включённых провайдеров входа.
 */
export async function fetchAuthProviders(): Promise<AuthProvider[]> {
	return apiFetchJson(
		'/auth/providers',
		undefined,
		(data) => {
			if (!isRecord(data) || !Array.isArray(data.items)) {
				throw new Error('Некорректный список провайдеров');
			}
			return data.items
				.filter(isRecord)
				.filter((item) => typeof item.id === 'string' && typeof item.label === 'string')
				.map((item) => ({ id: item.id as string, label: item.label as string }));
		},
		'Не удалось загрузить способы входа',
	);
}

/**
 * URL старта входа через провайдера на API.
 */
export function getOAuthStartUrl(providerId: string): string {
	return `${API_BASE_URL}/auth/${encodeURIComponent(providerId)}`;
}

/**
 * Вход по логину/почте и паролю.
 */
export async function loginWithPassword(input: {
	readonly loginOrEmail: string;
	readonly password: string;
}): Promise<{ playerId: string; displayName: string }> {
	return apiFetchJson(
		'/auth/login',
		{
			method: 'POST',
			body: JSON.stringify({
				loginOrEmail: input.loginOrEmail,
				password: input.password,
			}),
		},
		(data) => {
			if (
				!isRecord(data) ||
				data.ok !== true ||
				typeof data.playerId !== 'string' ||
				typeof data.displayName !== 'string'
			) {
				throw new Error('Некорректный ответ входа');
			}
			return { playerId: data.playerId, displayName: data.displayName };
		},
		'Неверный логин или пароль',
	);
}

/**
 * Выход: очистка cookie сессии на API.
 */
export async function logoutPlayer(): Promise<void> {
	await apiFetchJson('/auth/logout', { method: 'POST' }, () => undefined, 'Не удалось выйти');
}
