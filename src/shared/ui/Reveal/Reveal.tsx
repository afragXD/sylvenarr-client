import {
	type CSSProperties,
	createContext,
	type HTMLAttributes,
	type ReactNode,
	useContext,
	useEffect,
	useRef,
	useState,
} from 'react';

import classes from './Reveal.module.css';

type RevealContextValue = {
	visible: boolean;
	/** Motion armed after mount; until then items stay visible (no FOUC / SSR blank). */
	pending: boolean;
};

const RevealContext = createContext<RevealContextValue>({
	visible: true,
	pending: false,
});

type RevealProps = {
	children: ReactNode;
	className?: string;
	/** IntersectionObserver threshold (0–1). */
	amount?: number;
	rootMargin?: string;
} & Omit<HTMLAttributes<HTMLElement>, 'children' | 'className'>;

/**
 * Scroll-triggered reveal group. Children use RevealItem for staggered appearance.
 * Below-the-fold only — hero uses CSS load animations instead.
 */
export const Reveal = ({
	children,
	className,
	amount = 0.18,
	rootMargin = '0px 0px -6% 0px',
	...rest
}: RevealProps) => {
	const ref = useRef<HTMLDivElement | null>(null);
	const [visible, setVisible] = useState(false);
	const [pending, setPending] = useState(false);

	useEffect(() => {
		const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (reduce) {
			setVisible(true);
			setPending(false);
			return;
		}

		const node = ref.current;
		if (!node || typeof IntersectionObserver === 'undefined') {
			setVisible(true);
			setPending(false);
			return;
		}

		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) {
					setVisible(true);
					setPending(false);
					observer.disconnect();
					return;
				}
				/* Off-screen: arm hide only after first IO tick — no flash for in-view blocks. */
				setPending(true);
			},
			{ threshold: amount, rootMargin },
		);

		observer.observe(node);
		return () => observer.disconnect();
	}, [amount, rootMargin]);

	const rootClass = [classes.root, className].filter(Boolean).join(' ');

	return (
		<RevealContext.Provider value={{ visible, pending }}>
			<div ref={ref} className={rootClass} {...rest}>
				{children}
			</div>
		</RevealContext.Provider>
	);
};

type RevealItemProps = {
	children: ReactNode;
	className?: string;
	/** Stagger index; delay = index * --motion-stagger. */
	index?: number;
	style?: CSSProperties;
} & Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'className' | 'style'>;

export const RevealItem = ({ children, className, index = 0, style, ...rest }: RevealItemProps) => {
	const { visible, pending } = useContext(RevealContext);
	const itemClass = [classes.item, className].filter(Boolean).join(' ');
	const delayStyle: CSSProperties = {
		...style,
		['--reveal-delay' as string]: `calc(var(--motion-stagger, 90ms) * ${index})`,
	};

	return (
		<div
			className={itemClass}
			style={delayStyle}
			data-pending={pending && !visible ? 'true' : undefined}
			data-visible={visible ? 'true' : undefined}
			{...rest}
		>
			{children}
		</div>
	);
};
