import { useInView, useReducedMotion } from 'motion/react';
import { useRef } from 'react';

import classes from './GoldRule.module.css';

type GoldRuleProps = {
	align?: 'start' | 'center';
	className?: string;
};

/**
 * Латунная линия с ромбом, плавно раскрывающаяся от кристалла при появлении во вьюпорте.
 */
export const GoldRule = ({ align = 'start', className }: GoldRuleProps) => {
	const rootRef = useRef<HTMLDivElement | null>(null);
	const reduced = useReducedMotion();
	const inView = useInView(rootRef, { once: true, amount: 'some', margin: '0px 0px -16px 0px' });
	const opened = Boolean(reduced || inView);
	const rootClass = [classes.root, classes[align], className].filter(Boolean).join(' ');

	return (
		<div ref={rootRef} data-opened={opened ? 'true' : 'false'} className={rootClass} aria-hidden>
			{align === 'center' ? <div className={`${classes.line} ${classes.lineLeft}`} /> : null}
			<span className={classes.diamond} />
			<div className={`${classes.line} ${classes.lineRight}`} />
		</div>
	);
};
