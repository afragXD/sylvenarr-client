import { createFileRoute } from '@tanstack/react-router';

import { TournamentsPage } from '@/pages/Tournaments';
import { absoluteUrl } from '@/shared/constants';
import { seo } from '@/shared/lib/seo';

export const Route = createFileRoute('/tournaments/')({
	head: () => ({
		meta: seo({
			title: 'Турниры',
			description:
				'Открытые и закрытые турниры Сильвенарр, расписание раундов, сетка и прямые трансляции.',
			url: absoluteUrl('/tournaments'),
		}),
		links: [{ rel: 'canonical', href: absoluteUrl('/tournaments') }],
	}),
	component: TournamentsPage,
});
