import { ArrowUpRight } from 'lucide-react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react';
import { useMemo, useRef, useState } from 'react';

import {
	displayAttack,
	getHeroCharacterUrl,
	getHeroPortraitUrl,
	type HeroClass,
	HeroRoleTags,
	heroStatsAtLevel,
} from '@/entities/hero';
import { getSceneUrl } from '@/shared/lib/staticUrl';
import { FiligreeDivider } from '@/shared/ui/Filigree';
import { LevelSlider } from '@/shared/ui/LevelSlider';
import { OrnateLink } from '@/shared/ui/OrnateButton';
import { Reveal, StaggerGroup, StaggerItem } from '@/shared/ui/Reveal';

import { FEATURED_HERO_CODES, HERO_CAMPAIGN_BRIEFS } from '../../model/featuredHeroes';
import styles from './HeroesShowcase.module.css';

type HeroesShowcaseProps = {
	heroes?: readonly HeroClass[];
	heroCount?: number | null;
};

const EASE_SANCTUM: [number, number, number, number] = [0.16, 1, 0.3, 1];

const humanizeRoleTag = (label: string): string =>
	label
		.replace(/^ДД-маг$/i, 'Боевой маг')
		.replace(/^ДД$/i, 'Высокий урон')
		.replace(/^АоЕ$/i, 'Удар по площади');
const clampPct = (val: number, max: number): number =>
	Math.max(10, Math.min(100, Math.round((val / Math.max(max, 1)) * 100)));

