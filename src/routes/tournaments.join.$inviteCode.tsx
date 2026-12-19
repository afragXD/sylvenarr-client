import { createFileRoute } from '@tanstack/react-router';

import { TournamentJoinByCodePage } from '@/pages/Tournaments';
import { seo } from '@/shared/lib/seo';

export const Route = createFileRoute('/tournaments/join/$inviteCode')({
	ssr: false,
	head: () => ({
		meta: seo({
			title: 'Приглашение в турнир',
			noIndex: true,
		}),
	}),
	component: TournamentJoinByCodePage,
});
