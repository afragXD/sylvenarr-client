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
	leftSection?: ReactNode;
	fullWidth?: boolean;
	className?: string;
};

const buildClass = (
	variant: OrnateButtonVariant,
	size: OrnateButtonSize,
	fullWidth?: boolean,
	className?: string,
): string =>
	[
		classes.root,
		classes[variant],
		size !== 'md' ? classes[size] : null,
		fullWidth ? classes.fullWidth : null,
		className,
	]
		.filter(Boolean)
		.join(' ');

const Face = ({
	variant,
	withDiamonds,
	leftSection,
	children,
}: {
	variant: OrnateButtonVariant;
	withDiamonds: boolean;
	leftSection?: ReactNode;
	children: ReactNode;
}) => (
	<span className={`${classes.face} ${classes[`face_${variant}`]}`}>
		{withDiamonds ? <span className={classes.diamond} aria-hidden /> : null}
		{leftSection}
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
	leftSection,
	fullWidth,
	className,
	type = 'button',
	...rest
}: OrnateButtonProps) => {
	return (
		<button type={type} className={buildClass(variant, size, fullWidth, className)} {...rest}>
			<Face variant={variant} withDiamonds={withDiamonds} leftSection={leftSection}>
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
	leftSection,
	fullWidth,
	className,
}: OrnateLinkProps) => {
	return (
		<Link
			to={to}
			hash={hash}
			onClick={onClick}
			className={buildClass(variant, size, fullWidth, className)}
		>
			<Face variant={variant} withDiamonds={withDiamonds} leftSection={leftSection}>
				{children}
			</Face>
		</Link>
	);
};