export const HeroesShowcase = ({ heroes = [], heroCount = null }: HeroesShowcaseProps) => {
	const [selected, setSelected] = useState<string>(FEATURED_HERO_CODES[0]);
	const [level, setLevel] = useState<number>(1);
	const sectionRef = useRef<HTMLElement | null>(null);
	const reduced = useReducedMotion();
	const inView = useInView(sectionRef, { once: true, amount: 0.16 });

	const featured = useMemo(
		() =>
			FEATURED_HERO_CODES.map((code) => heroes.find((hero) => hero.code === code)).filter(
				(hero): hero is HeroClass => Boolean(hero),
			),
		[heroes],
	);

	const currentIndex = useMemo(() => {
		const idx = featured.findIndex((hero) => hero.code === selected);
		return idx >= 0 ? idx : 0;
	}, [featured, selected]);

	const current = featured[currentIndex] ?? null;

	const scaled = useMemo(
		() => (current ? heroStatsAtLevel(current, level) : null),
		[current, level],
	);

	if (!current || !scaled) {
		return null;
	}

	const brief = HERO_CAMPAIGN_BRIEFS[current.code];
	const totalCount = heroCount && heroCount > 0 ? heroCount : 27;

	const statBars = [
		{
			label: 'Здоровье',
			value: String(scaled.health),
			pct: clampPct(scaled.health, 950),
		},
		{
			label: 'Сила удара',
			value: displayAttack(scaled.damage, scaled.power),
			pct: clampPct(scaled.damage * Math.max(1, scaled.power > 1 ? 1.8 : 1), 320),
		},
		{
			label: 'Скорость хода',
			value: String(scaled.initiative),
			pct: clampPct(scaled.initiative, 90),
		},
		{
			label: 'Броня',
			value: String(scaled.armor),
			pct: Math.max(12, Math.min(100, scaled.armor + 18)),
		},
	] as const;

	return (
		<section
			ref={sectionRef}
			className={styles.sanctum}
			aria-labelledby="heroes-stage-heading"
			style={{
				['--stage-aura' as string]: brief?.auraColor ?? 'rgba(200, 155, 75, 0.24)',
			}}
		>
			<div className={styles.backdrop} aria-hidden>
				<img
					src={getSceneUrl('larian-sanctum.webp')}
					alt=""
					className={styles.backdropImg}
					loading="lazy"
					draggable={false}
				/>
				<div className={styles.auraGlow} />
				<div className={styles.vignette} />
			</div>

			<div className={styles.inner}>
				<FiligreeDivider />

				<Reveal className={styles.topRow} y={16}>
					<div>
						<span className="sylvenarr-eyebrow">Герои Сильвенарра</span>
						<h2 id="heroes-stage-heading" className={styles.sectionTitle}>
							Выберите тех, кто поведёт ваш строй
						</h2>
					</div>
					<OrnateLink to="/heroes" variant="outline" size="md">
						Все герои игры ({totalCount})
					</OrnateLink>
				</Reveal>

				<div className={styles.stageGrid}>
					<AnimatePresence mode="wait">
						<motion.div
							key={current.code}
							className={styles.storyCol}
							initial={reduced ? false : { opacity: 0, x: -16 }}
							animate={{ opacity: 1, x: 0 }}
							exit={reduced ? undefined : { opacity: 0, x: 12 }}
							transition={{ duration: 0.34, ease: EASE_SANCTUM }}
						>
							<div className={styles.metaLine}>
								<span className={styles.archetype}>{brief?.callsign ?? 'Герой арены'}</span>
								<span className={styles.dot} aria-hidden />
								<span className={styles.rowHint}>
									{brief?.row ?? (current.size > 1 ? 'Занимает 2 места в ряду' : '1 место в ряду')}
								</span>
							</div>

							<h3 className={styles.heroName}>{current.displayName}</h3>

							<HeroRoleTags
								tags={(current.tags ?? []).map((t) => ({ ...t, label: humanizeRoleTag(t.label) }))}
							/>

							<p className={styles.lore}>
								{brief?.thesis ||
									current.description ||
									current.roleSummary ||
									'Уникальный боец со своими сильными сторонами, защитой от стихий и особыми приёмами.'}
							</p>

							<div className={styles.levelDial}>
								<div className={styles.levelHead}>
									<span>Уровень героя в бою</span>
									<strong>{level} ур. из 30</strong>
								</div>
								<LevelSlider value={level} onChange={setLevel} label="" min={1} max={30} />
							</div>

							<div className={styles.barsGrid}>
								{statBars.map((stat, idx) => (
									<div key={stat.label} className={styles.statRow}>
										<div className={styles.statHeader}>
											<span>{stat.label}</span>
											<strong>{stat.value}</strong>
										</div>
										<div className={styles.barTrack} aria-hidden>
											<motion.div
												className={styles.barFill}
												style={{ transformOrigin: 'left center' }}
												initial={reduced ? false : { scaleX: 0 }}
												animate={{
													scaleX: reduced || inView ? stat.pct / 100 : 0,
												}}
												transition={{
													duration: 0.56,
													delay: idx * 0.055,
													ease: EASE_SANCTUM,
												}}
											/>
										</div>
									</div>
								))}
							</div>

							<div className={styles.ctaRow}>
								<OrnateLink
									to={`/heroes/${current.code}`}
									variant="crimson"
									size="md"
									withDiamonds={false}
								>
									<span>Способности и защита героя</span>
									<ArrowUpRight size={16} aria-hidden />
								</OrnateLink>
							</div>
						</motion.div>
					</AnimatePresence>

					<div className={styles.pedestalCol}>
						<motion.div
							className={styles.astrolabeHalo}
							aria-hidden
							initial={reduced ? false : { scale: 0.78, opacity: 0, rotate: -32 }}
							animate={
								reduced || inView
									? { scale: 1, opacity: 1, rotate: currentIndex * 24 }
									: { scale: 0.78, opacity: 0, rotate: -32 }
							}
							transition={{ duration: 0.85, ease: EASE_SANCTUM }}
						/>
						<AnimatePresence mode="wait">
							<motion.div
								key={current.code}
								className={styles.heroFigureWrap}
								initial={reduced ? false : { opacity: 0, scale: 0.94, y: 18 }}
								animate={{ opacity: 1, scale: 1, y: 0 }}
								exit={reduced ? undefined : { opacity: 0, scale: 0.96, y: -12 }}
								transition={{ duration: 0.38, ease: EASE_SANCTUM }}
							>
								<img
									src={getHeroCharacterUrl(current.code)}
									alt={current.displayName}
									className={styles.heroFigure}
									loading="lazy"
									decoding="async"
									draggable={false}
								/>
							</motion.div>
						</AnimatePresence>

						<div className={styles.secondaryRibbon}>
							<span>
								Мана <strong>{scaled.mana}</strong>
							</span>
							<i aria-hidden />
							<span>
								Точность <strong>{scaled.accuracy}%</strong>
							</span>
							<i aria-hidden />
							<span>
								Удача <strong>{scaled.luck}</strong>
							</span>
							<i aria-hidden />
							<span>
								Боевой дух <strong>{scaled.morale}</strong>
							</span>
						</div>
					</div>
				</div>

				<StaggerGroup stagger={0.045} amount={0.1}>
					<div className={styles.rosterArc} role="tablist" aria-label="Выбор героя на сцене">
						{featured.map((hero) => {
							const isSelected = hero.code === current.code;
							return (
								<StaggerItem key={hero.code} y={14}>
									<button
										type="button"
										role="tab"
										aria-selected={isSelected}
										onClick={() => setSelected(hero.code)}
										className={[
											styles.portraitMedal,
											isSelected ? styles.portraitMedalActive : null,
										]
											.filter(Boolean)
											.join(' ')}
									>
										{isSelected && !reduced ? (
											<motion.span
												layoutId="showcase-medal-ring"
												className={styles.portraitActiveHalo}
												transition={{ type: 'spring', stiffness: 380, damping: 30 }}
												aria-hidden
											/>
										) : null}
										<span className={styles.portraitFrame}>
											<img
												src={getHeroPortraitUrl(hero.code)}
												alt=""
												loading="lazy"
												decoding="async"
												draggable={false}
											/>
										</span>
										<span className={styles.portraitName}>{hero.displayName}</span>
									</button>
								</StaggerItem>
							);
						})}
					</div>
				</StaggerGroup>
			</div>
		</section>
	);
};
