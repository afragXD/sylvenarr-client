import { Stack, type StackProps, Text } from '@mantine/core';
import type { ReactNode } from 'react';

import { ArtFade } from '../ArtFade';
import { FiligreeDivider } from '../Filigree';
import { SectionHeading } from '../SectionHeading';

import classes from './PageFrame.module.css';

export type PageFrameWidth = 'form' | 'content' | 'wide' | 'full';

type PageFrameProps = {
	children: ReactNode;
	width?: PageFrameWidth;
	gap?: StackProps['gap'];
	className?: string;
	veil?: boolean;
	eyebrow?: string;
	title?: string;
	lead?: string;
	scene?: string;
	/** Дополнительный слот действий или поднавигации в шапке страницы. */
	actions?: ReactNode;
	/** На узком экране убрать lead и сжать шапку (первая строка рейтинга в вьюпорте). */
	compactOnMobile?: boolean;
};

/**
 * Театральный каркас внутренних глав «Золото, Пергамент и Алая Печать» (Larian):
 * широкоформатная сцена мира со светотенью факелов, книжный титул и филигранный рубеж.
 */
export const PageFrame = ({
	children,
	width = 'wide',
	gap = 'lg',
	className,
	veil = true,
	eyebrow,
	title,
	lead,
	scene,
	actions,
	compactOnMobile = false,
}: PageFrameProps) => {
	const rootClass = [
		veil ? 'sylvenarr-page-veil' : null,
		classes.root,
		compactOnMobile ? classes.compactMobile : null,
		className,
	]
		.filter(Boolean)
		.join(' ');
	const hasHeader = Boolean(title);
	const stackWidth =
		width === 'form'
			? classes.stackForm
			: width === 'content'
				? classes.stackContent
				: width === 'full'
					? classes.stackFull
					: classes.stackWide;

	return (
		<div className={rootClass || undefined}>
			{hasHeader ? (
				<header className={classes.headerWrap}>
					{scene ? (
						<div className={classes.sceneBackdrop} aria-hidden="true">
							<ArtFade src={scene} mask="left" alt="" className={classes.sceneArt} />
						</div>
					) : null}
					<div className={classes.candleVignette} aria-hidden="true" />
					<div className={classes.header}>
						<div className={classes.headerInner}>
							<Stack gap="xs" className={classes.headerCopy}>
								<SectionHeading
									title={title ?? ''}
									eyebrow={eyebrow}
									align="start"
									order={1}
									withRule={false}
								/>
								{lead ? <Text className={classes.lead}>{lead}</Text> : null}
							</Stack>
							{actions ? <div className={classes.headerActions}>{actions}</div> : null}
						</div>
					</div>
					<div className={classes.dividerRow} aria-hidden="true">
						<FiligreeDivider />
					</div>
				</header>
			) : null}
			<div className={classes.body}>
				<Stack gap={gap} className={[classes.stack, stackWidth].join(' ')}>
					{children}
				</Stack>
			</div>
		</div>
	);
};
