import { createFileRoute } from '@tanstack/react-router';

import { fetchPerks } from '@/entities/item';
import { PerksCodexPage } from '@/pages/PerksCodex';
import { absoluteUrl } from '@/shared/constants';
import { breadcrumbJsonLd, seo } from '@/shared/lib/seo';

const url = absoluteUrl('/heroes/perks');

export const Route = createFileRoute('/heroes/perks')({
	loader: () => fetchPerks().catch(() => []),
	head: () => ({
		meta: seo({
			title: 'Особые навыки',
			description:
				'Особые навыки героев Sylvenarr: Origins — боевые усиления и владение видами снаряжения.',
			url,
		}),
		links: [{ rel: 'canonical', href: url }],
		scripts: [
			breadcrumbJsonLd([
				{ name: 'Главная', url: absoluteUrl('/') },
				{ name: 'Герои', url: absoluteUrl('/heroes') },
				{ name: 'Особые навыки', url },
			]),
		],
	}),
	component: PerksCodexPage,
});
