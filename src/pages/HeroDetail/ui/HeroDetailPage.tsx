import { Group, Loader, Stack, Text } from '@mantine/core';
import { Link, useLoaderData, useNavigate, useParams } from '@tanstack/react-router';
import { useUnit } from 'effector-react';
import { ArrowLeft, Swords } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';

import {
	$hero,
	$heroError,
	$heroes,
	$heroPending,
	displayAttack,
	getHeroCharacterUrl,
	getHeroPortraitUrl,
	HeroRoleTags,
	heroesPageMounted,
	heroPageOpened,
	heroStatsAtLevel,
	isTransformForm,
} from '@/entities/hero';
import { classStartingPerks, perkName } from '@/entities/item';
import { getSceneUrl } from '@/shared/lib/staticUrl';
import { CodexSubnav } from '@/shared/ui/CodexSubnav';
import { FiligreeDivider, FiligreePlaque } from '@/shared/ui/Filigree';
import { LevelSlider } from '@/shared/ui/LevelSlider';
import { OrnateLink } from '@/shared/ui/OrnateButton';
import { PageFrame } from '@/shared/ui/PageFrame';
import { PerkGlyph } from '@/shared/ui/PerkGlyph';
import { PortraitRail } from '@/shared/ui/PortraitRail';

import { HeroAbilitiesSection } from './HeroAbilitiesSection';
import classes from './HeroDetailPage.module.css';
import { HeroResistsSection } from './HeroResistsSection';
import { HeroSummonsSection } from './HeroSummonsSection';

const highlightStats: ReadonlyArray<{
	key: 'health' | 'damage' | 'initiative' | 'armor';
	label: string;
}> = [
	{ key: 'health', label: 'Здоровье' },
	{ key: 'damage', label: 'Сила удара' },
	{ key: 'initiative', label: 'Скорость хода' },
	{ key: 'armor', label: 'Броня' },
];

