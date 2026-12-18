import { createFileRoute } from '@tanstack/react-router';

import { fetchRating } from '@/entities/rating';
import { RatingPage } from '@/pages/Rating';
import { absoluteUrl } from '@/shared/constants';
import { breadcrumbJsonLd, seo } from '@/shared/lib/seo';

const url = absoluteUrl('/rating');

export const Route = createFileRoute('/rating')({
	loader: () => fetchRating().catch(() => []),
	head: () => ({
		meta: seo({
			title: 'Зал славы',
			description: 'Зал славы Sylvenarr: Origins — лучшие игроки арены и их очки рейтинга.',
			url,
		}),
		links: [{ rel: 'canonical', href: url }],
		scripts: [
			breadcrumbJsonLd([
				{ name: 'Главная', url: absoluteUrl('/') },
				{ name: 'Зал славы', url },
			]),
		],
	}),
	component: RatingPage,
});
