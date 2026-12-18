import { createFileRoute } from '@tanstack/react-router';

import { ProfileDossierPage } from '@/pages/Profile';
import { absoluteUrl } from '@/shared/constants';
import { seo } from '@/shared/lib/seo/seo';

export const Route = createFileRoute('/profile/dossier')({
	head: () => ({
		meta: seo({
			title: 'Любимые герои',
			description: 'Герои, которых вы чаще всего берёте в отряд',
			url: absoluteUrl('/profile/dossier'),
			noIndex: true,
		}),
		links: [{ rel: 'canonical', href: absoluteUrl('/profile/dossier') }],
	}),
	component: ProfileDossierPage,
});
