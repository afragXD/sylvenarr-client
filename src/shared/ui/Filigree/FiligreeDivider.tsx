import classes from './Filigree.module.css';

type FiligreeDividerProps = {
	compact?: boolean;
	className?: string;
};

/**
 * Ювелирный разделитель глав в стиле Larian (Baldur's Gate 3):
 * двужильные золотые струны и центральный ромб астролябии.
 */
export const FiligreeDivider = ({ compact = false, className }: FiligreeDividerProps) => {
	return (
		<div
			className={[classes.divider, compact ? classes.dividerCompact : null, className]
				.filter(Boolean)
				.join(' ')}
			aria-hidden
		>
			<span className={`${classes.wing} ${classes.wingLeft}`} />
			<svg viewBox="0 0 148 26" fill="none" className={classes.crestSvg} aria-hidden="true">
				<path
					d="M4 13H46L56 6L65 13L56 20L46 13"
					stroke="#C89B4B"
					strokeWidth="1"
					strokeOpacity="0.72"
				/>
				<path
					d="M144 13H102L92 6L83 13L92 20L102 13"
					stroke="#C89B4B"
					strokeWidth="1"
					strokeOpacity="0.72"
				/>
				<circle cx="74" cy="13" r="9.5" stroke="#C89B4B" strokeOpacity="0.48" strokeWidth="0.9" />
				<path
					d="M74 2L83.5 13L74 24L64.5 13L74 2Z"
					fill="#16110D"
					stroke="#F0D28A"
					strokeWidth="1.2"
				/>
				<path d="M74 6.5L79.2 13L74 19.5L68.8 13L74 6.5Z" fill="#C89B4B" fillOpacity="0.85" />
				<circle cx="34" cy="13" r="1.7" fill="#D9AD5B" />
				<circle cx="114" cy="13" r="1.7" fill="#D9AD5B" />
			</svg>
			<span className={`${classes.wing} ${classes.wingRight}`} />
		</div>
	);
};
