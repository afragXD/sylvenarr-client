import { createFileRoute, notFound } from '@tanstack/react-router';

import { fetchHeroByCode, getHeroPortraitUrl } from '@/entities/hero';
import { HeroDetailPage } from '@/pages/HeroDetail';
import { ApiError } from '@/shared/api/http';
import { absoluteUrl } from '@/shared/constants';
import { breadcrumbJsonLd, heroJsonLd, seo } from '@/shared/lib/seo';

export const Route = createFileRoute('/heroes/$code')({
	loader: async ({ params }) => {
		try {
			return await fetchHeroByCode(params.code);
		} catch (err: unknown) {
			if (err instanceof ApiError && err.status === 404) {
				throw notFound();
			}
			return null;
		}
	},
	head: ({ loaderData, params }) => {
		const title = loaderData?.displayName ?? params.code;
		const description =
			loaderData?.description?.trim() ||
			loaderData?.roleSummary?.trim() ||
			`Карточка героя ${title} в Sylvenarr: Origins — способности, роль и портрет.`;
		const url = absoluteUrl(`/heroes/${params.code}`);
		const image = getHeroPortraitUrl(params.code);

		return {
			meta: seo({
				title,
				description,
				url,
				image,
				imageAlt: title,
			}),
			links: [{ rel: 'canonical', href: url }],
			scripts: [
				heroJsonLd({ name: title, description, url, image }),
				breadcrumbJsonLd([
					{ name: 'Главная', url: absoluteUrl('/') },
					{ name: 'Герои', url: absoluteUrl('/heroes') },
					{ name: title, url },
				]),
			],
		};
	},
	component: HeroDetailPage,
});
