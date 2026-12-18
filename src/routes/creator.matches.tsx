import { createFileRoute, Outlet } from '@tanstack/react-router';

import { requireCreator } from '@/shared/lib/requireCreator';
import { seo } from '@/shared/lib/seo';

export const Route = createFileRoute('/creator/matches')({
	ssr: false,
	beforeLoad: requireCreator,
	head: () => ({
		meta: seo({
			title: 'Редактор матчей',
			noIndex: true,
		}),
	}),
	component: () => <Outlet />,
});
