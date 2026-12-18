import { describe, expect, test } from 'bun:test';

import {
	breadcrumbJsonLd,
	heroJsonLd,
	newsArticleJsonLd,
	OG_IMAGE_HEIGHT,
	OG_IMAGE_WIDTH,
	seo,
	websiteJsonLd,
} from './seo';

type MetaTag = { title?: string; name?: string; property?: string; content?: string };

const findMeta = (tags: MetaTag[], key: 'name' | 'property', value: string): string | undefined =>
	tags.find((t) => t[key] === value)?.content;

describe('seo()', () => {
	test('formats title without duplicating brand name', () => {
		const simple = seo({ title: 'Герои' }) as MetaTag[];
		expect(simple[0]?.title).toBe('Герои · Sylvenarr');

		const alreadyBranded = seo({
			title: 'Sylvenarr: Origins — Пошаговая тактическая PvP-арена в браузере',
		}) as MetaTag[];
		expect(alreadyBranded[0]?.title).toBe(
			'Sylvenarr: Origins — Пошаговая тактическая PvP-арена в браузере',
		);
	});

	test('does not emit theme-color (single source in __root)', () => {
		const tags = seo({ title: 'Тест' }) as MetaTag[];
		expect(findMeta(tags, 'name', 'theme-color')).toBeUndefined();
	});

	test('sets og:image dimensions only for default OG image or explicit sizes', () => {
		const defaultTags = seo({ title: 'Главная' }) as MetaTag[];
		expect(findMeta(defaultTags, 'property', 'og:image:width')).toBe(String(OG_IMAGE_WIDTH));
		expect(findMeta(defaultTags, 'property', 'og:image:height')).toBe(String(OG_IMAGE_HEIGHT));

		const customImgTags = seo({
			title: 'Титан',
			image: 'https://api.wormgod.site/static/images/heroes/portraits/Titan.png',
			imageAlt: 'Титан',
		}) as MetaTag[];
		expect(findMeta(customImgTags, 'property', 'og:image:width')).toBeUndefined();
		expect(findMeta(customImgTags, 'property', 'og:image:height')).toBeUndefined();
		expect(findMeta(customImgTags, 'property', 'og:image:alt')).toBe('Титан');
		expect(findMeta(customImgTags, 'name', 'twitter:image:alt')).toBe('Титан');
	});

	test('emits article metadata and noIndex properly', () => {
		const articleTags = seo({
			title: 'Обновление баланса',
			type: 'article',
			publishedTime: '2026-11-09T12:00:00.000Z',
			modifiedTime: '2026-11-10T12:00:00.000Z',
			section: 'Обновление',
		}) as MetaTag[];
		expect(findMeta(articleTags, 'property', 'og:type')).toBe('article');
		expect(findMeta(articleTags, 'property', 'article:published_time')).toBe(
			'2026-11-09T12:00:00.000Z',
		);
		expect(findMeta(articleTags, 'property', 'article:modified_time')).toBe(
			'2026-11-10T12:00:00.000Z',
		);
		expect(findMeta(articleTags, 'property', 'article:section')).toBe('Обновление');

		const privateTags = seo({ title: 'Админка', noIndex: true }) as MetaTag[];
		expect(findMeta(privateTags, 'name', 'robots')).toBe('noindex, nofollow');
	});
});

describe('JSON-LD builders', () => {
	test('websiteJsonLd uses raster PNG logo and VideoGame + free Offer', () => {
		const script = websiteJsonLd();
		expect(script.type).toBe('application/ld+json');
		const parsed = JSON.parse(script.children) as { '@graph': Array<Record<string, unknown>> };
		const org = parsed['@graph'].find((n) => n['@type'] === 'Organization');
		const logo = org?.logo as { '@type': string; url: string };
		expect(logo['@type']).toBe('ImageObject');
		expect(logo.url).toContain('/apple-touch-icon.png');

		const app = parsed['@graph'].find((n) => Array.isArray(n['@type']));
		expect(app?.['@type']).toEqual(['WebApplication', 'VideoGame']);
		expect((app?.offers as { price: string }).price).toBe('0');
	});

	test('newsArticleJsonLd and heroJsonLd and breadcrumbJsonLd produce valid schemas', () => {
		const article = JSON.parse(
			newsArticleJsonLd({
				headline: 'Патч 1.0',
				description: 'Описание патча',
				url: 'https://wormgod.site/news/patch-1',
				datePublished: '2026-11-09T12:00:00.000Z',
				section: 'Обновление',
			}).children,
		) as Record<string, unknown>;
		expect(article['@type']).toBe('NewsArticle');
		expect(article.headline).toBe('Патч 1.0');
		expect(article.articleSection).toBe('Обновление');

		const hero = JSON.parse(
			heroJsonLd({
				name: 'Титан',
				description: 'Гигант',
				url: 'https://wormgod.site/heroes/Titan',
				image: 'https://api.wormgod.site/static/images/heroes/portraits/Titan.png',
			}).children,
		) as Record<string, unknown>;
		expect(hero['@type']).toBe('Thing');
		expect((hero.mainEntityOfPage as { '@id': string })['@id']).toBe(
			'https://wormgod.site/heroes/Titan',
		);

		const crumbs = JSON.parse(
			breadcrumbJsonLd([
				{ name: 'Главная', url: 'https://wormgod.site/' },
				{ name: 'Герои', url: 'https://wormgod.site/heroes' },
			]).children,
		) as { itemListElement: Array<{ position: number; name: string }> };
		expect(crumbs.itemListElement).toHaveLength(2);
		expect(crumbs.itemListElement[1]?.position).toBe(2);
	});
});
