import { Link } from '@tanstack/react-router';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

import classes from './OrnateButton.module.css';

export type OrnateButtonVariant = 'outline' | 'parchment' | 'crimson';
export type OrnateButtonSize = 'sm' | 'md' | 'lg';

type StyleProps = {
	children: ReactNode;
	variant?: OrnateButtonVariant;
	size?: OrnateButtonSize;
	withDiamonds?: boolean;
	className?: string;
};

const buildClass = (
	variant: OrnateButtonVariant,
	size: OrnateButtonSize,
	className?: string,
): string =>
	[classes.root, classes[variant], size !== 'md' ? classes[size] : null, className]
		.filter(Boolean)
		.join(' ');

const Face = ({
	variant,
	withDiamonds,
	children,
}: {
	variant: OrnateButtonVariant;
	withDiamonds: boolean;
	children: ReactNode;
}) => (
	<span className={`${classes.face} ${classes[`face_${variant}`]}`}>
		{withDiamonds ? <span className={classes.diamond} aria-hidden /> : null}
		{children}
		{withDiamonds ? <span className={classes.diamond} aria-hidden /> : null}
	</span>
);

type OrnateButtonProps = StyleProps &
	Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'className'>;

/**
 * Кнопка в эстетике Larian (Baldur's Gate 3):
 * - crimson / parchment: алая сургучная печать в чеканной золотой оправе
 * - outline: тёмная кованая бронза с пергаментной надписью
 */
export const OrnateButton = ({
	children,
	variant = 'outline',
	size = 'md',
	withDiamonds = true,
	className,
	type = 'button',
	...rest
}: OrnateButtonProps) => {
	return (
		<button type={type} className={buildClass(variant, size, className)} {...rest}>
			<Face variant={variant} withDiamonds={withDiamonds}>
				{children}
			</Face>
		</button>
	);
};

type OrnateLinkProps = StyleProps & {
	to: string;
	hash?: string;
	onClick?: () => void;
};

export const OrnateLink = ({
	to,
	hash,
	onClick,
	children,
	variant = 'outline',
	size = 'md',
	withDiamonds = true,
	className,
}: OrnateLinkProps) => {
	return (
		<Link to={to} hash={hash} onClick={onClick} className={buildClass(variant, size, className)}>
			<Face variant={variant} withDiamonds={withDiamonds}>
				{children}
			</Face>
		</Link>
	);
};
