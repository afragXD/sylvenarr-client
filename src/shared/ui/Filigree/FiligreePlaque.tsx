import type { CSSProperties, ReactNode } from 'react';

import classes from './Filigree.module.css';

type FiligreePlaqueProps = {
	children: ReactNode;
	tone?: 'brass' | 'crimson';
	glowColor?: string;
	borderColor?: string;
	className?: string;
	contentClassName?: string;
};

const CornerOrnament = ({ positionClass }: { positionClass: string }) => (
	<svg
		viewBox="0 0 32 32"
		fill="none"
		className={`${classes.corner} ${positionClass}`}
		aria-hidden="true"
	>
		<path d="M1 31V1H31" stroke="currentColor" strokeWidth="1.5" />
		<path d="M5 23V5H23" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.72" />
		<path d="M1 10L10 1" stroke="currentColor" strokeWidth="1" strokeOpacity="0.8" />
		<path d="M5 5L11 8L8 11L5 5Z" fill="currentColor" />
		<circle cx="16" cy="5" r="1.3" fill="currentColor" />
		<circle cx="5" cy="16" r="1.3" fill="currentColor" />
	</svg>
);

/**
 * Пергаментно-золотая RPG-плашка с чеканными угловыми розетками (тултипы предметов, свитки и окна).
 */
export const FiligreePlaque = ({
	children,
	tone = 'brass',
	glowColor,
	borderColor,
	className,
	contentClassName,
}: FiligreePlaqueProps) => {
	const style: CSSProperties = {
		...(glowColor ? { ['--plaque-glow' as string]: glowColor } : {}),
		...(borderColor
			? {
					['--plaque-border' as string]: borderColor,
					['--plaque-corner' as string]: borderColor,
				}
			: {}),
	};

	return (
		<div
			className={[classes.plaque, tone === 'crimson' ? classes.plaqueCrimson : null, className]
				.filter(Boolean)
				.join(' ')}
			style={style}
		>
			<div className={classes.plaqueTexture} aria-hidden />
			<CornerOrnament positionClass={classes.cornerTl} />
			<CornerOrnament positionClass={classes.cornerTr} />
			<CornerOrnament positionClass={classes.cornerBl} />
			<CornerOrnament positionClass={classes.cornerBr} />
			<div className={[classes.plaqueContent, contentClassName].filter(Boolean).join(' ')}>
				{children}
			</div>
		</div>
	);
};
