import { createFileRoute } from '@tanstack/react-router';

import { fetchFavoriteHeroes } from '@/entities/hero';
import { PopularHeroesPage } from '@/pages/PopularHeroes';
import { absoluteUrl } from '@/shared/constants';
import { breadcrumbJsonLd, seo } from '@/shared/lib/seo';

const url = absoluteUrl('/heroes/popular');

export const Route = createFileRoute('/heroes/popular')({
	loader: () => fetchFavoriteHeroes(24).catch(() => []),
	head: () => ({
		meta: seo({
			title: 'Популярные герои',
			description:
				'Статистика арены Sylvenarr: Origins — каких героев чаще всего берут в отряд игроки.',
			url,
		}),
		links: [{ rel: 'canonical', href: url }],
		scripts: [
			breadcrumbJsonLd([
				{ name: 'Главная', url: absoluteUrl('/') },
				{ name: 'Герои', url: absoluteUrl('/heroes') },
				{ name: 'Популярные герои', url },
			]),
		],
	}),
	component: PopularHeroesPage,
});
