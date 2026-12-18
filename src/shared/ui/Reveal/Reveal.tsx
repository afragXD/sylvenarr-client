import { motion, useReducedMotion } from 'motion/react';
import type { CSSProperties, ReactNode } from 'react';

const EASE_CEREMONIAL: [number, number, number, number] = [0.16, 1, 0.3, 1];

type RevealProps = {
	children: ReactNode;
	delay?: number;
	duration?: number;
	y?: number;
	x?: number;
	scale?: number;
	amount?: number;
	className?: string;
	style?: CSSProperties;
};

/**
 * Плавное композиторное появление элемента при входе во вьюпорт (`transform` + `opacity`)
 * с полным уважением `prefers-reduced-motion`.
 */
export const Reveal = ({
	children,
	delay = 0,
	duration = 0.68,
	y = 18,
	x = 0,
	scale = 1,
	amount = 0.18,
	className,
	style,
}: RevealProps) => {
	const reduced = useReducedMotion();

	if (reduced) {
		return (
			<div className={className} style={style}>
				{children}
			</div>
		);
	}

	return (
		<motion.div
			className={className}
			style={style}
			initial={{ opacity: 0, y, x, scale }}
			whileInView={{ opacity: 1, y: 0, x: 0, scale: 1 }}
			viewport={{ once: true, amount, margin: '0px 0px -48px 0px' }}
			transition={{ duration, delay, ease: EASE_CEREMONIAL }}
		>
			{children}
		</motion.div>
	);
};

type StaggerGroupProps = {
	children: ReactNode;
	stagger?: number;
	delayChildren?: number;
	amount?: number;
	className?: string;
	as?: 'div' | 'ul' | 'ol';
};

/**
 * Контейнер каскадного раскрытия дочерних элементов (`StaggerItem`).
 */
export const StaggerGroup = ({
	children,
	stagger = 0.075,
	delayChildren = 0.04,
	amount = 0.12,
	className,
	as = 'div',
}: StaggerGroupProps) => {
	const reduced = useReducedMotion();

	if (reduced) {
		const StaticTag = as;
		return <StaticTag className={className}>{children}</StaticTag>;
	}

	const MotionTag = as === 'ul' ? motion.ul : as === 'ol' ? motion.ol : motion.div;

	return (
		<MotionTag
			className={className}
			initial="hidden"
			whileInView="visible"
			viewport={{ once: true, amount, margin: '0px 0px -36px 0px' }}
			variants={{
				hidden: {},
				visible: {
					transition: {
						staggerChildren: stagger,
						delayChildren,
					},
				},
			}}
		>
			{children}
		</MotionTag>
	);
};

type StaggerItemProps = {
	children: ReactNode;
	y?: number;
	duration?: number;
	className?: string;
	as?: 'div' | 'li';
};

export const StaggerItem = ({
	children,
	y = 16,
	duration = 0.58,
	className,
	as = 'div',
}: StaggerItemProps) => {
	const reduced = useReducedMotion();

	if (reduced) {
		const StaticTag = as;
		return <StaticTag className={className}>{children}</StaticTag>;
	}

	const MotionTag = as === 'li' ? motion.li : motion.div;

	return (
		<MotionTag
			className={className}
			variants={{
				hidden: { opacity: 0, y },
				visible: {
					opacity: 1,
					y: 0,
					transition: { duration, ease: EASE_CEREMONIAL },
				},
			}}
		>
			{children}
		</MotionTag>
	);
};
