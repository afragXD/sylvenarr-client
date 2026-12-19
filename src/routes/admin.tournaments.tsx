import { createFileRoute, Outlet } from '@tanstack/react-router';

import { requireAdmin } from '@/shared/lib/requireAdmin';
import { seo } from '@/shared/lib/seo';

export const Route = createFileRoute('/admin/tournaments')({
	ssr: false,
	beforeLoad: requireAdmin,
	head: () => ({
		meta: seo({
			title: 'Управление турнирами',
			noIndex: true,
		}),
	}),
	component: () => <Outlet />,
});
