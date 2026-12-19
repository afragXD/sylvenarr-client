import { createFileRoute } from '@tanstack/react-router';

import { AdminTournamentManagePage } from '@/pages/AdminTournaments';

export const Route = createFileRoute('/admin/tournaments/$id')({
	component: AdminTournamentManagePage,
});
