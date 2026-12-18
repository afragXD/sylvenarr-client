import { Link } from '@tanstack/react-router';
import { useUnit } from 'effector-react';

import { $player, $sessionChecked } from '@/entities/player';
import {
	APP_TITLE,
	AUTHOR_GITHUB_URL,
	AUTHOR_NAME,
	ORIGINAL_AUTHOR_NAME,
	ORIGINAL_AUTHOR_URL,
	ORIGINAL_BOT_URL,
} from '@/shared/constants';
import { RuneGateIcon } from '@/shared/ui/BrandMark';
import { FiligreeDivider } from '@/shared/ui/Filigree';

import classes from './Footer.module.css';

const BASE_COLUMNS = [
	{
		title: 'Книга знаний',
		links: [
			{ to: '/heroes', label: 'Герои Сильвенарра' },
			{ to: '/heroes/popular', label: 'Выбор игроков' },
			{ to: '/heroes/items', label: 'Артефакты и снаряжение' },
			{ to: '/heroes/perks', label: 'Особые навыки' },
			{ to: '/heroes/effects', label: 'Боевые состояния' },
		],
	},
	{
		title: 'Арена',
		links: [
			{ to: '/lobby', label: 'Зал поединков' },
			{ to: '/rating', label: 'Зал славы' },
			{ to: '/matches', label: 'История боёв' },
		],
	},
] as const;

export const Footer = () => {
	const player = useUnit($player);
	const sessionChecked = useUnit($sessionChecked);

	const projectLinks = [
		{ to: '/news', label: 'Новости и обновления' },
		{ to: '/', hash: 'faq', label: 'Частые вопросы' },
		{ to: '/privacy', label: 'Конфиденциальность' },
		...(sessionChecked && !player ? [{ to: '/sign-in', label: 'Войти в игру' }] : []),
	];

	const columns = [
		...BASE_COLUMNS,
		{
			title: 'Об игре',
			links: projectLinks,
		},
	];

	return (
		<footer className={classes.root}>
			<div className={classes.watermark} aria-hidden>
				SYLVENARR
			</div>

			<div className={classes.shell}>
				<FiligreeDivider />

				<div className={classes.grid}>
					<div className={classes.brandBlock}>
						<Link to="/" className={classes.brandLink}>
							<span className={classes.brandIcon}>
								<RuneGateIcon size={32} />
							</span>
							<span>
								<span className={classes.brandName}>{APP_TITLE}: Origins</span>
								<span className={classes.brandSub}>Пошаговые тактические дуэли</span>
							</span>
						</Link>
						<p className={classes.brandSummary}>
							Соревновательная браузерная игра в мире тёмного фэнтези: двадцать семь героев, два
							ряда поля боя, честный расчёт каждого хода и богатый арсенал артефактов.
						</p>
					</div>

					<nav className={classes.columns} aria-label="Навигация в подвале">
						{columns.map((column) => (
							<div key={column.title}>
								<h3 className={classes.columnTitle}>{column.title}</h3>
								<ul className={classes.list}>
									{column.links.map((link) => (
										<li key={`${link.to}-${'hash' in link ? link.hash : ''}`}>
											<Link
												to={link.to}
												hash={'hash' in link ? link.hash : undefined}
												className={classes.link}
											>
												{link.label}
											</Link>
										</li>
									))}
								</ul>
							</div>
						))}
					</nav>
				</div>

				<div className={classes.bottomBar}>
					<p className={classes.credits}>
						Веб-издание —{' '}
						<a href={AUTHOR_GITHUB_URL} target="_blank" rel="noreferrer">
							{AUTHOR_NAME}
						</a>
						{' · '}Оригинальная вселенная и механика —{' '}
						<a href={ORIGINAL_AUTHOR_URL} target="_blank" rel="noreferrer">
							{ORIGINAL_AUTHOR_NAME}
						</a>{' '}
						(
						<a href={ORIGINAL_BOT_URL} target="_blank" rel="noreferrer">
							arenamsterbot
						</a>
						)
					</p>
					<span className={classes.edition}>Бесплатно в браузере · Без скачивания</span>
				</div>
			</div>
		</footer>
	);
};
