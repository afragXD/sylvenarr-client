import type { ReactNode } from 'react';

import classes from './Filigree.module.css';

type HeraldicBannerProps = {
	rank: 1 | 2 | 3;
	children: ReactNode;
	className?: string;
};

/**
 * Геральдическое подвесное знамя для тройки лидеров Зала славы.
 */
export const HeraldicBanner = ({ rank, children, className }: HeraldicBannerProps) => {
	const clothTone =
		rank === 1 ? classes.clothGold : rank === 2 ? classes.clothSilver : classes.clothBronze;

	return (
		<div className={[classes.bannerWrap, className].filter(Boolean).join(' ')}>
			<div className={classes.rod} aria-hidden />
			<div className={`${classes.cloth} ${clothTone}`}>
				<div className={classes.clothTrim} aria-hidden />
				<div className={classes.clothInner}>{children}</div>
			</div>
		</div>
	);
};
