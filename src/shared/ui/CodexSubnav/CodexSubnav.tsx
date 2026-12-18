import { Link, useRouterState } from '@tanstack/react-router';
import { motion } from 'motion/react';

import classes from './CodexSubnav.module.css';

const CODEX_LINKS = [
	{ to: '/heroes', exact: true, label: 'Герои' },
	{ to: '/heroes/popular', exact: true, label: 'Выбор игроков' },
	{ to: '/heroes/items', exact: true, label: 'Артефакты' },
	{ to: '/heroes/perks', exact: true, label: 'Особые навыки' },
	{ to: '/heroes/effects', exact: true, label: 'Боевые состояния' },
] as const;

export const CodexSubnav = () => {
	const pathname = useRouterState({ select: (state) => state.location.pathname });

	const isLinkActive = (item: (typeof CODEX_LINKS)[number]): boolean => {
		if (pathname === item.to) {
			return true;
		}
		if (
			item.to === '/heroes' &&
			pathname.startsWith('/heroes/') &&
			!CODEX_LINKS.some((other) => other.to !== '/heroes' && pathname.startsWith(other.to))
		) {
			return true;
		}
		return false;
	};

	return (
		<nav className={classes.nav} aria-label="Разделы книги мира">
			{CODEX_LINKS.map((item) => {
				const active = isLinkActive(item);
				return (
					<Link
						key={item.to}
						to={item.to}
						className={[classes.link, active ? classes.linkActive : null].filter(Boolean).join(' ')}
					>
						{active ? (
							<motion.span
								layoutId="codex-subnav-pill"
								className={classes.pill}
								transition={{ type: 'spring', stiffness: 400, damping: 32 }}
							/>
						) : null}
						<span className={classes.label}>{item.label}</span>
					</Link>
				);
			})}
		</nav>
	);
};
