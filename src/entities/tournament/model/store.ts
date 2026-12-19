import { createEffect, createEvent, createStore, sample } from 'effector';

import { $player } from '@/entities/player';

import { fetchMyTournamentInvites } from '../api/tournamentsApi';
import type { MyTournamentInvite } from './types';

export const myInvitesRequested = createEvent();

export const fetchMyInvitesFx = createEffect<void, MyTournamentInvite[]>(async () => {
	return fetchMyTournamentInvites();
});

export const $myTournamentInvites = createStore<MyTournamentInvite[]>([])
	.on(fetchMyInvitesFx.doneData, (_, list) => list)
	.on($player, (state, player) => (player ? state : []));

export const $myTournamentInvitesLoading = fetchMyInvitesFx.pending;

export const $pendingTournamentInvitesCount = $myTournamentInvites.map(
	(list) => list.filter((item) => item.status === 'pending').length,
);

sample({
	clock: myInvitesRequested,
	source: $player,
	filter: (player) => Boolean(player),
	fn: () => undefined,
	target: fetchMyInvitesFx,
});

sample({
	clock: $player,
	filter: (player) => Boolean(player),
	fn: () => undefined,
	target: fetchMyInvitesFx,
});
