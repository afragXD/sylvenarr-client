import { createFileRoute } from '@tanstack/react-router';

import { TournamentDetailPage } from '@/pages/Tournaments';
import { seo } from '@/shared/lib/seo';

export const Route = createFileRoute('/tournaments/$slug')({
	ssr: false,
	head: () => ({
		meta: seo({
			title: 'Турнир',
			description: 'Турнирная сетка, расписание боёв и регламент состязания.',
		}),
	}),
	component: TournamentDetailPage,
});
