import { attach, createEffect, createEvent, createStore, sample } from 'effector';

import { fetchCurrentPlayer, logoutPlayer } from '../api/playersApi';
import type { Player } from './types';

/** Запросить текущую сессию (хедер, вход). */
export const sessionRequested = createEvent();

/** Локально подставить игрока после PATCH/upload аватара. */
export const playerUpdated = createEvent<Player>();

let inflightSessionRequest: Promise<Player | null> | null = null;

export const fetchSessionFx = createEffect(async (): Promise<Player | null> => {
	if (!inflightSessionRequest) {
		inflightSessionRequest = fetchCurrentPlayer().finally(() => {
			inflightSessionRequest = null;
		});
	}
	return inflightSessionRequest;
});

export const logoutFx = createEffect(async (): Promise<void> => {
	await logoutPlayer();
});

export const $player = createStore<Player | null>(null)
	.on(fetchSessionFx.doneData, (_, player) => player)
	.on(playerUpdated, (_, player) => player)
	.on(fetchSessionFx.fail, () => null)
	.reset(logoutFx.done);

/**
 * Сессия уже опрошена (успех или ошибка).
 * До true не показывать гостевые CTA — иначе вошедший мельком видит «Войти и играть» (AC-4).
 */
export const $sessionChecked = createStore(false)
	.on(fetchSessionFx.done, () => true)
	.on(playerUpdated, () => true)
	.on(fetchSessionFx.fail, () => true);

/**
 * Возвращает текущего игрока из стора `$player`, если сессия уже проверена,
 * иначе выполняет (или переиспользует активный) `fetchSessionFx` без дублирующих HTTP-запросов.
 */
export const ensureSessionFx = attach({
	source: { player: $player, checked: $sessionChecked },
	effect: async ({ player, checked }): Promise<Player | null> => {
		if (checked) {
			return player;
		}
		return fetchSessionFx();
	},
});

sample({
	clock: sessionRequested,
	target: fetchSessionFx,
});
