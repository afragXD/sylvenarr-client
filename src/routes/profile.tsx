import { createFileRoute } from '@tanstack/react-router';

import { ProfileShell } from '@/pages/Profile';
import { absoluteUrl } from '@/shared/constants';
import { seo } from '@/shared/lib/seo/seo';

export const Route = createFileRoute('/profile')({
	head: () => ({
		meta: seo({
			title: 'Личный кабинет',
			description: 'Настройки игрока, любимые герои и сохранённые отряды',
			url: absoluteUrl('/profile/settings'),
			noIndex: true,
		}),
		links: [{ rel: 'canonical', href: absoluteUrl('/profile/settings') }],
	}),
	component: ProfileShell,
});
