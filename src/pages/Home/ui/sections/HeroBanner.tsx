import { Link } from '@tanstack/react-router';
import { useUnit } from 'effector-react';
import { ArrowUpRight, ChevronDown, Swords } from 'lucide-react';
import {
	AnimatePresence,
	motion,
	useMotionValue,
	useScroll,
	useSpring,
	useTransform,
} from 'motion/react';
import { type PointerEvent, useRef, useState } from 'react';

import {
	displayAttack,
	getHeroCharacterUrl,
	getHeroPortraitUrl,
	type HeroClass,
} from '@/entities/hero';
import { $player, $sessionChecked } from '@/entities/player';
import { getSceneUrl } from '@/shared/lib/staticUrl';
import { OrnateLink } from '@/shared/ui/OrnateButton';
import { smoothScrollToElement } from '@/shared/ui/SmoothScroll';

import { HERO_CAMPAIGN_BRIEFS } from '../../model/featuredHeroes';
import styles from './HeroBanner.module.css';

type StageHeroSlot = {
	readonly code: 'Titan' | 'Archlich' | 'Antipaladin';
	readonly defaultName: string;
	readonly title: string;
	readonly fallbackHp: number;
	readonly fallbackAtk: string;
};

const STAGE_HEROES: readonly StageHeroSlot[] = [
	{
		code: 'Titan',
		defaultName: 'Титан',
		title: 'Имперский гигант',
		fallbackHp: 310,
		fallbackAtk: '36',
	},
	{
		code: 'Archlich',
		defaultName: 'Архилич',
		title: 'Повелитель нежити',
		fallbackHp: 215,
		fallbackAtk: '32',
	},
	{
		code: 'Antipaladin',
		defaultName: 'Антипаладин',
		title: 'Неубиваемый воин',
		fallbackHp: 195,
		fallbackAtk: '24',
	},
];

type HeroBannerProps = {
	heroes?: readonly HeroClass[];
	heroCount?: number | null;
};

