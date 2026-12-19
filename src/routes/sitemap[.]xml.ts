import { createFileRoute } from '@tanstack/react-router';

import { fetchHeroes } from '@/entities/hero/api/heroesApi';
import { fetchNewsList, type NewsSummary } from '@/entities/news';
import { absoluteUrl } from '@/shared/constants';

const STATIC_ENTRIES: ReadonlyArray<{
	path: string;
	priority: string;
	changefreq: 'daily' | 'weekly' | 'monthly';
}> = [
	{ path: '/', priority: '1.0', changefreq: 'daily' },
	{ path: '/heroes', priority: '0.9', changefreq: 'weekly' },
	{ path: '/heroes/popular', priority: '0.8', changefreq: 'daily' },
	{ path: '/heroes/items', priority: '0.8', changefreq: 'weekly' },
	{ path: '/heroes/perks', priority: '0.8', changefreq: 'weekly' },
	{ path: '/heroes/effects', priority: '0.8', changefreq: 'weekly' },
	{ path: '/news', priority: '0.9', changefreq: 'daily' },
	{ path: '/rating', priority: '0.8', changefreq: 'daily' },
	{ path: '/privacy', priority: '0.3', changefreq: 'monthly' },
];

const MAX_NEWS_PAGES = 10;
const NEWS_PAGE_LIMIT = 50;

const escapeXml = (value: string): string =>
	value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&apos;');

const formatLastMod = (iso?: string | null): string | null => {
	if (!iso) {
		return null;
	}
	const parsed = new Date(iso);
	if (Number.isNaN(parsed.getTime())) {
		return null;
	}
	return parsed.toISOString();
};

const urlEntry = (
	loc: string,
	priority: string,
	changefreq: 'daily' | 'weekly' | 'monthly' = 'weekly',
	lastmod?: string | null,
): string => {
	const formattedMod = formatLastMod(lastmod);
	return `  <url>
    <loc>${escapeXml(loc)}</loc>${formattedMod ? `\n    <lastmod>${formattedMod}</lastmod>` : ''}
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
};

async function collectAllNews(): Promise<NewsSummary[]> {
	const collected: NewsSummary[] = [];
	let cursor: string | null = null;
	for (let page = 0; page < MAX_NEWS_PAGES; page += 1) {
		const res = await fetchNewsList({ limit: NEWS_PAGE_LIMIT, cursor });
		collected.push(...res.items);
		if (!res.nextCursor) {
			break;
		}
		cursor = res.nextCursor;
	}
	return collected;
}

export const Route = createFileRoute('/sitemap.xml')({
	// CUT-2026-11-09 r6: server handlers есть в runtime Start, типы router отстают.
	...({
		server: {
			handlers: {
				GET: async () => {
					const staticEntries = STATIC_ENTRIES.map((entry) =>
						urlEntry(absoluteUrl(entry.path), entry.priority, entry.changefreq),
					);

					let heroEntries: string[] = [];
					try {
						const heroes = await fetchHeroes({ playableOnly: false });
						heroEntries = heroes.map((hero) =>
							urlEntry(absoluteUrl(`/heroes/${hero.code}`), '0.7', 'weekly'),
						);
					} catch {
						// Sitemap still useful without dynamic hero URLs if API is down.
					}

					let newsEntries: string[] = [];
					try {
						const newsItems = await collectAllNews();
						newsEntries = newsItems.map((item) =>
							urlEntry(absoluteUrl(`/news/${item.slug}`), '0.6', 'monthly', item.publishedAt),
						);
					} catch {
						// ignore
					}

					const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...staticEntries, ...heroEntries, ...newsEntries].join('\n')}
</urlset>
`;

					return new Response(body, {
						headers: {
							'Content-Type': 'application/xml; charset=utf-8',
							'Cache-Control': 'public, max-age=3600',
						},
					});
				},
			},
		},
	} as object),
});
