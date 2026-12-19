import { Avatar, Badge, Group, Menu, Stack, Text, UnstyledButton } from '@mantine/core';
import { useWindowScroll } from '@mantine/hooks';
import { Link, useRouterState } from '@tanstack/react-router';
import { useUnit } from 'effector-react';
import { LogIn, LogOut, Swords, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';

import { $player, $sessionChecked, logoutFx, sessionRequested } from '@/entities/player';
import { $pendingTournamentInvitesCount } from '@/entities/tournament';
import { APP_TITLE } from '@/shared/constants';
import { takeAuthRedirect } from '@/shared/lib/authRedirect';
import { isCreatorRole, isStaffRole } from '@/shared/lib/staffRole';
import { resolveStaticUrl } from '@/shared/lib/staticUrl';
import { RuneGateIcon } from '@/shared/ui/BrandMark';
import { OrnateLink } from '@/shared/ui/OrnateButton';
import { SiteMenu } from '@/widgets/SiteMenu';

import classes from './Header.module.css';

const PRIMARY_NAV = [
	{ to: '/heroes', matchPrefix: '/heroes', excludePrefix: '/heroes/items', label: 'Герои' },
	{ to: '/heroes/items', matchPrefix: '/heroes/items', excludePrefix: null, label: 'Артефакты' },
	{ to: '/tournaments', matchPrefix: '/tournaments', excludePrefix: null, label: 'Турниры' },
	{ to: '/rating', matchPrefix: '/rating', excludePrefix: null, label: 'Зал славы' },
	{ to: '/news', matchPrefix: '/news', excludePrefix: null, label: 'Новости' },
] as const;

const initialsFromName = (name: string): string => {
	const parts = name.trim().split(/\s+/).filter(Boolean);
	if (parts.length === 0) {
		return '?';
	}
	if (parts.length === 1) {
		return parts[0].slice(0, 2).toUpperCase();
	}
	return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
};

export const Header = () => {
	const player = useUnit($player);
	const sessionChecked = useUnit($sessionChecked);
	const pendingInvitesCount = useUnit($pendingTournamentInvitesCount);
	const pathname = useRouterState({ select: (state) => state.location.pathname });
	const [isLoggingOut, setIsLoggingOut] = useState(false);
	const [menuOpen, setMenuOpen] = useState(false);
	const [scroll] = useWindowScroll();
	const scrolled = scroll.y > 32;

	useEffect(() => {
		sessionRequested();
	}, []);

	useEffect(() => {
		if (!player) {
			return;
		}
		const redirect = takeAuthRedirect();
		if (!redirect) {
			return;
		}
		const here = `${window.location.pathname}${window.location.search}`;
		if (redirect === here) {
			return;
		}
		window.location.assign(redirect);
	}, [player]);

	const handleLogout = async () => {
		setIsLoggingOut(true);
		try {
			await logoutFx();
		} catch {
			/* ignore */
		} finally {
			setIsLoggingOut(false);
		}
	};

	const isLobbyActive = pathname === '/lobby' || pathname.startsWith('/lobby/');
	const avatarSrc = resolveStaticUrl(player?.avatarUrl) ?? player?.avatarUrl ?? undefined;

	const isNavActive = (item: (typeof PRIMARY_NAV)[number]): boolean => {
		if (item.excludePrefix && pathname.startsWith(item.excludePrefix)) {
			return false;
		}
		return (
			pathname === item.to ||
			pathname.startsWith(`${item.matchPrefix}/`) ||
			pathname === item.matchPrefix
		);
	};

	return (
		<>
			<div
				className={[classes.header, scrolled ? classes.headerScrolled : null]
					.filter(Boolean)
					.join(' ')}
			>
				<div className={classes.bar}>
					<Link to="/" className={classes.brand} aria-label={`${APP_TITLE} Origins`}>
						<span className={classes.mark} aria-hidden>
							<RuneGateIcon size={33} />
						</span>
						<span className={classes.brandCopy}>
							<span className={classes.wordmark}>{APP_TITLE}</span>
							<span className={classes.submark}>ORIGINS</span>
						</span>
					</Link>

					<nav className={classes.nav} aria-label="Разделы игры">
						{PRIMARY_NAV.map((item) => {
							const active = isNavActive(item);
							return (
								<Link
									key={item.to}
									to={item.to}
									className={[classes.navLink, active ? classes.navLinkActive : null]
										.filter(Boolean)
										.join(' ')}
								>
									<span className={classes.navLabel}>
										{item.label}
										{item.to === '/tournaments' && pendingInvitesCount > 0 ? (
											<Badge size="xs" color="red" variant="filled" ml={5} radius="xs">
												{pendingInvitesCount}
											</Badge>
										) : null}
									</span>
									{active ? (
										<motion.span
											layoutId="larian-header-underline"
											className={classes.navUnderline}
											transition={{ type: 'spring', stiffness: 400, damping: 34 }}
										>
											<span className={classes.navDiamond} aria-hidden />
										</motion.span>
									) : null}
								</Link>
							);
						})}
					</nav>

					<div className={classes.right}>
						<OrnateLink
							to="/lobby"
							variant="crimson"
							size="sm"
							withDiamonds={false}
							className={[classes.ctaBtn, isLobbyActive ? classes.ctaBtnActive : null]
								.filter(Boolean)
								.join(' ')}
						>
							<Swords size={15} aria-hidden />
							<span>Зал боёв</span>
						</OrnateLink>

						{player ? (
							<Menu shadow="md" width={248} position="bottom-end" offset={10}>
								<Menu.Target>
									<UnstyledButton
										aria-label={`Меню игрока: ${player.displayName}`}
										title={player.displayName}
										className={classes.accountBtn}
									>
										<Avatar src={avatarSrc} alt="" radius="xl" size={30} color="brand">
											{initialsFromName(player.displayName)}
										</Avatar>
										<span className={classes.accountName}>
											<span className={classes.accountNameText}>{player.displayName}</span>
											<span className={classes.accountCaret} aria-hidden>
												▾
											</span>
										</span>
									</UnstyledButton>
								</Menu.Target>
								<Menu.Dropdown className={classes.menu}>
									<Menu.Item component={Link} to="/profile/dossier">
										<Group gap="sm" wrap="nowrap" align="flex-start">
											<Avatar src={avatarSrc} alt="" radius="xl" size={32} color="brand">
												{initialsFromName(player.displayName)}
											</Avatar>
											<Stack gap={2} style={{ minWidth: 0 }}>
												<Text size="sm" fw={600} c="var(--app-text)" lineClamp={1}>
													{player.displayName}
												</Text>
												{player.email ? (
													<Text size="xs" c="var(--app-text-muted)" lineClamp={1}>
														{player.email}
													</Text>
												) : null}
											</Stack>
										</Group>
									</Menu.Item>
									<Menu.Divider />
									<Menu.Item component={Link} to="/profile/dossier">
										Мой профиль
									</Menu.Item>
									<Menu.Item component={Link} to="/matches">
										История боёв
									</Menu.Item>
									<Menu.Item component={Link} to="/profile/presets">
										Сохранённые отряды
									</Menu.Item>
									<Menu.Item component={Link} to="/profile/settings">
										Настройки
									</Menu.Item>
									{isStaffRole(player.role) ? (
										<>
											<Menu.Item component={Link} to="/admin/tournaments">
												Управление турнирами
											</Menu.Item>
											<Menu.Item component={Link} to="/admin/news">
												Управление новостями
											</Menu.Item>
										</>
									) : null}
									{isCreatorRole(player.role) ? (
										<Menu.Item component={Link} to="/creator/matches">
											Редактор боёв
										</Menu.Item>
									) : null}
									<Menu.Divider />
									<Menu.Item
										className={classes.logoutItem}
										leftSection={<LogOut size={14} />}
										disabled={isLoggingOut}
										onClick={() => void handleLogout()}
									>
										Выйти из аккаунта
									</Menu.Item>
								</Menu.Dropdown>
							</Menu>
						) : sessionChecked ? (
							<Link to="/sign-in" className={classes.signInBtn}>
								<LogIn size={14} aria-hidden />
								<span>Войти</span>
							</Link>
						) : null}

						<button
							type="button"
							className={[classes.burger, menuOpen ? classes.burgerOpen : null]
								.filter(Boolean)
								.join(' ')}
							aria-label={menuOpen ? 'Закрыть меню разделов' : 'Открыть все разделы'}
							aria-expanded={menuOpen}
							onClick={() => setMenuOpen((open) => !open)}
						>
							{menuOpen ? (
								<X size={18} aria-hidden />
							) : (
								<>
									<span />
									<span />
								</>
							)}
						</button>
					</div>
				</div>
				<div className={classes.bottomRule} aria-hidden>
					<span className={classes.bottomJewel} />
				</div>
			</div>

			<SiteMenu
				opened={menuOpen}
				onClose={() => setMenuOpen(false)}
				isAdmin={isStaffRole(player?.role)}
				isCreator={isCreatorRole(player?.role)}
				isSignedIn={Boolean(player)}
				sessionChecked={sessionChecked}
				displayName={player?.displayName}
				onLogout={() => void handleLogout()}
				isLoggingOut={isLoggingOut}
			/>
		</>
	);
};
