import { Link, useRouterState } from '@tanstack/react-router';
import { History, Layers, Settings, Shield } from 'lucide-react';

import classes from './ProfileShell.module.css';

const LINKS = [
	{ to: '/profile/dossier' as const, label: 'Любимые герои', Icon: Shield },
	{ to: '/profile/presets' as const, label: 'Сохранённые отряды', Icon: Layers },
	{ to: '/profile/settings' as const, label: 'Настройки', Icon: Settings },
	{ to: '/matches' as const, label: 'История боёв', Icon: History },
];

export const ProfileNav = () => {
	const pathname = useRouterState({ select: (state) => state.location.pathname });

	return (
		<nav className={classes.sideNav} aria-label="Разделы профиля">
			{LINKS.map((link) => {
				const active = pathname.startsWith(link.to);
				return (
					<Link
						key={link.to}
						to={link.to}
						className={[classes.link, active ? classes.linkActive : null].filter(Boolean).join(' ')}
						aria-current={active ? 'page' : undefined}
					>
						<link.Icon size={16} aria-hidden />
						<span>{link.label}</span>
					</Link>
				);
			})}
		</nav>
	);
};
