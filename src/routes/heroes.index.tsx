import { createFileRoute } from '@tanstack/react-router';

import { fetchHeroes } from '@/entities/hero';
import { HeroesPage } from '@/pages/Heroes';
import { absoluteUrl } from '@/shared/constants';
import { breadcrumbJsonLd, seo } from '@/shared/lib/seo';

const url = absoluteUrl('/heroes');

export const Route = createFileRoute('/heroes/')({
	loader: () => fetchHeroes({ playableOnly: false }).catch(() => []),
	head: () => ({
		meta: seo({
			title: 'Герои',
			description:
				'Каталог героев Sylvenarr: Origins — роли, характеристики, способности и карточки классов для арены.',
			url,
		}),
		links: [{ rel: 'canonical', href: url }],
		scripts: [
			breadcrumbJsonLd([
				{ name: 'Главная', url: absoluteUrl('/') },
				{ name: 'Герои', url },
			]),
		],
	}),
	component: HeroesPage,
});
