import {
	APP_AUTHORS,
	APP_DESCRIPTION,
	APP_KEYWORDS,
	APP_TITLE,
	absoluteUrl,
	SITE_URL,
} from '@/shared/constants';

export type SeoInput = {
	title?: string;
	description?: string;
	keywords?: string;
	image?: string;
	imageAlt?: string;
	imageWidth?: number;
	imageHeight?: number;
	url?: string;
	type?: 'website' | 'article';
	noIndex?: boolean;
	publishedTime?: string | null;
	modifiedTime?: string | null;
	section?: string;
};

type MetaTag =
	| { title: string }
	| { name: string; content: string }
	| { property: string; content: string };

export const OG_IMAGE_PATH = '/og-image.png' as const;
export const OG_IMAGE_WIDTH = 1200 as const;
export const OG_IMAGE_HEIGHT = 630 as const;

const defaultImage = () => absoluteUrl(OG_IMAGE_PATH);

const formatTitle = (title: string): string => {
	const trimmed = title.trim();
	if (!trimmed) {
		return APP_TITLE;
	}
	if (trimmed.toLocaleLowerCase('en').includes(APP_TITLE.toLocaleLowerCase('en'))) {
		return trimmed;
	}
	return `${trimmed} · ${APP_TITLE}`;
};

export const seo = ({
	title = APP_TITLE,
	description = APP_DESCRIPTION,
	keywords = APP_KEYWORDS,
	image,
	imageAlt,
	imageWidth,
	imageHeight,
	url = SITE_URL,
	type = 'website',
	noIndex = false,
	publishedTime,
	modifiedTime,
	section,
}: SeoInput = {}): MetaTag[] => {
	const fullTitle = formatTitle(title);
	const fallbackImg = defaultImage();
	const resolvedImage = image ?? fallbackImg;
	const isDefaultImage = resolvedImage === fallbackImg;
	const resolvedWidth = imageWidth ?? (isDefaultImage ? OG_IMAGE_WIDTH : undefined);
	const resolvedHeight = imageHeight ?? (isDefaultImage ? OG_IMAGE_HEIGHT : undefined);
	const resolvedAlt = imageAlt ?? fullTitle;

	const tags: MetaTag[] = [
		{ title: fullTitle },
		{ name: 'description', content: description },
		{ name: 'keywords', content: keywords },
		{ name: 'author', content: APP_AUTHORS },
		{
			name: 'robots',
			content: noIndex ? 'noindex, nofollow' : 'index, follow',
		},
		{ property: 'og:type', content: type },
		{ property: 'og:site_name', content: APP_TITLE },
		{ property: 'og:locale', content: 'ru_RU' },
		{ property: 'og:title', content: fullTitle },
		{ property: 'og:description', content: description },
		{ property: 'og:url', content: url },
		{ property: 'og:image', content: resolvedImage },
		{ property: 'og:image:alt', content: resolvedAlt },
	];

	if (resolvedWidth) {
		tags.push({ property: 'og:image:width', content: String(resolvedWidth) });
	}
	if (resolvedHeight) {
		tags.push({ property: 'og:image:height', content: String(resolvedHeight) });
	}

	if (type === 'article') {
		if (publishedTime) {
			tags.push({ property: 'article:published_time', content: publishedTime });
		}
		if (modifiedTime) {
			tags.push({ property: 'article:modified_time', content: modifiedTime });
		}
		if (section) {
			tags.push({ property: 'article:section', content: section });
		}
	}

	tags.push(
		{ name: 'twitter:card', content: 'summary_large_image' },
		{ name: 'twitter:title', content: fullTitle },
		{ name: 'twitter:description', content: description },
		{ name: 'twitter:image', content: resolvedImage },
		{ name: 'twitter:image:alt', content: resolvedAlt },
	);

	return tags;
};

type JsonLdScript = {
	type: 'application/ld+json';
	children: string;
};

const jsonLd = (data: Record<string, unknown>): JsonLdScript => ({
	type: 'application/ld+json',
	children: JSON.stringify(data),
});

