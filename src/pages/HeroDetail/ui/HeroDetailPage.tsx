import { Group, Loader, Stack, Text } from '@mantine/core';
import { Link, useLoaderData, useNavigate, useParams } from '@tanstack/react-router';
import { useUnit } from 'effector-react';
import { ArrowLeft, Swords } from 'lucide-react';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import {
	type CSSProperties,
	type MouseEvent,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from 'react';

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
import { Reveal } from '@/shared/ui/Reveal';

import { HeroAbilitiesSection } from './HeroAbilitiesSection';
import classes from './HeroDetailPage.module.css';
import { HeroResistsSection } from './HeroResistsSection';
import { HeroSummonsSection } from './HeroSummonsSection';

const EASE_SANCTUM: [number, number, number, number] = [0.16, 1, 0.3, 1];

const COPY_LIST_VARIANTS = {
	hidden: { opacity: 0 },
	visible: {
		opacity: 1,
		transition: {
			staggerChildren: 0.045,
			delayChildren: 0.03,
		},
	},
	exit: {
		opacity: 0,
		x: 10,
		transition: { duration: 0.16, ease: EASE_SANCTUM },
	},
};

const COPY_ITEM_VARIANTS = {
	hidden: { opacity: 0, y: 12 },
	visible: {
		opacity: 1,
		y: 0,
		transition: { duration: 0.36, ease: EASE_SANCTUM },
	},
};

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
	const [levelTouched, setLevelTouched] = useState(false);
	const reduced = useReducedMotion();

	const rawX = useMotionValue(0);
	const rawY = useMotionValue(0);
	const rawTiltX = useMotionValue(0);
	const rawTiltY = useMotionValue(0);
	const rawRingX = useMotionValue(0);
	const rawRingY = useMotionValue(0);
	const rawShadowX = useMotionValue(0);
	const rawShadowY = useMotionValue(0);

	const springCfg = { stiffness: 190, damping: 22, mass: 0.45 };
	const deepSpringCfg = { stiffness: 130, damping: 22, mass: 0.55 };

	const artX = useSpring(rawX, springCfg);
	const artY = useSpring(rawY, springCfg);
	const tiltX = useSpring(rawTiltX, springCfg);
	const tiltY = useSpring(rawTiltY, springCfg);
	const ringX = useSpring(rawRingX, deepSpringCfg);
	const ringY = useSpring(rawRingY, deepSpringCfg);
	const shadowX = useSpring(rawShadowX, deepSpringCfg);
	const shadowY = useSpring(rawShadowY, deepSpringCfg);
	const sheenRef = useRef<HTMLDivElement | null>(null);

	const handleStageMove = useCallback(
		(event: MouseEvent<HTMLDivElement>) => {
			if (reduced) {
				return;
			}
			const rect = event.currentTarget.getBoundingClientRect();
			const px = (event.clientX - rect.left) / Math.max(rect.width, 1);
			const py = (event.clientY - rect.top) / Math.max(rect.height, 1);
			const nx = px - 0.5;
			const ny = py - 0.5;

			// 3D-наклон портрета (до ±11° по Y и ±9° по X)
			rawTiltY.set(nx * 22);
			rawTiltX.set(-ny * 18);
			// Небольшой сдвиг портрета и противофазное отслоение астролябии и тени
			rawX.set(nx * 12);
			rawY.set(ny * 9);
			rawRingX.set(-nx * 18);
			rawRingY.set(-ny * 13);
			rawShadowX.set(-nx * 22);
			rawShadowY.set(-ny * 16);

			if (sheenRef.current) {
				sheenRef.current.style.setProperty('--sheen-x', `${Math.round(px * 100)}%`);
				sheenRef.current.style.setProperty('--sheen-y', `${Math.round(py * 100)}%`);
			}
		},
		[reduced, rawX, rawY, rawTiltX, rawTiltY, rawRingX, rawRingY, rawShadowX, rawShadowY],
	);

	const handleStageLeave = useCallback(() => {
		rawX.set(0);
		rawY.set(0);
		rawTiltX.set(0);
		rawTiltY.set(0);
		rawRingX.set(0);
		rawRingY.set(0);
		rawShadowX.set(0);
		rawShadowY.set(0);
		if (sheenRef.current) {
			sheenRef.current.style.setProperty('--sheen-x', '50%');
			sheenRef.current.style.setProperty('--sheen-y', '40%');
		}
	}, [rawX, rawY, rawTiltX, rawTiltY, rawRingX, rawRingY, rawShadowX, rawShadowY]);

	const handleLevelChange = useCallback((next: number) => {
		setLevel(next);
		setLevelTouched(true);
	}, []);

	useEffect(() => {
		heroesPageMounted();
	}, []);

	useEffect(() => {
		heroPageOpened(code);
		setLevel(1);
		setLevelTouched(false);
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
	const heroArtUrl = hero ? getHeroCharacterUrl(hero.code) : '';
	const sheenMaskStyle = useMemo<CSSProperties | undefined>(() => {
		if (!heroArtUrl) {
			return undefined;
		}
		const maskUrl = `url("${heroArtUrl}")`;
		return {
			WebkitMaskImage: maskUrl,
			maskImage: maskUrl,
		};
	}, [heroArtUrl]);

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
							draggable={false}
							className={classes.sanctumBg}
						/>
						<div className={classes.sanctumVignette} aria-hidden="true" />

						<div className={classes.stageGrid}>
							<AnimatePresence mode="wait">
								<motion.div
									key={hero.code}
									className={classes.copy}
									variants={reduced ? undefined : COPY_LIST_VARIANTS}
									initial={reduced ? false : 'hidden'}
									animate="visible"
									exit={reduced ? undefined : 'exit'}
								>
									<motion.div
										className={classes.badgeRow}
										variants={reduced ? undefined : COPY_ITEM_VARIANTS}
									>
										<span className={classes.role}>{statusLabel}</span>
										<span className={classes.slotBadge}>
											{stats.size > 1 ? 'Занимает II клетки в ряду' : 'Занимает I клетку в ряду'}
										</span>
									</motion.div>

									<motion.h1
										className={classes.name}
										variants={reduced ? undefined : COPY_ITEM_VARIANTS}
									>
										{hero.displayName}
									</motion.h1>

									<motion.div variants={reduced ? undefined : COPY_ITEM_VARIANTS}>
										<HeroRoleTags tags={hero.tags ?? []} />
									</motion.div>

									{hero.description ? (
										<motion.p
											className={classes.lore}
											variants={reduced ? undefined : COPY_ITEM_VARIANTS}
										>
											{hero.description}
										</motion.p>
									) : null}
									{hero.roleSummary ? (
										<motion.p
											className={classes.roleLead}
											variants={reduced ? undefined : COPY_ITEM_VARIANTS}
										>
											{hero.roleSummary}
										</motion.p>
									) : null}

									{startPerks.length > 0 ? (
										<motion.div
											className={classes.perksRow}
											variants={reduced ? undefined : COPY_ITEM_VARIANTS}
										>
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
										</motion.div>
									) : null}

									<motion.div
										className={classes.levelPanel}
										variants={reduced ? undefined : COPY_ITEM_VARIANTS}
									>
										<LevelSlider
											className={classes.levelField}
											label="Уровень героя в бою (1–30)"
											min={1}
											max={30}
											value={level}
											onChange={handleLevelChange}
										/>
									</motion.div>

									<motion.div
										className={classes.stats}
										variants={reduced ? undefined : COPY_ITEM_VARIANTS}
									>
										{highlightStats.map((stat) => {
											const val =
												stat.key === 'damage'
													? displayAttack(stats.damage, stats.power)
													: stats[stat.key];
											return (
												<div key={stat.key} className="sylvenarr-stat-cell">
													<span className="sylvenarr-stat-cell__label">{stat.label}</span>
													<div className="sylvenarr-stat-cell__value">
														<span
															key={levelTouched ? `${stat.key}-${val}` : stat.key}
															className={levelTouched ? classes.statValuePop : undefined}
														>
															{val}
														</span>
													</div>
												</div>
											);
										})}
									</motion.div>

									{hero.isPlayable ? (
										<motion.div
											className={classes.ctaRow}
											variants={reduced ? undefined : COPY_ITEM_VARIANTS}
										>
											<OrnateLink
												to="/lobby"
												variant="crimson"
												leftSection={<Swords size={16} aria-hidden="true" />}
											>
												Взять героя в бой
											</OrnateLink>
										</motion.div>
									) : null}
								</motion.div>
							</AnimatePresence>

							{/* biome-ignore lint/a11y/noStaticElementInteractions: декоративный параллакс наведения на сцену героя */}
							<div
								className={classes.figureStage}
								onMouseMove={handleStageMove}
								onMouseLeave={handleStageLeave}
							>
								<motion.div
									key={`ring-${hero.code}`}
									className={classes.astrolabeAnchor}
									aria-hidden="true"
									style={reduced ? undefined : { x: ringX, y: ringY }}
									initial={reduced ? false : { scale: 0.82, rotate: -24, opacity: 0 }}
									animate={{ scale: 1, rotate: 0, opacity: 1 }}
									transition={{ duration: 0.72, ease: EASE_SANCTUM }}
								>
									<div className={classes.astrolabeAura} />
									<div className={classes.astrolabeRing} />
								</motion.div>

								<AnimatePresence mode="wait">
									<motion.div
										key={hero.code}
										className={classes.characterFlipWrap}
										initial={reduced ? false : { opacity: 0, rotateY: -68, scale: 0.9 }}
										animate={{ opacity: 1, rotateY: 0, scale: 1 }}
										exit={reduced ? undefined : { opacity: 0, rotateY: 68, scale: 0.92 }}
										transition={{ duration: 0.44, ease: EASE_SANCTUM }}
									>
										<motion.div
											className={classes.characterTiltCard}
											style={
												reduced
													? undefined
													: {
															x: artX,
															y: artY,
															rotateX: tiltX,
															rotateY: tiltY,
														}
											}
										>
											<motion.div
												className={classes.characterDepthShadow}
												aria-hidden="true"
												style={reduced ? undefined : { x: shadowX, y: shadowY }}
											/>
											<div className={classes.characterArtFrame}>
												<img
													src={heroArtUrl}
													alt={hero.displayName}
													className={classes.characterArt}
													draggable={false}
													style={{ viewTransitionName: `hero-art-${hero.code}` }}
												/>
												<div
													ref={sheenRef}
													className={classes.characterSheen}
													aria-hidden="true"
													style={sheenMaskStyle}
												/>
											</div>
										</motion.div>
									</motion.div>
								</AnimatePresence>

								<motion.div
									key={`metrics-${hero.code}`}
									className={classes.pedestalMetrics}
									initial={reduced ? false : { opacity: 0, y: 12 }}
									animate={{ opacity: 1, y: 0 }}
									transition={{ duration: 0.42, delay: 0.14, ease: EASE_SANCTUM }}
								>
									{(
										[
											['maxMana', 'Запас маны', stats.maxMana],
											['accuracy', 'Точность', stats.accuracy],
											['luck', 'Удача', stats.luck],
											['morale', 'Боевой дух', stats.morale],
										] as const
									).map(([metricKey, metricLabel, metricVal]) => (
										<div key={metricKey} className={classes.pedestalMetric}>
											<span>{metricLabel}</span>
											<strong>
												<span
													key={levelTouched ? `${metricKey}-${metricVal}` : metricKey}
													className={levelTouched ? classes.statValuePop : undefined}
												>
													{metricVal}
												</span>
											</strong>
										</div>
									))}
								</motion.div>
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
						<Reveal y={22} amount={0.08}>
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
						</Reveal>

						<Stack gap="lg">
							<Reveal y={22} delay={0.08} amount={0.08}>
								<FiligreePlaque contentClassName={classes.tomeBody}>
									<div className={classes.matrixHead}>
										<h2 className={classes.matrixTitle}>Все характеристики героя</h2>
										<span
											key={levelTouched ? `lvl-${level}` : 'lvl'}
											className={`${classes.matrixLevelTag}${levelTouched ? ` ${classes.statValuePop}` : ''}`}
										>
											{level}-й уровень
										</span>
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
										).map(([key, label]) => {
											const displayVal =
												key === 'size' ? (stats.size > 1 ? 'II' : 'I') : stats[key];
											return (
												<div key={key} className="sylvenarr-stat-cell">
													<div className="sylvenarr-stat-cell__label">{label}</div>
													<div className="sylvenarr-stat-cell__value">
														<span
															key={levelTouched ? `${key}-${displayVal}` : key}
															className={levelTouched ? classes.statValuePop : undefined}
														>
															{displayVal}
														</span>
													</div>
												</div>
											);
										})}
									</div>
								</FiligreePlaque>
							</Reveal>

							<Reveal y={20} delay={0.14} amount={0.08}>
								<HeroResistsSection code={hero.code} />
							</Reveal>
							<Reveal y={20} delay={0.18} amount={0.08}>
								<HeroSummonsSection summonerCode={hero.code} />
							</Reveal>
						</Stack>
					</div>
				</>
			) : null}
		</PageFrame>
	);
};
