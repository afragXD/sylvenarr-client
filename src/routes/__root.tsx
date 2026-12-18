import { ColorSchemeScript, mantineHtmlProps } from '@mantine/core';
import { TanStackDevtools } from '@tanstack/react-devtools';
import { createRootRoute, HeadContent, Scripts } from '@tanstack/react-router';
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools';

import { AppProviders, AppShellLayout } from '@/app';
import '@/app/styles';
import {
	APP_DESCRIPTION,
	absoluteUrl,
	GOOGLE_VERIFICATION,
	SITE_URL,
	STATIC_BASE_URL,
	YANDEX_VERIFICATION,
} from '@/shared/constants';
import { seo, websiteJsonLd } from '@/shared/lib/seo';
import { AppFonts } from '@/shared/ui/AppFonts';

export const Route = createRootRoute({
	head: () => ({
		meta: [
			{ charSet: 'utf-8' },
			{
				name: 'viewport',
				content: 'width=device-width, initial-scale=1',
			},
			{
				name: 'theme-color',
				content: '#0B0A09',
			},
			...(YANDEX_VERIFICATION
				? [{ name: 'yandex-verification', content: YANDEX_VERIFICATION }]
				: []),
			...(GOOGLE_VERIFICATION
				? [{ name: 'google-site-verification', content: GOOGLE_VERIFICATION }]
				: []),
			...seo({
				title: 'Sylvenarr: Origins — Пошаговая тактическая PvP-арена',
				description: APP_DESCRIPTION,
				url: SITE_URL,
			}),
		],
		links: [
			{ rel: 'preconnect', href: STATIC_BASE_URL, crossOrigin: '' },
			{ rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
			{ rel: 'apple-touch-icon', href: '/apple-touch-icon.png', sizes: '180x180' },
			{ rel: 'manifest', href: '/site.webmanifest' },
			{
				rel: 'alternate',
				type: 'application/rss+xml',
				title: 'Вестник Сильвенарра',
				href: absoluteUrl('/rss.xml'),
			},
		],
		scripts: [websiteJsonLd()],
	}),
	shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
	return (
		<html lang="ru" {...mantineHtmlProps}>
			<head>
				<ColorSchemeScript forceColorScheme="dark" />
				<AppFonts />
				<HeadContent />
			</head>
			<body>
				<AppProviders>
					<AppShellLayout>{children}</AppShellLayout>
					{import.meta.env.DEV && import.meta.env.VITE_ENABLE_DEVTOOLS === 'true' ? (
						<TanStackDevtools
							config={{
								position: 'bottom-right',
							}}
							plugins={[
								{
									name: 'Tanstack Router',
									render: <TanStackRouterDevtoolsPanel />,
								},
							]}
						/>
					) : null}
				</AppProviders>
				<Scripts />
			</body>
		</html>
	);
}