/** Site-wide Organization + WebSite + WebApplication/VideoGame graph for the document root. */
export const websiteJsonLd = (): JsonLdScript =>
	jsonLd({
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'Organization',
				'@id': `${SITE_URL}/#organization`,
				name: APP_TITLE,
				url: SITE_URL,
				logo: {
					'@type': 'ImageObject',
					url: absoluteUrl('/apple-touch-icon.png'),
					width: 180,
					height: 180,
				},
				image: defaultImage(),
			},
			{
				'@type': 'WebSite',
				'@id': `${SITE_URL}/#website`,
				name: APP_TITLE,
				url: SITE_URL,
				description: APP_DESCRIPTION,
				inLanguage: 'ru-RU',
				publisher: { '@id': `${SITE_URL}/#organization` },
			},
			{
				'@type': ['WebApplication', 'VideoGame'],
				'@id': `${SITE_URL}/#app`,
				name: `${APP_TITLE}: Origins`,
				url: SITE_URL,
				description: APP_DESCRIPTION,
				applicationCategory: 'GameApplication',
				operatingSystem: 'Web',
				gamePlatform: 'Web Browser',
				genre: ['Turn-Based Strategy', 'Tactical RPG', 'PvP Arena'],
				playMode: 'MultiPlayer',
				inLanguage: 'ru-RU',
				image: defaultImage(),
				offers: {
					'@type': 'Offer',
					price: '0',
					priceCurrency: 'RUB',
				},
				publisher: { '@id': `${SITE_URL}/#organization` },
				isPartOf: { '@id': `${SITE_URL}/#website` },
			},
		],
	});

export type BreadcrumbItem = {
	name: string;
	url: string;
};

export const breadcrumbJsonLd = (items: BreadcrumbItem[]): JsonLdScript =>
	jsonLd({
		'@context': 'https://schema.org',
		'@type': 'BreadcrumbList',
		itemListElement: items.map((item, index) => ({
			'@type': 'ListItem',
			position: index + 1,
			name: item.name,
			item: item.url,
		})),
	});

export type HeroJsonLdInput = {
	name: string;
	description: string;
	url: string;
	image: string;
};

/** Character-like Thing for a hero detail page. */
export const heroJsonLd = ({ name, description, url, image }: HeroJsonLdInput): JsonLdScript =>
	jsonLd({
		'@context': 'https://schema.org',
		'@type': 'Thing',
		name,
		description,
		url,
		image,
		mainEntityOfPage: {
			'@type': 'WebPage',
			'@id': url,
		},
		isPartOf: {
			'@type': 'WebSite',
			'@id': `${SITE_URL}/#website`,
			name: APP_TITLE,
			url: SITE_URL,
		},
	});

export type NewsArticleJsonLdInput = {
	headline: string;
	description: string;
	url: string;
	image?: string;
	datePublished?: string | null;
	dateModified?: string | null;
	section?: string;
};

/** NewsArticle structured data for `/news/$slug`. */
export const newsArticleJsonLd = ({
	headline,
	description,
	url,
	image,
	datePublished,
	dateModified,
	section,
}: NewsArticleJsonLdInput): JsonLdScript =>
	jsonLd({
		'@context': 'https://schema.org',
		'@type': 'NewsArticle',
		headline,
		description,
		url,
		image: image ? [image] : [defaultImage()],
		inLanguage: 'ru-RU',
		...(datePublished ? { datePublished } : {}),
		...(dateModified ? { dateModified } : {}),
		...(section ? { articleSection: section } : {}),
		author: {
			'@type': 'Organization',
			'@id': `${SITE_URL}/#organization`,
			name: APP_TITLE,
		},
		publisher: {
			'@type': 'Organization',
			'@id': `${SITE_URL}/#organization`,
			name: APP_TITLE,
			logo: {
				'@type': 'ImageObject',
				url: absoluteUrl('/apple-touch-icon.png'),
				width: 180,
				height: 180,
			},
		},
		mainEntityOfPage: {
			'@type': 'WebPage',
			'@id': url,
		},
	});
