import type { PointerEvent, ReactNode } from 'react';

import classes from './OrnateFrame.module.css';

export type OrnateFrameVariant = 'panel' | 'card' | 'tabbed' | 'medallion';

type OrnateFrameProps = {
	children: ReactNode;
	variant?: OrnateFrameVariant;
	tabLabel?: string;
	medallion?: ReactNode;
	className?: string;
	as?: 'div' | 'section' | 'article';
};

/**
 * Архитектурный обсидиановый монолит с живым спекулярным бликом и точёными засечками.
 */
export const OrnateFrame = ({
	children,
	variant = 'panel',
	tabLabel,
	medallion,
	className,
	as: Tag = 'div',
}: OrnateFrameProps) => {
	const rootClass = [classes.root, classes[variant], className].filter(Boolean).join(' ');

	const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
		const rect = event.currentTarget.getBoundingClientRect();
		event.currentTarget.style.setProperty('--frame-x', `${event.clientX - rect.left}px`);
		event.currentTarget.style.setProperty('--frame-y', `${event.clientY - rect.top}px`);
	};

	return (
		<Tag className={rootClass} onPointerMove={handlePointerMove}>
			<span className={classes.specular} aria-hidden />
			<span className={`${classes.tick} ${classes.tl}`} aria-hidden />
			<span className={`${classes.tick} ${classes.tr}`} aria-hidden />
			<span className={`${classes.tick} ${classes.bl}`} aria-hidden />
			<span className={`${classes.tick} ${classes.br}`} aria-hidden />
			{variant === 'tabbed' && tabLabel ? <span className={classes.tab}>{tabLabel}</span> : null}
			{variant === 'medallion' && medallion ? (
				<span className={classes.medallionMark}>{medallion}</span>
			) : null}
			<div className={classes.inner}>{children}</div>
		</Tag>
	);
};