export const HeroBanner = ({ heroes = [], heroCount = null }: HeroBannerProps) => {
	const player = useUnit($player);
	const sessionChecked = useUnit($sessionChecked);
	const [activeCode, setActiveCode] = useState<StageHeroSlot['code']>('Archlich');
	const sectionRef = useRef<HTMLElement | null>(null);

	const { scrollYProgress } = useScroll({
		target: sectionRef,
		offset: ['start start', 'end start'],
	});
	const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '16%']);
	const bgScale = useTransform(scrollYProgress, [0, 1], [1.04, 1.12]);
	const figuresY = useTransform(scrollYProgress, [0, 1], ['0%', '6%']);

	const mouseX = useMotionValue(0);
	const mouseY = useMotionValue(0);
	const springX = useSpring(mouseX, { stiffness: 90, damping: 24 });
	const springY = useSpring(mouseY, { stiffness: 90, damping: 24 });
	const stageParallaxX = useTransform(springX, (v) => v * -0.45);

	const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
		const rect = event.currentTarget.getBoundingClientRect();
		const nx = (event.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
		const ny = (event.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
		mouseX.set(nx * -16);
		mouseY.set(ny * -10);
	};

	const scrollToLaws = () => {
		smoothScrollToElement('duel-laws', 80);
	};

	const activeIndex = Math.max(
		0,
		STAGE_HEROES.findIndex((slot) => slot.code === activeCode),
	);
	const activeSlot = STAGE_HEROES[activeIndex] ?? STAGE_HEROES[1];
	const liveHero = heroes.find((hero) => hero.code === activeSlot.code);
	const brief = HERO_CAMPAIGN_BRIEFS[activeSlot.code];

	const unitName = liveHero?.displayName ?? activeSlot.defaultName;
	const unitHp = liveHero?.health ?? activeSlot.fallbackHp;
	const unitAtk = liveHero
		? displayAttack(liveHero.damage, liveHero.power)
		: activeSlot.fallbackAtk;
	const totalClasses = heroCount && heroCount > 0 ? heroCount : 27;

	const getSlotPositionClass = (index: number): string => {
		if (index === activeIndex) {
			return styles.posCenter;
		}
		if (index === (activeIndex + 2) % STAGE_HEROES.length) {
			return styles.posLeft;
		}
		return styles.posRight;
	};

	return (
		<section
			ref={sectionRef}
			className={styles.prologue}
			aria-label="Sylvenarr: Origins"
			onPointerMove={handlePointerMove}
		>
			<div className={styles.backdrop} aria-hidden>
				<motion.div className={styles.bgCanvas} style={{ y: bgY, scale: bgScale, x: springX }}>
					<img
						src={getSceneUrl('larian-colosseum.webp')}
						alt=""
						draggable={false}
						fetchPriority="high"
					/>
				</motion.div>
				<div className={styles.hearthGlow} />
				<div className={styles.vignette} />
			</div>

			<div className={styles.stage}>
				<motion.div
					className={styles.copyCol}
					initial={{ opacity: 0, y: 22 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.78, ease: [0.16, 1, 0.3, 1] }}
				>
					<div className={styles.eyebrowRow}>
						<span className={styles.eyebrowDiamond} aria-hidden />
						<span className={styles.eyebrowText}>Пошаговая тактическая игра в браузере</span>
						<span className={styles.eyebrowLine} aria-hidden />
					</div>

					<h1 className={styles.headline}>
						Собери отряд.
						<br />
						Прочитай врага.
						<br />
						Владей ареной.
					</h1>

					<p className={styles.lead}>
						Живые дуэли один на один в мире тёмного фэнтези: двадцать семь самобытных героев,
						построение в два ряда и честная битва умов, где исход решает только ваш расчёт.
					</p>

					<div className={styles.actions}>
						{!sessionChecked ? (
							<OrnateLink to="/heroes" variant="crimson" size="lg">
								Смотреть всех героев
							</OrnateLink>
						) : player ? (
							<>
								<OrnateLink to="/lobby" variant="crimson" size="lg">
									<Swords size={18} aria-hidden />
									<span>Перейти в зал боёв</span>
								</OrnateLink>
								<OrnateLink to="/heroes" variant="outline" size="lg">
									Все герои
								</OrnateLink>
							</>
						) : (
							<>
								<OrnateLink to="/sign-in" variant="crimson" size="lg">
									<Swords size={18} aria-hidden />
									<span>Начать игру бесплатно</span>
								</OrnateLink>
								<OrnateLink to="/heroes" variant="outline" size="lg">
									Смотреть героев
								</OrnateLink>
							</>
						)}
					</div>

					{sessionChecked && player ? (
						<p className={styles.playerWhisper}>
							Вы вошли как <strong>{player.displayName}</strong> ·{' '}
							<Link to="/profile/dossier" className="sylvenarr-inline-link">
								открыть профиль
							</Link>
						</p>
					) : (
						<div className={styles.factsBar}>
							<span>
								<strong>{totalClasses}</strong> героев и существ
							</span>
							<i aria-hidden />
							<span>
								<strong>115</strong> артефактов в лавке
							</span>
							<i aria-hidden />
							<span>Без скачивания и платных усилителей</span>
						</div>
					)}
				</motion.div>

				<motion.aside
					className={styles.triptychCol}
					aria-label="Избранные герои арены"
					style={{ y: figuresY }}
					initial={{ opacity: 0, scale: 0.96 }}
					animate={{ opacity: 1, scale: 1 }}
					transition={{ duration: 0.9, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
				>
					<div
						className={styles.stageAura}
						style={{
							['--hero-aura' as string]: brief?.auraColor ?? 'rgba(200, 155, 75, 0.24)',
						}}
						aria-hidden
					/>

					<motion.div className={styles.figuresStage} style={{ x: stageParallaxX, y: springY }}>
						{STAGE_HEROES.map((slot, index) => {
							const isSelected = slot.code === activeCode;
							return (
								<button
									key={slot.code}
									type="button"
									onClick={() => setActiveCode(slot.code)}
									aria-pressed={isSelected}
									aria-label={`Выбрать героя: ${slot.defaultName}`}
									className={[styles.figureBtn, getSlotPositionClass(index)].join(' ')}
								>
									<img
										src={getHeroCharacterUrl(slot.code)}
										alt={slot.defaultName}
										draggable={false}
										className={styles.figureImg}
									/>
								</button>
							);
						})}
					</motion.div>

					<div className={styles.whisperPlaque}>
						<div
							className={styles.medallionRow}
							role="tablist"
							aria-label="Переключение героя на сцене"
						>
							{STAGE_HEROES.map((slot) => {
								const selected = slot.code === activeCode;
								return (
									<button
										key={slot.code}
										type="button"
										role="tab"
										aria-selected={selected}
										onClick={() => setActiveCode(slot.code)}
										className={[styles.medallion, selected ? styles.medallionActive : null]
											.filter(Boolean)
											.join(' ')}
									>
										<img src={getHeroPortraitUrl(slot.code)} alt="" draggable={false} />
										<span>{slot.defaultName}</span>
									</button>
								);
							})}
						</div>

						<AnimatePresence mode="wait">
							<motion.div
								key={activeSlot.code}
								className={styles.whisperBody}
								initial={{ opacity: 0, y: 6 }}
								animate={{ opacity: 1, y: 0 }}
								exit={{ opacity: 0, y: -6 }}
								transition={{ duration: 0.22 }}
							>
								<div className={styles.whisperHead}>
									<div>
										<span className={styles.whisperRole}>
											{brief?.callsign ?? activeSlot.title}
										</span>
										<h2 className={styles.whisperName}>{unitName}</h2>
									</div>
									<div className={styles.whisperStats}>
										<span>
											Здоровье <strong>{unitHp}</strong>
										</span>
										<span>
											Удар <strong>{unitAtk}</strong>
										</span>
									</div>
								</div>
								<p className={styles.whisperText}>{brief?.thesis}</p>
								<Link
									to="/heroes/$code"
									params={{ code: activeSlot.code }}
									className={styles.whisperLink}
								>
									<span>Подробнее о способностях героя</span>
									<ArrowUpRight size={15} aria-hidden />
								</Link>
							</motion.div>
						</AnimatePresence>
					</div>
				</motion.aside>
			</div>

			<div className={styles.scrollCueRow}>
				<button type="button" onClick={scrollToLaws} className={styles.scrollCue}>
					<span className={styles.scrollCueWing} aria-hidden />
					<span className={styles.scrollCueLabel}>
						<span>Как устроен поединок</span>
						<ChevronDown size={15} aria-hidden />
					</span>
					<span className={styles.scrollCueWing} aria-hidden />
				</button>
			</div>
		</section>
	);
};
