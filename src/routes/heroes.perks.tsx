import { createFileRoute } from '@tanstack/react-router';

import { PerksCodexPage } from '@/pages/PerksCodex';
import { absoluteUrl } from '@/shared/constants';
import { seo } from '@/shared/lib/seo/seo';

export const Route = createFileRoute('/heroes/perks')({
	head: () => ({
		meta: seo({
			title: 'Особые навыки',
			description:
				'Особые навыки героев Sylvenarr: Origins — боевые усиления и владение видами снаряжения.',
			url: absoluteUrl('/heroes/perks'),
		}),
		links: [{ rel: 'canonical', href: absoluteUrl('/heroes/perks') }],
	}),
	component: PerksCodexPage,
});
