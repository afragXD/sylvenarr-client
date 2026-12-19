import { createFileRoute } from '@tanstack/react-router';

import { AdminTournamentCreatePage } from '@/pages/AdminTournaments';

export const Route = createFileRoute('/admin/tournaments/new')({
	component: AdminTournamentCreatePage,
});
