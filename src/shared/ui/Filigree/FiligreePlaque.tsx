import { motion, useInView, useReducedMotion } from 'motion/react';
import { type CSSProperties, type ReactNode, useRef } from 'react';

import classes from './Filigree.module.css';

type FiligreePlaqueProps = {
	children: ReactNode;
	tone?: 'brass' | 'crimson';
	glowColor?: string;
	borderColor?: string;
	className?: string;
	contentClassName?: string;
	/** Стандартные внутренние отступы плашки, чтобы контент не наезжал на угловые розетки. */
	padded?: boolean;
	/** Плавное появление плашки и прорисовка угловой филиграни при входе во вьюпорт. */
	animated?: boolean;
};

const EASE_PLAQUE: [number, number, number, number] = [0.16, 1, 0.3, 1];

const CornerOrnament = ({ positionClass }: { positionClass: string }) => (
	<svg
		viewBox="0 0 32 32"
		fill="none"
		className={`${classes.corner} ${positionClass}`}
		aria-hidden="true"
	>
		<path d="M1 31V1H31" stroke="currentColor" strokeWidth="1.5" className={classes.cornerStroke} />
		<path
			d="M5 23V5H23"
			stroke="currentColor"
			strokeWidth="0.9"
			strokeOpacity="0.72"
			className={classes.cornerInnerStroke}
		/>
		<path d="M1 10L10 1" stroke="currentColor" strokeWidth="1" strokeOpacity="0.8" />
		<path d="M5 5L11 8L8 11L5 5Z" fill="currentColor" className={classes.cornerFacet} />
		<circle cx="16" cy="5" r="1.3" fill="currentColor" />
		<circle cx="5" cy="16" r="1.3" fill="currentColor" />
	</svg>
);

/**
 * Пергаментно-золотая RPG-плашка с чеканными угловыми розетками (тултипы предметов, свитки и окна).
 * При появлении во вьюпорте угловые скобы прорисовываются и защёлкиваются по углам с золотым бликом.
 */
export const FiligreePlaque = ({
	children,
	tone = 'brass',
	glowColor,
	borderColor,
	className,
	contentClassName,
	padded = false,
	animated = true,
}: FiligreePlaqueProps) => {
	const plaqueRef = useRef<HTMLDivElement | null>(null);
	const reduced = useReducedMotion();
	const inView = useInView(plaqueRef, {
		once: true,
		amount: 'some',
		margin: '0px 0px -32px 0px',
	});
	const shouldAnimate = animated && !reduced;
	const opened = Boolean(!shouldAnimate || inView);

	const style: CSSProperties = {
		...(glowColor ? { ['--plaque-glow' as string]: glowColor } : {}),
		...(borderColor
			? {
					['--plaque-border' as string]: borderColor,
					['--plaque-corner' as string]: borderColor,
				}
			: {}),
	};

	const rootClassName = [
		classes.plaque,
		tone === 'crimson' ? classes.plaqueCrimson : null,
		className,
	]
		.filter(Boolean)
		.join(' ');

	const innerClassName = [
		classes.plaqueContent,
		padded ? classes.plaqueContentPadded : null,
		contentClassName,
	]
		.filter(Boolean)
		.join(' ');

	if (!shouldAnimate) {
		return (
			<div ref={plaqueRef} data-opened="true" className={rootClassName} style={style}>
				<div className={classes.plaqueTexture} aria-hidden />
				<CornerOrnament positionClass={classes.cornerTl} />
				<CornerOrnament positionClass={classes.cornerTr} />
				<CornerOrnament positionClass={classes.cornerBl} />
				<CornerOrnament positionClass={classes.cornerBr} />
				<div className={innerClassName}>{children}</div>
			</div>
		);
	}

	return (
		<motion.div
			ref={plaqueRef}
			data-opened={opened ? 'true' : 'false'}
			className={rootClassName}
			style={style}
			initial={{ opacity: 0, y: 14 }}
			animate={opened ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
			transition={{ duration: 0.56, ease: EASE_PLAQUE }}
		>
			<div className={classes.plaqueTexture} aria-hidden />
			<span className={classes.plaqueRimGleam} aria-hidden />
			<CornerOrnament positionClass={classes.cornerTl} />
			<CornerOrnament positionClass={classes.cornerTr} />
			<CornerOrnament positionClass={classes.cornerBl} />
			<CornerOrnament positionClass={classes.cornerBr} />
			<div className={innerClassName}>{children}</div>
		</motion.div>
	);
};
