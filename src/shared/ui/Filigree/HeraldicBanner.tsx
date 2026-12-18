import { motion, useInView, useReducedMotion } from 'motion/react';
import { type ReactNode, useRef } from 'react';

import classes from './Filigree.module.css';

type HeraldicBannerProps = {
	rank: 1 | 2 | 3;
	children: ReactNode;
	className?: string;
};

const EASE_SILK: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Геральдическое подвесное знамя для тройки лидеров Зала славы:
 * при появлении во вьюпорте сначала раскрывается латунная перекладина,
 * а затем из-под неё вниз разворачивается тяжёлое бархатное полотно.
 */
export const HeraldicBanner = ({ rank, children, className }: HeraldicBannerProps) => {
	const wrapRef = useRef<HTMLDivElement | null>(null);
	const reduced = useReducedMotion();
	const inView = useInView(wrapRef, {
		once: true,
		amount: 'some',
		margin: '0px 0px -36px 0px',
	});
	const opened = Boolean(reduced || inView);
	const baseDelay = rank === 1 ? 0.05 : rank === 2 ? 0.16 : 0.25;

	const clothTone =
		rank === 1 ? classes.clothGold : rank === 2 ? classes.clothSilver : classes.clothBronze;

	if (reduced) {
		return (
			<div ref={wrapRef} className={[classes.bannerWrap, className].filter(Boolean).join(' ')}>
				<div className={classes.rod} aria-hidden />
				<div className={`${classes.cloth} ${clothTone}`}>
					<div className={classes.clothTrim} aria-hidden />
					<div className={classes.clothInner}>{children}</div>
				</div>
			</div>
		);
	}

	return (
		<div ref={wrapRef} className={[classes.bannerWrap, className].filter(Boolean).join(' ')}>
			<motion.div
				className={classes.rod}
				aria-hidden
				style={{ transformOrigin: 'center center' }}
				initial={{ scaleX: 0.22, opacity: 0 }}
				animate={opened ? { scaleX: 1, opacity: 1 } : { scaleX: 0.22, opacity: 0 }}
				transition={{ duration: 0.48, delay: baseDelay, ease: EASE_SILK }}
			/>
			<motion.div
				className={`${classes.cloth} ${clothTone}`}
				style={{ transformOrigin: 'top center' }}
				initial={{ scaleY: 0.08, opacity: 0 }}
				animate={opened ? { scaleY: 1, opacity: 1 } : { scaleY: 0.08, opacity: 0 }}
				transition={{ duration: 0.76, delay: baseDelay + 0.11, ease: EASE_SILK }}
			>
				<div className={classes.clothTrim} aria-hidden />
				<span className={classes.clothSheen} aria-hidden />
				<motion.div
					className={classes.clothInner}
					initial={{ opacity: 0, y: -8 }}
					animate={opened ? { opacity: 1, y: 0 } : { opacity: 0, y: -8 }}
					transition={{ duration: 0.52, delay: baseDelay + 0.28, ease: EASE_SILK }}
				>
					{children}
				</motion.div>
			</motion.div>
		</div>
	);
};
