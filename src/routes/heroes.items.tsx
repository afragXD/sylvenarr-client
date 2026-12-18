import { createFileRoute } from '@tanstack/react-router';

import { fetchItems } from '@/entities/item';
import { ItemsCodexPage } from '@/pages/ItemsCodex';
import { absoluteUrl } from '@/shared/constants';
import { breadcrumbJsonLd, seo } from '@/shared/lib/seo';

const url = absoluteUrl('/heroes/items');

export const Route = createFileRoute('/heroes/items')({
	loader: () => fetchItems().catch(() => []),
	head: () => ({
		meta: seo({
			title: 'Артефакты и снаряжение',
			description:
				'Сокровищница артефактов Sylvenarr: Origins — 115 реликвий, свитков, сфер, редкость и свойства.',
			url,
		}),
		links: [{ rel: 'canonical', href: url }],
		scripts: [
			breadcrumbJsonLd([
				{ name: 'Главная', url: absoluteUrl('/') },
				{ name: 'Герои', url: absoluteUrl('/heroes') },
				{ name: 'Артефакты и снаряжение', url },
			]),
		],
	}),
	component: ItemsCodexPage,
});
