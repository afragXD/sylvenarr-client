import { isRedirect, redirect } from '@tanstack/react-router';

import { isCreatorRole, isStaffRole } from '@/shared/lib/staffRole';

import { ensureSessionFx } from '../model/session';
import type { PlayerRole } from '../model/types';

function createRoleGuard(predicate: (role: PlayerRole) => boolean): () => Promise<void> {
	return async (): Promise<void> => {
		try {
			const player = await ensureSessionFx();
			if (!player) {
				throw redirect({ to: '/sign-in' });
			}
			if (!predicate(player.role)) {
				throw redirect({ to: '/' });
			}
		} catch (error) {
			if (isRedirect(error)) {
				throw error;
			}
			throw redirect({ to: '/sign-in' });
		}
	};
}

/** beforeLoad: admin или creator, иначе на главную; гостей — на `/sign-in`. */
export const requireAdmin = createRoleGuard(isStaffRole);

/** beforeLoad: только creator, иначе на главную; гостей — на `/sign-in`. */
export const requireCreator = createRoleGuard(isCreatorRole);
