import { Drawer } from '@mantine/core';
import { Link } from '@tanstack/react-router';
import { ArrowUpRight, LogOut, Swords, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';

import { getHeroCharacterUrl } from '@/entities/hero';
import { getSceneUrl } from '@/shared/lib/staticUrl';
import { FiligreeDivider, FiligreePlaque } from '@/shared/ui/Filigree';
import { OrnateLink } from '@/shared/ui/OrnateButton';

import classes from './SiteMenu.module.css';

type MenuPreviewKey = 'sanctum' | 'grimoire' | 'warhall' | 'colosseum';

const PREVIEW_SCENES: Record<
	MenuPreviewKey,
	{
		scene: string;
		heroCode: string;
		title: string;
		caption: string;
	}
> = {
	sanctum: {
		scene: 'larian-sanctum.webp',
		heroCode: 'Archlich',
		title: 'Герои и способности',
		caption:
			'Двадцать семь уникальных бойцов: воины переднего края, стрелки, маги стихий, целители и повелители призыва.',
	},
	grimoire: {
		scene: 'larian-grimoire.webp',
		heroCode: 'Abbess',
		title: 'Лавка артефактов и навыки',
		caption:
			'Более ста предметов снаряжения, особые умения развития и наглядный справочник всех боевых состояний.',
	},
	warhall: {
		scene: 'larian-warhall.webp',
		heroCode: 'Titan',
		title: 'Зал поединков и славы',
		caption:
			'Создайте комнату для боя за пару секунд, пригласите соперника по коду и поднимитесь в список лучших игроков.',
	},
	colosseum: {
		scene: 'larian-colosseum.webp',
		heroCode: 'Antipaladin',
		title: 'Вести мира Сильвенарр',
		caption:
			'Свежие обновления игры, изменения баланса героев и ответы на главные вопросы перед вашим первым боем.',
	},
};

const COLUMNS = [
	{
		roman: 'I',
		title: 'Мир и герои',
		preview: 'sanctum' as MenuPreviewKey,
		links: [
			{
				to: '/heroes' as const,
				label: 'Книга героев',
				note: 'Все герои, их роли и способности',
				preview: 'sanctum' as MenuPreviewKey,
			},
			{
				to: '/heroes/popular' as const,
				label: 'Выбор игроков',
				note: 'Кого чаще всего берут в отряд',
				preview: 'sanctum' as MenuPreviewKey,
			},
			{
				to: '/heroes/items' as const,
				label: 'Артефакты и снаряжение',
				note: 'Оружие, доспехи и редкие реликвии',
				preview: 'grimoire' as MenuPreviewKey,
			},
			{
				to: '/heroes/perks' as const,
				label: 'Особые навыки',
				note: '25 умений усиления бойцов',
				preview: 'grimoire' as MenuPreviewKey,
			},
			{
				to: '/heroes/effects' as const,
				label: 'Боевые состояния',
				note: 'Благословения, проклятия и стихии',
				preview: 'grimoire' as MenuPreviewKey,
			},
		],
	},
	{
		roman: 'II',
		title: 'Арена и рейтинг',
		preview: 'warhall' as MenuPreviewKey,
		links: [
			{
				to: '/lobby' as const,
				label: 'Зал поединков',
				note: 'Начать бой, войти по коду или смотреть живые бои',
				preview: 'warhall' as MenuPreviewKey,
			},
			{
				to: '/tournaments' as const,
				label: 'Турниры',
				note: 'Открытые и закрытые турниры, сетка и расписание',
				preview: 'colosseum' as MenuPreviewKey,
			},
			{
				to: '/rating' as const,
				label: 'Зал славы',
				note: 'Таблица лучших игроков сезона',
				preview: 'warhall' as MenuPreviewKey,
			},
			{
				to: '/matches' as const,
				label: 'История боёв',
				note: 'Записи сыгранных поединков',
				preview: 'warhall' as MenuPreviewKey,
			},
		],
	},
	{
		roman: 'III',
		title: 'Вести и правила',
		preview: 'colosseum' as MenuPreviewKey,
		links: [
			{
				to: '/news' as const,
				label: 'Новости игры',
				note: 'Обновления, события и баланс',
				preview: 'colosseum' as MenuPreviewKey,
			},
			{
				to: '/' as const,
				hash: 'faq',
				label: 'Частые вопросы',
				note: 'Как устроены ряды, ходы и золото',
				preview: 'colosseum' as MenuPreviewKey,
			},
			{
				to: '/privacy' as const,
				label: 'Конфиденциальность',
				note: 'Правила хранения данных',
				preview: 'colosseum' as MenuPreviewKey,
			},
		],
	},
];

type SiteMenuProps = {
	opened: boolean;
	onClose: () => void;
	isAdmin?: boolean;
	isCreator?: boolean;
	isSignedIn?: boolean;
	sessionChecked?: boolean;
	displayName?: string;
	onLogout?: () => void;
	isLoggingOut?: boolean;
};

/**
 * Полноэкранный театральный занавес разделов с живой сменой художественной сцены.
 */
export const SiteMenu = ({
	opened,
	onClose,
	isAdmin = false,
	isCreator = false,
	isSignedIn = false,
	sessionChecked = false,
	displayName,
	onLogout,
	isLoggingOut = false,
}: SiteMenuProps) => {
	const [activePreview, setActivePreview] = useState<MenuPreviewKey>('sanctum');
	const promoTo = isSignedIn ? '/lobby' : '/sign-in';
	const promoCta = isSignedIn ? 'Перейти в зал боёв' : 'Начать игру бесплатно';
	const preview = PREVIEW_SCENES[activePreview];

	return (
		<Drawer
			opened={opened}
			onClose={onClose}
			position="top"
			size="100%"
			withCloseButton={false}
			className={classes.drawer}
			transitionProps={{ transition: 'fade', duration: 240 }}
			zIndex={400}
		>
			<div className={classes.shell}>
				<div className={classes.backdrop} aria-hidden>
					<AnimatePresence mode="wait">
						<motion.img
							key={preview.scene}
							src={getSceneUrl(preview.scene)}
							alt=""
							className={classes.backdropImg}
							draggable={false}
							initial={{ opacity: 0, scale: 1.03 }}
							animate={{ opacity: 0.3, scale: 1 }}
							exit={{ opacity: 0 }}
							transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
						/>
					</AnimatePresence>
					<div className={classes.backdropShade} />
				</div>

				<div className={classes.inner}>
					<div className={classes.top}>
						<span className={classes.label}>Карта мира Сильвенарр</span>
						<button
							type="button"
							className={classes.closeBtn}
							onClick={onClose}
							aria-label="Закрыть карту мира"
						>
							<span>Закрыть</span>
							<X size={17} aria-hidden />
						</button>
					</div>

					<div className={classes.grid}>
						<nav className={classes.columns} aria-label="Все разделы игры">
							{COLUMNS.map((column) => (
								<div key={column.title} className={classes.column}>
									<div className={classes.columnHead}>
										<span className={classes.columnRoman}>{column.roman}.</span>
										<h2 className={classes.columnTitle}>{column.title}</h2>
									</div>
									<ul className={classes.list}>
										{column.links.map((link) => (
											<li key={`${link.to}-${'hash' in link ? link.hash : ''}`}>
												<Link
													to={link.to}
													hash={'hash' in link ? link.hash : undefined}
													className={classes.link}
													onMouseEnter={() => setActivePreview(link.preview)}
													onFocus={() => setActivePreview(link.preview)}
													onClick={onClose}
												>
													<span className={classes.linkRow}>
														<span className={classes.linkTitle}>{link.label}</span>
														<ArrowUpRight size={15} className={classes.linkArrow} aria-hidden />
													</span>
													<span className={classes.linkNote}>{link.note}</span>
												</Link>
											</li>
										))}
									</ul>
								</div>
							))}

							{isSignedIn ? (
								<div className={classes.column}>
									<div className={classes.columnHead}>
										<span className={classes.columnRoman}>IV.</span>
										<h2 className={classes.columnTitle}>Личный кабинет</h2>
									</div>
									<ul className={classes.list}>
										<li>
											<Link to="/profile/dossier" className={classes.link} onClick={onClose}>
												<span className={classes.linkRow}>
													<span className={classes.linkTitle}>Мой профиль</span>
													<ArrowUpRight size={15} className={classes.linkArrow} aria-hidden />
												</span>
												<span className={classes.linkNote}>Любимые герои и статистика побед</span>
											</Link>
										</li>
										<li>
											<Link to="/profile/presets" className={classes.link} onClick={onClose}>
												<span className={classes.linkRow}>
													<span className={classes.linkTitle}>Сохранённые отряды</span>
													<ArrowUpRight size={15} className={classes.linkArrow} aria-hidden />
												</span>
												<span className={classes.linkNote}>Готовые расстановки героев</span>
											</Link>
										</li>
										<li>
											<Link to="/profile/settings" className={classes.link} onClick={onClose}>
												<span className={classes.linkRow}>
													<span className={classes.linkTitle}>Настройки</span>
													<ArrowUpRight size={15} className={classes.linkArrow} aria-hidden />
												</span>
												<span className={classes.linkNote}>Имя, портрет и пароль</span>
											</Link>
										</li>
										{isAdmin ? (
											<>
												<li>
													<Link to="/admin/tournaments" className={classes.link} onClick={onClose}>
														<span className={classes.linkRow}>
															<span className={classes.linkTitle}>Управление турнирами</span>
															<ArrowUpRight size={15} className={classes.linkArrow} aria-hidden />
														</span>
														<span className={classes.linkNote}>Сетки, приглашения и судейство</span>
													</Link>
												</li>
												<li>
													<Link to="/admin/news" className={classes.link} onClick={onClose}>
														<span className={classes.linkRow}>
															<span className={classes.linkTitle}>Управление новостями</span>
															<ArrowUpRight size={15} className={classes.linkArrow} aria-hidden />
														</span>
														<span className={classes.linkNote}>Публикация выпусков</span>
													</Link>
												</li>
											</>
										) : null}
										{isCreator ? (
											<li>
												<Link to="/creator/matches" className={classes.link} onClick={onClose}>
													<span className={classes.linkRow}>
														<span className={classes.linkTitle}>Редактор боёв</span>
														<ArrowUpRight size={15} className={classes.linkArrow} aria-hidden />
													</span>
													<span className={classes.linkNote}>Проверка сцен и механик</span>
												</Link>
											</li>
										) : null}
										{onLogout ? (
											<li style={{ marginTop: '0.5rem' }}>
												<button
													type="button"
													className={classes.logout}
													disabled={isLoggingOut}
													onClick={() => {
														onLogout();
														onClose();
													}}
												>
													<LogOut size={14} aria-hidden />
													<span>Выйти из аккаунта</span>
												</button>
											</li>
										) : null}
									</ul>
								</div>
							) : null}
						</nav>

						<div className={classes.previewCol}>
							<FiligreePlaque tone="crimson" className={classes.previewPlaque}>
								<div className={classes.previewArtBox}>
									<AnimatePresence mode="wait">
										<motion.img
											key={preview.heroCode}
											src={getHeroCharacterUrl(preview.heroCode)}
											alt=""
											className={classes.previewHeroImg}
											draggable={false}
											initial={{ opacity: 0, y: 12, scale: 0.96 }}
											animate={{ opacity: 1, y: 0, scale: 1 }}
											exit={{ opacity: 0, y: -8 }}
											transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
										/>
									</AnimatePresence>
								</div>
								<div className={classes.previewCopy}>
									<span className={classes.previewEyebrow}>
										{isSignedIn && displayName ? `Игрок: ${displayName}` : preview.title}
									</span>
									<h3 className={classes.previewTitle}>
										{isSignedIn ? 'Арена ждёт вашего хода' : preview.title}
									</h3>
									<p className={classes.previewText}>{preview.caption}</p>
									{sessionChecked ? (
										<OrnateLink
											to={promoTo}
											variant="crimson"
											size="md"
											withDiamonds={false}
											onClick={onClose}
										>
											<Swords size={16} aria-hidden />
											<span>{promoCta}</span>
										</OrnateLink>
									) : null}
								</div>
							</FiligreePlaque>
						</div>
					</div>

					<FiligreeDivider />
				</div>
			</div>
		</Drawer>
	);
};
