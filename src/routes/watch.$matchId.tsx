import { createFileRoute } from '@tanstack/react-router';

import { WatchMatchPage } from '@/pages/WatchMatch';
import { seo } from '@/shared/lib/seo';

export const Route = createFileRoute('/watch/$matchId')({
	ssr: false,
	head: () => ({
		meta: seo({
			title: 'Трансляция боя',
			description: 'Наблюдение за поединком Сильвенарр в реальном времени',
			noIndex: true,
		}),
	}),
	component: WatchMatchPage,
});
