import { createFileRoute } from '@tanstack/react-router';

import { NewsListPage } from '@/pages/News';
import { absoluteUrl } from '@/shared/constants';
import { seo } from '@/shared/lib/seo';

const url = absoluteUrl('/news');

export const Route = createFileRoute('/news/')({
	head: () => ({
		meta: seo({
			title: 'Новости',
			description: 'Вестник Сильвенарра: обновления игры, баланс героев и анонсы.',
			url,
		}),
		links: [{ rel: 'canonical', href: url }],
	}),
	component: NewsListPage,
});
