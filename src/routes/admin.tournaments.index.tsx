import { createFileRoute } from '@tanstack/react-router';

import { AdminTournamentsListPage } from '@/pages/AdminTournaments';

export const Route = createFileRoute('/admin/tournaments/')({
	component: AdminTournamentsListPage,
});
