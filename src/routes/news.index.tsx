import { createFileRoute } from '@tanstack/react-router';

import { fetchNewsList } from '@/entities/news';
import { NewsListPage } from '@/pages/News';
import { absoluteUrl } from '@/shared/constants';
import { breadcrumbJsonLd, seo } from '@/shared/lib/seo';

const url = absoluteUrl('/news');

export const Route = createFileRoute('/news/')({
	loader: () => fetchNewsList({ limit: 9 }).catch(() => ({ items: [], nextCursor: null })),
	head: () => ({
		meta: seo({
			title: 'Новости',
			description: 'Вестник Сильвенарра: обновления игры, баланс героев и анонсы.',
			url,
		}),
		links: [{ rel: 'canonical', href: url }],
		scripts: [
			breadcrumbJsonLd([
				{ name: 'Главная', url: absoluteUrl('/') },
				{ name: 'Новости', url },
			]),
		],
	}),
	component: NewsListPage,
});
