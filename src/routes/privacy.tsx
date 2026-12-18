import { createFileRoute } from '@tanstack/react-router';

import { PrivacyPage } from '@/pages/Privacy';
import { absoluteUrl } from '@/shared/constants';
import { breadcrumbJsonLd, seo } from '@/shared/lib/seo';

const url = absoluteUrl('/privacy');

export const Route = createFileRoute('/privacy')({
	head: () => ({
		meta: seo({
			title: 'Конфиденциальность',
			description:
				'Политика конфиденциальности Sylvenarr: какие данные обрабатываются и как используются cookie.',
			url,
		}),
		links: [{ rel: 'canonical', href: url }],
		scripts: [
			breadcrumbJsonLd([
				{ name: 'Главная', url: absoluteUrl('/') },
				{ name: 'Конфиденциальность', url },
			]),
		],
	}),
	component: PrivacyPage,
});
