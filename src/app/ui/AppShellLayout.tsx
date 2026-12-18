import { AppShell } from '@mantine/core';

import { AetherBackdrop } from '@/shared/ui/AetherBackdrop';
import { CookieNotice } from '@/shared/ui/CookieNotice';
import { SmoothScroll } from '@/shared/ui/SmoothScroll';
import { Footer } from '@/widgets/Footer';
import { Header } from '@/widgets/Header';

import type { AppShellLayoutProps } from '../model/types';

export const AppShellLayout = ({ children }: AppShellLayoutProps) => {
	return (
		<>
			<AetherBackdrop />
			<SmoothScroll />
			<AppShell
				header={{ height: 76, offset: false }}
				padding={0}
				withBorder={false}
				style={{ position: 'relative', zIndex: 1, background: 'transparent' }}
			>
				<AppShell.Header
					withBorder={false}
					style={{
						background: 'transparent',
						overflow: 'visible',
						zIndex: 450,
						viewTransitionName: 'persistent-header',
					}}
				>
					<Header />
				</AppShell.Header>
				<AppShell.Main
					style={{
						background: 'transparent',
					}}
				>
					{children}
				</AppShell.Main>
				<div style={{ paddingBottom: 'var(--cookie-notice-offset, 0px)' }}>
					<Footer />
				</div>
				<CookieNotice />
			</AppShell>
		</>
	);
};
