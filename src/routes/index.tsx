import { createFileRoute } from '@tanstack/react-router';

import { fetchFavoriteHeroes, fetchHeroes } from '@/entities/hero';
import { fetchNewsList } from '@/entities/news';
import { fetchRating } from '@/entities/rating';
import { HomePage } from '@/pages/Home';
import { FAQ_ITEMS, faqAnswerPlain } from '@/pages/Home/model/faq';
import { APP_DESCRIPTION, absoluteUrl } from '@/shared/constants';
import { seo } from '@/shared/lib/seo';

const homeUrl = absoluteUrl('/');

const faqJsonLd = {
	type: 'application/ld+json' as const,
	children: JSON.stringify({
		'@context': 'https://schema.org',
		'@type': 'FAQPage',
		mainEntity: FAQ_ITEMS.map((item) => ({
			'@type': 'Question',
			name: item.question,
			acceptedAnswer: {
				'@type': 'Answer',
				text: faqAnswerPlain(item.answer),
			},
		})),
	}),
};

export const Route = createFileRoute('/')({
	loader: async () => {
		const [heroesRes, newsRes, ratingRes, popularRes] = await Promise.allSettled([
			fetchHeroes(),
			fetchNewsList({ limit: 4 }),
			fetchRating(),
			fetchFavoriteHeroes(4),
		]);
		return {
			heroes: heroesRes.status === 'fulfilled' ? heroesRes.value : [],
			news: newsRes.status === 'fulfilled' ? newsRes.value.items : [],
			leaders: ratingRes.status === 'fulfilled' ? ratingRes.value.slice(0, 7) : [],
			popularHeroes: popularRes.status === 'fulfilled' ? popularRes.value.slice(0, 4) : [],
		};
	},
	head: () => ({
		meta: seo({
			title: 'Sylvenarr: Origins — Пошаговая тактическая PvP-арена в браузере',
			description: APP_DESCRIPTION,
			url: homeUrl,
		}),
		links: [
			{ rel: 'canonical', href: homeUrl },
			{
				rel: 'preload',
				as: 'image',
				href: '/scenes/larian-colosseum.webp',
				fetchPriority: 'high',
			},
		],
		scripts: [faqJsonLd],
	}),
	component: HomePage,
});
