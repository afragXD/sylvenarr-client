import { createFileRoute } from '@tanstack/react-router';

import { fetchNewsList, NEWS_CATEGORY_LABEL } from '@/entities/news';
import { APP_DESCRIPTION, APP_TITLE, absoluteUrl, SITE_URL } from '@/shared/constants';
import { resolveStaticUrl } from '@/shared/lib/staticUrl';

const escapeXml = (value: string): string =>
	value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&apos;');

const formatRfc2822 = (iso?: string | null): string | null => {
	if (!iso) {
		return null;
	}
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) {
		return null;
	}
	return date.toUTCString();
};

export const Route = createFileRoute('/rss.xml')({
	// CUT-2026-11-09 r6: server handlers есть в runtime Start, типы router отстают.
	...({
		server: {
			handlers: {
				GET: async () => {
					let itemsXml = '';
					try {
						const { items } = await fetchNewsList({ limit: 30 });
						itemsXml = items
							.map((item) => {
								const link = absoluteUrl(`/news/${item.slug}`);
								const pubDate = formatRfc2822(item.publishedAt);
								const category = NEWS_CATEGORY_LABEL[item.category];
								const cover = item.coverUrl
									? (resolveStaticUrl(item.coverUrl) ?? item.coverUrl)
									: null;
								return `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <description>${escapeXml(item.summary)}</description>
      <category>${escapeXml(category)}</category>${pubDate ? `\n      <pubDate>${pubDate}</pubDate>` : ''}${cover ? `\n      <enclosure url="${escapeXml(cover)}" length="0" type="image/webp" />` : ''}
    </item>`;
							})
							.join('\n');
					} catch {
						// Return valid empty RSS channel if API is unavailable.
					}

					const feedUrl = absoluteUrl('/rss.xml');
					const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(`${APP_TITLE}: Origins — Вестник Сильвенарра`)}</title>
    <link>${escapeXml(SITE_URL)}</link>
    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />
    <description>${escapeXml(APP_DESCRIPTION)}</description>
    <language>ru</language>
${itemsXml}
  </channel>
</rss>
`;

					return new Response(body, {
						headers: {
							'Content-Type': 'application/rss+xml; charset=utf-8',
							'Cache-Control': 'public, max-age=3600',
						},
					});
				},
			},
		},
	} as object),
});