export const HeroDetailPage = () => {
	const { code } = useParams({ from: '/heroes/$code' });
	const loaderHero = useLoaderData({ from: '/heroes/$code' });
	const navigate = useNavigate();
	const {
		hero: storeHero,
		error,
		isPending,
		heroes,
	} = useUnit({
		hero: $hero,
		error: $heroError,
		isPending: $heroPending,
		heroes: $heroes,
	});
	const hero =
		storeHero?.code === code ? storeHero : loaderHero?.code === code ? loaderHero : storeHero;
	const [level, setLevel] = useState(1);
	const reduced = useReducedMotion();

	useEffect(() => {
		heroesPageMounted();
	}, []);

	useEffect(() => {
		heroPageOpened(code);
		setLevel(1);
	}, [code]);

	const railItems = useMemo(() => {
		const showSummonsRail = hero ? !hero.isPlayable : false;
		return heroes
			.filter((item) => (showSummonsRail ? !item.isPlayable : item.isPlayable))
			.map((item) => ({
				id: item.code,
				label: item.displayName,
				src: getHeroPortraitUrl(item.code),
			}));
	}, [heroes, hero]);

	const stats = useMemo(() => (hero ? heroStatsAtLevel(hero, level) : null), [hero, level]);

	const statusLabel = hero
		? hero.isPlayable
			? 'Основной герой отряда'
			: isTransformForm(hero.code)
				? 'Боевой облик'
				: 'Призываемое существо'
		: '';

	const startPerks = hero?.isPlayable ? classStartingPerks(hero.code) : [];

	return (
		<PageFrame width="wide">
			<div className={classes.topBar}>
				<Link to="/heroes" className={classes.backLink}>
					<ArrowLeft size={15} aria-hidden="true" />
					<span>Ко всем героям</span>
				</Link>
				<CodexSubnav />
			</div>

			{isPending && !hero ? (
				<Group gap="sm" py="xl">
					<Loader color="brand" size="sm" />
					<Text size="sm" c="var(--app-text-muted)">
						Открываем страницу героя…
					</Text>
				</Group>
			) : null}

			{error && !hero ? (
				<Text c="red" role="alert">
					{error}. Вернитесь в книгу героев и выберите другого персонажа.
				</Text>
			) : null}

			{hero && stats ? (
				<>
					<section className={classes.sanctumStage} aria-label={hero.displayName}>
						<img
							src={getSceneUrl('larian-sanctum.webp')}
							alt=""
							aria-hidden="true"
							className={classes.sanctumBg}
						/>
						<div className={classes.sanctumVignette} aria-hidden="true" />

						<div className={classes.stageGrid}>
							<div className={classes.copy}>
								<div className={classes.badgeRow}>
									<span className={classes.role}>{statusLabel}</span>
									<span className={classes.slotBadge}>
										{stats.size > 1 ? 'Занимает II клетки в ряду' : 'Занимает I клетку в ряду'}
									</span>
								</div>

								<h1 className={classes.name}>{hero.displayName}</h1>
								<HeroRoleTags tags={hero.tags ?? []} />

								{hero.description ? <p className={classes.lore}>{hero.description}</p> : null}
								{hero.roleSummary ? <p className={classes.roleLead}>{hero.roleSummary}</p> : null}

								{startPerks.length > 0 ? (
									<div className={classes.perksRow}>
										<span className={classes.perksLabel}>
											Особые навыки с первого раунда (в боях с лавкой):
										</span>
										<div className={classes.perksChips}>
											{startPerks.map((perkId) => (
												<span key={perkId} className={classes.perkChip}>
													<PerkGlyph perkId={perkId} size={18} title={perkName(perkId)} />
													<span>{perkName(perkId)}</span>
												</span>
											))}
										</div>
									</div>
								) : null}

								<div className={classes.levelPanel}>
									<LevelSlider
										className={classes.levelField}
										label="Уровень героя в бою (1–30)"
										min={1}
										max={30}
										value={level}
										onChange={setLevel}
									/>
								</div>

								<div className={classes.stats}>
									{highlightStats.map((stat) => (
										<div key={stat.key} className="sylvenarr-stat-cell">
											<span className="sylvenarr-stat-cell__label">{stat.label}</span>
											<div className="sylvenarr-stat-cell__value">
												{stat.key === 'damage'
													? displayAttack(stats.damage, stats.power)
													: stats[stat.key]}
											</div>
										</div>
									))}
								</div>

								{hero.isPlayable ? (
									<div className={classes.ctaRow}>
										<OrnateLink
											to="/lobby"
											variant="crimson"
											leftSection={<Swords size={16} aria-hidden="true" />}
										>
											Взять героя в бой
										</OrnateLink>
									</div>
								) : null}
							</div>

							<div className={classes.figureStage}>
								<motion.div
									key={`ring-${hero.code}`}
									className={classes.astrolabeRing}
									aria-hidden="true"
									initial={reduced ? false : { scale: 0.82, rotate: -28, opacity: 0 }}
									animate={{ scale: 1, rotate: 0, opacity: 1 }}
									transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
								/>
								<AnimatePresence mode="wait">
									<motion.img
										key={hero.code}
										src={getHeroCharacterUrl(hero.code)}
										alt={hero.displayName}
										className={classes.characterArt}
										draggable={false}
										style={{ viewTransitionName: `hero-art-${hero.code}` }}
										initial={reduced ? false : { opacity: 0, scale: 0.94, y: 14 }}
										animate={{ opacity: 1, scale: 1, y: 0 }}
										exit={reduced ? undefined : { opacity: 0, scale: 0.97, y: -10 }}
										transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
									/>
								</AnimatePresence>
								<div className={classes.pedestalMetrics}>
									<div className={classes.pedestalMetric}>
										<span>Запас маны</span>
										<strong>{stats.maxMana}</strong>
									</div>
									<div className={classes.pedestalMetric}>
										<span>Точность</span>
										<strong>{stats.accuracy}</strong>
									</div>
									<div className={classes.pedestalMetric}>
										<span>Удача</span>
										<strong>{stats.luck}</strong>
									</div>
									<div className={classes.pedestalMetric}>
										<span>Боевой дух</span>
										<strong>{stats.morale}</strong>
									</div>
								</div>
							</div>

							{railItems.length > 0 ? (
								<PortraitRail
									items={railItems}
									selectedId={hero.isPlayable ? hero.code : (railItems[0]?.id ?? hero.code)}
									onSelect={(nextCode) => {
										void navigate({ to: '/heroes/$code', params: { code: nextCode } });
									}}
									label="Основные герои"
								/>
							) : null}
						</div>
					</section>

					<FiligreeDivider />

					<div className={classes.grimoireGrid}>
						<FiligreePlaque className={classes.tomePlaque} contentClassName={classes.tomeBody}>
							<HeroAbilitiesSection
								code={hero.code}
								isPlayable={hero.isPlayable}
								hero={{
									damage: stats.damage,
									power: stats.power,
									health: stats.health,
									luck: stats.luck,
									gold: stats.gold,
									lvl: level,
								}}
							/>
						</FiligreePlaque>

						<Stack gap="lg">
							<FiligreePlaque contentClassName={classes.tomeBody}>
								<div className={classes.matrixHead}>
									<h2 className={classes.matrixTitle}>Все характеристики героя</h2>
									<span className={classes.matrixLevelTag}>{level}-й уровень</span>
								</div>
								<div className={classes.fullStatsGrid}>
									{(
										[
											['size', 'Клетки в ряду'],
											['health', 'Здоровье'],
											['damage', 'Физический урон'],
											['power', 'Сила чар'],
											['armor', 'Броня'],
											['initiative', 'Скорость хода'],
											['accuracy', 'Точность'],
											['dodge', 'Уклонение'],
											['luck', 'Удача'],
											['morale', 'Боевой дух'],
											['mana', 'Мана в начале'],
											['maxMana', 'Предел маны'],
											['gold', 'Стартовое золото'],
										] as const
									).map(([key, label]) => (
										<div key={key} className="sylvenarr-stat-cell">
											<div className="sylvenarr-stat-cell__label">{label}</div>
											<div className="sylvenarr-stat-cell__value">
												{key === 'size' ? (stats.size > 1 ? 'II' : 'I') : stats[key]}
											</div>
										</div>
									))}
								</div>
							</FiligreePlaque>

							<HeroResistsSection code={hero.code} />
							<HeroSummonsSection summonerCode={hero.code} />
						</Stack>
					</div>
				</>
			) : null}
		</PageFrame>
	);
};
