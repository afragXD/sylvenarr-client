import { useRouterState } from '@tanstack/react-router';
import Lenis from 'lenis';
import { useEffect, useRef } from 'react';

let activeLenis: Lenis | null = null;

/**
 * Программная плавная прокрутка к секции через активный экземпляр Lenis.
 * Гарантированно срабатывает с первого клика даже во время затухающей инерции колеса мыши.
 */
export const smoothScrollToElement = (
	targetIdOrEl: string | HTMLElement,
	headerOffset = 80,
): void => {
	if (typeof window === 'undefined') {
		return;
	}
	const el =
		typeof targetIdOrEl === 'string'
			? document.getElementById(targetIdOrEl.replace(/^#/, ''))
			: targetIdOrEl;
	if (!el) {
		return;
	}

	const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	const currentY = window.scrollY;
	const targetY = Math.max(0, Math.round(currentY + el.getBoundingClientRect().top - headerOffset));

	if (activeLenis) {
		// Сбрасываем хвост инерции колеса и обновляем лимит высоты документа перед стартом анимации
		activeLenis.reset();
		activeLenis.resize();
		activeLenis.scrollTo(targetY, {
			duration: prefersReduced ? 0 : 0.72,
			immediate: prefersReduced,
			force: true,
		});
		return;
	}

	window.scrollTo({
		top: targetY,
		behavior: prefersReduced ? 'auto' : 'smooth',
	});
};

const isOverlayScrollContainer = (node: HTMLElement): boolean =>
	node.classList.contains('mantine-Popover-dropdown') ||
	node.classList.contains('mantine-Combobox-dropdown') ||
	node.classList.contains('mantine-Select-dropdown') ||
	node.classList.contains('mantine-Modal-content') ||
	node.classList.contains('mantine-Drawer-content');

const isScrollBypassedRoute = (pathname: string): boolean => {
	if (pathname.startsWith('/lobby/') && pathname.length > '/lobby/'.length) {
		return true;
	}
	if (pathname.startsWith('/admin') || pathname.startsWith('/creator')) {
		return true;
	}
	return false;
};

/**
 * Плавный инерционный скролл Lenis для витрин, книги знаний, новостей и Зала славы.
 * Автоматически отключается в комнате матча (@dnd-kit + боевой стол) и при reduced-motion.
 */
export const SmoothScroll = () => {
	const pathname = useRouterState({ select: (state) => state.location.pathname });
	const prevPathRef = useRef<string>(pathname);
	const bypassed = isScrollBypassedRoute(pathname);

	useEffect(() => {
		if (bypassed) {
			activeLenis = null;
			return;
		}
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			activeLenis = null;
			return;
		}

		const lenis = new Lenis({
			autoRaf: true,
			lerp: 0.11,
			smoothWheel: true,
			syncTouch: false,
			wheelMultiplier: 0.95,
			allowNestedScroll: true,
			prevent: isOverlayScrollContainer,
			anchors: {
				offset: -80,
			},
		});
		activeLenis = lenis;

		return () => {
			lenis.destroy();
			if (activeLenis === lenis) {
				activeLenis = null;
			}
		};
	}, [bypassed]);

	useEffect(() => {
		if (prevPathRef.current === pathname) {
			return;
		}
		prevPathRef.current = pathname;
		if (!window.location.hash) {
			if (activeLenis) {
				activeLenis.reset();
				activeLenis.scrollTo(0, { immediate: true, force: true });
			} else {
				window.scrollTo({ top: 0, behavior: 'auto' });
			}
		}
	}, [pathname]);

	return null;
};
