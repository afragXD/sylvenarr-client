import { Image } from '@mantine/core';
import type { SyntheticEvent } from 'react';

import {
	getHeroCharacterUrl,
	getHeroDefaultPortraitUrl,
	getHeroPortraitUrl,
} from '../lib/hero-images';

type HeroImageVariant = 'portrait' | 'character';

type HeroImageProps = {
	code: string;
	alt: string;
	variant?: HeroImageVariant;
	w?: number | string;
	h?: number | string;
	radius?: string | number;
	bg?: string;
	fit?: 'contain' | 'cover';
	/** CSS object-position; по умолчанию center (как у Mantine Image). */
	objectPosition?: string;
	/** Стратегия загрузки изображения (по умолчанию `lazy`). */
	loading?: 'lazy' | 'eager';
};

/**
 * Картинка героя: character → portrait → DEFAULT.
 */
export const HeroImage = ({
	code,
	alt,
	variant = 'portrait',
	w = 40,
	h = 40,
	radius = 4,
	bg = 'var(--app-surface)',
	fit = 'contain',
	objectPosition,
	loading = 'lazy',
}: HeroImageProps) => {
	const primary = variant === 'character' ? getHeroCharacterUrl(code) : getHeroPortraitUrl(code);

	const handleError = (event: SyntheticEvent<HTMLImageElement>) => {
		const image = event.currentTarget;
		if (variant === 'character' && image.dataset.fallback !== 'portrait') {
			image.dataset.fallback = 'portrait';
			image.src = getHeroPortraitUrl(code);
			return;
		}
		if (image.dataset.fallback !== 'default') {
			image.dataset.fallback = 'default';
			image.src = getHeroDefaultPortraitUrl();
		}
	};

	return (
		<Image
			src={primary}
			alt={alt}
			w={w}
			h={h}
			radius={radius}
			fit={fit}
			bg={bg}
			loading={loading}
			decoding="async"
			draggable={false}
			style={{
				pointerEvents: 'none',
				userSelect: 'none',
				...(objectPosition ? { objectPosition } : null),
			}}
			onError={handleError}
		/>
	);
};
