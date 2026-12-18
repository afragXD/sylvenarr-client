import { motion, useInView, useReducedMotion } from 'motion/react';
import { useRef } from 'react';

import classes from './Filigree.module.css';

type FiligreeDividerProps = {
	compact?: boolean;
	className?: string;
};

const EASE_UNFOLD: [number, number, number, number] = [0.16, 1, 0.3, 1];

/**
 * Ювелирный разделитель глав в стиле Larian (Baldur's Gate 3):
 * при появлении во вьюпорте центральный ромб астролябии вспыхивает и разворачивается,
 * векторные грани прорисовываются из центра наружу, а двужильные золотые струны
 * раскрываются к краям с бегущим световым бликом.
 */
export const FiligreeDivider = ({ compact = false, className }: FiligreeDividerProps) => {
	const rootRef = useRef<HTMLDivElement | null>(null);
	const reduced = useReducedMotion();
	const inView = useInView(rootRef, { once: true, amount: 0.35, margin: '0px 0px -32px 0px' });
	const opened = Boolean(reduced || inView);

	return (
		<div
			ref={rootRef}
			data-opened={opened ? 'true' : 'false'}
			className={[classes.divider, compact ? classes.dividerCompact : null, className]
				.filter(Boolean)
				.join(' ')}
			aria-hidden
		>
			<span className={`${classes.wing} ${classes.wingLeft}`}>
				<span className={classes.wingSheenLeft} />
			</span>

			<svg viewBox="0 0 148 26" fill="none" className={classes.crestSvg} aria-hidden="true">
				{/* Левое плечо филиграни — рисуется строго от центрального ромба (x=65) наружу (x=4) */}
				<motion.path
					d="M65 13L56 6L46 13H4"
					stroke="#C89B4B"
					strokeWidth="1"
					strokeOpacity="0.78"
					initial={reduced ? false : { pathLength: 0, opacity: 0 }}
					animate={opened ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
					transition={{ duration: 0.62, delay: 0.14, ease: EASE_UNFOLD }}
				/>
				<motion.path
					d="M65 13L56 20L46 13"
					stroke="#C89B4B"
					strokeWidth="1"
					strokeOpacity="0.72"
					initial={reduced ? false : { pathLength: 0, opacity: 0 }}
					animate={opened ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
					transition={{ duration: 0.44, delay: 0.16, ease: EASE_UNFOLD }}
				/>

				{/* Правое плечо филиграни — рисуется симметрично от x=83 наружу к x=144 */}
				<motion.path
					d="M83 13L92 6L102 13H144"
					stroke="#C89B4B"
					strokeWidth="1"
					strokeOpacity="0.78"
					initial={reduced ? false : { pathLength: 0, opacity: 0 }}
					animate={opened ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
					transition={{ duration: 0.62, delay: 0.14, ease: EASE_UNFOLD }}
				/>
				<motion.path
					d="M83 13L92 20L102 13"
					stroke="#C89B4B"
					strokeWidth="1"
					strokeOpacity="0.72"
					initial={reduced ? false : { pathLength: 0, opacity: 0 }}
					animate={opened ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
					transition={{ duration: 0.44, delay: 0.16, ease: EASE_UNFOLD }}
				/>

				{/* Кольцо астролябии */}
				<motion.circle
					cx="74"
					cy="13"
					r="9.5"
					stroke="#C89B4B"
					strokeOpacity="0.54"
					strokeWidth="0.9"
					style={{ transformOrigin: '74px 13px' }}
					initial={reduced ? false : { pathLength: 0, rotate: -60, opacity: 0 }}
					animate={
						opened
							? { pathLength: 1, rotate: 0, opacity: 1 }
							: { pathLength: 0, rotate: -60, opacity: 0 }
					}
					transition={{ duration: 0.68, delay: 0.04, ease: EASE_UNFOLD }}
				/>

				{/* Центральный кристалл и внутреннее золотое ядро */}
				<motion.g
					style={{ transformOrigin: '74px 13px' }}
					initial={reduced ? false : { scale: 0.25, rotate: 45, opacity: 0 }}
					animate={
						opened ? { scale: 1, rotate: 0, opacity: 1 } : { scale: 0.25, rotate: 45, opacity: 0 }
					}
					transition={{ duration: 0.56, ease: EASE_UNFOLD }}
				>
					<path
						d="M74 2L83.5 13L74 24L64.5 13L74 2Z"
						fill="#16110D"
						stroke="#F0D28A"
						strokeWidth="1.2"
					/>
					<path
						d="M74 6.5L79.2 13L74 19.5L68.8 13L74 6.5Z"
						fill="#C89B4B"
						fillOpacity="0.9"
						className={classes.crestGemCore}
					/>
				</motion.g>

				{/* Боковые бусины-узлы */}
				<motion.circle
					cx="34"
					cy="13"
					r="1.75"
					fill="#F0D28A"
					style={{ transformOrigin: '34px 13px' }}
					initial={reduced ? false : { scale: 0, opacity: 0 }}
					animate={opened ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
					transition={{ duration: 0.34, delay: 0.36, ease: EASE_UNFOLD }}
				/>
				<motion.circle
					cx="114"
					cy="13"
					r="1.75"
					fill="#F0D28A"
					style={{ transformOrigin: '114px 13px' }}
					initial={reduced ? false : { scale: 0, opacity: 0 }}
					animate={opened ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
					transition={{ duration: 0.34, delay: 0.36, ease: EASE_UNFOLD }}
				/>
			</svg>

			<span className={`${classes.wing} ${classes.wingRight}`}>
				<span className={classes.wingSheenRight} />
			</span>
		</div>
	);
};
