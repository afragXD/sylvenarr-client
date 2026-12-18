import { createFileRoute } from '@tanstack/react-router';

import { ItemsCodexPage } from '@/pages/ItemsCodex';
import { absoluteUrl } from '@/shared/constants';
import { seo } from '@/shared/lib/seo/seo';

export const Route = createFileRoute('/heroes/items')({
	head: () => ({
		meta: seo({
			title: 'Артефакты и снаряжение',
			description:
				'Сокровищница артефактов Sylvenarr: Origins — реликвии, свитки, сферы, редкость и свойства.',
			url: absoluteUrl('/heroes/items'),
		}),
		links: [{ rel: 'canonical', href: absoluteUrl('/heroes/items') }],
	}),
	component: ItemsCodexPage,
});
