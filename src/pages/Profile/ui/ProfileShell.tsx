import { Outlet, useRouterState } from '@tanstack/react-router';
import { useUnit } from 'effector-react';

import { $player } from '@/entities/player';
import { getSceneUrl } from '@/shared/lib/staticUrl';
import { FiligreePlaque } from '@/shared/ui/Filigree';
import { PageFrame } from '@/shared/ui/PageFrame';
import { PlayerIdentity } from '@/shared/ui/PlayerAvatar';

import { ProfileNav } from './ProfileNav';
import classes from './ProfileShell.module.css';

const SECTION_META: Record<string, { title: string; lead: string }> = {
	settings: {
		title: 'Настройки профиля',
		lead: 'Ваше игровое имя на арене и гербовый портрет.',
	},
	dossier: {
		title: 'Любимые герои',
		lead: 'Герои, которых вы чаще всего брали в свой отряд в завершённых поединках.',
	},
	presets: {
		title: 'Сохранённые отряды',
		lead: 'Готовые расстановки героев по рядам для быстрого старта в Зале поединков.',
	},
};

const metaForPath = (pathname: string) => {
	if (pathname.startsWith('/profile/dossier')) {
		return SECTION_META.dossier;
	}
	if (pathname.startsWith('/profile/presets')) {
		return SECTION_META.presets;
	}
	return SECTION_META.settings;
};

export const ProfileShell = () => {
	const pathname = useRouterState({ select: (state) => state.location.pathname });
	const player = useUnit($player);
	const meta = metaForPath(pathname);

	return (
		<PageFrame
			title={meta.title}
			eyebrow="Личный кабинет"
			width="wide"
			lead={meta.lead}
			scene={getSceneUrl('larian-sanctum.webp')}
			actions={
				player ? (
					<div className={classes.commanderBadge}>
						<PlayerIdentity name={player.displayName} avatarUrl={player.avatarUrl} size={32} />
					</div>
				) : undefined
			}
		>
			<div className={classes.layout}>
				<aside className={classes.side}>
					<ProfileNav />
				</aside>
				<FiligreePlaque className={classes.main} contentClassName={classes.mainInner}>
					<Outlet />
				</FiligreePlaque>
			</div>
		</PageFrame>
	);
};
