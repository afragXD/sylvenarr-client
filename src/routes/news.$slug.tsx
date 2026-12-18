import { createFileRoute, notFound } from '@tanstack/react-router';

import { fetchNewsBySlug, NEWS_CATEGORY_LABEL } from '@/entities/news';
import { NewsDetailPage } from '@/pages/News';
import { ApiError } from '@/shared/api/http';
import { absoluteUrl } from '@/shared/constants';
import { breadcrumbJsonLd, newsArticleJsonLd, seo } from '@/shared/lib/seo';
import { resolveStaticUrl } from '@/shared/lib/staticUrl';

export const Route = createFileRoute('/news/$slug')({
	loader: async ({ params }) => {
		try {
			return await fetchNewsBySlug(params.slug);
		} catch (err: unknown) {
			if (err instanceof ApiError && err.status === 404) {
				throw notFound();
			}
			return null;
		}
	},
	head: ({ loaderData, params }) => {
		const url = absoluteUrl(`/news/${params.slug}`);
		const title = loaderData?.title ?? 'Новость';
		const description =
			loaderData?.summary?.trim() || 'Статья Вестника Сильвенарра: новости и обновления игры.';
		const image = loaderData?.coverUrl
			? (resolveStaticUrl(loaderData.coverUrl) ?? loaderData.coverUrl)
			: undefined;
		const section = loaderData ? NEWS_CATEGORY_LABEL[loaderData.category] : undefined;

		return {
			meta: seo({
				title,
				description,
				url,
				image,
				imageAlt: title,
				type: 'article',
				publishedTime: loaderData?.publishedAt,
				modifiedTime: loaderData?.updatedAt,
				section,
			}),
			links: [{ rel: 'canonical', href: url }],
			scripts: [
				newsArticleJsonLd({
					headline: title,
					description,
					url,
					image,
					datePublished: loaderData?.publishedAt,
					dateModified: loaderData?.updatedAt,
					section,
				}),
				breadcrumbJsonLd([
					{ name: 'Главная', url: absoluteUrl('/') },
					{ name: 'Новости', url: absoluteUrl('/news') },
					{ name: title, url },
				]),
			],
		};
	},
	component: NewsDetailPage,
});
