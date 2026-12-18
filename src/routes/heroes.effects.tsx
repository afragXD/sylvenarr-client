import { createFileRoute } from '@tanstack/react-router';

import { EffectsCodexPage } from '@/pages/EffectsCodex';
import { absoluteUrl } from '@/shared/constants';
import { breadcrumbJsonLd, seo } from '@/shared/lib/seo';

const url = absoluteUrl('/heroes/effects');

export const Route = createFileRoute('/heroes/effects')({
	head: () => ({
		meta: seo({
			title: 'Боевые состояния',
			description:
				'Справочник боевых состояний Sylvenarr: Origins — благословения, обереги, проклятия и стихии.',
			url,
		}),
		links: [{ rel: 'canonical', href: url }],
		scripts: [
			breadcrumbJsonLd([
				{ name: 'Главная', url: absoluteUrl('/') },
				{ name: 'Герои', url: absoluteUrl('/heroes') },
				{ name: 'Боевые состояния', url },
			]),
		],
	}),
	component: EffectsCodexPage,
});
