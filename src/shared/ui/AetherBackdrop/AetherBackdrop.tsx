import { useRouterState } from '@tanstack/react-router';
import { useEffect, useRef } from 'react';

import classes from './AetherBackdrop.module.css';

type EmberParticle = {
	x: number;
	y: number;
	r: number;
	vy: number;
	vx: number;
	phase: number;
	speed: number;
	alpha: number;
	hue: number;
};

const EMBER_COUNT = 38;

/**
 * Живой холст «Пламя жаровен и золотой пепел» в эстетике Baldur's Gate 3:
 * мягкие парящие искры и тёплый отсвет факела за курсором.
 * Автоматически ставится на паузу в боевой комнате и при prefers-reduced-motion.
 */
export const AetherBackdrop = () => {
	const canvasRef = useRef<HTMLCanvasElement | null>(null);
	const pathname = useRouterState({ select: (state) => state.location.pathname });
	const pausedInMatch = /^\/lobby\/[^/]+/.test(pathname);

	useEffect(() => {
		if (pausedInMatch || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			return;
		}
		const canvas = canvasRef.current;
		if (!canvas) {
			return;
		}
		const ctx = canvas.getContext('2d');
		if (!ctx) {
			return;
		}

		let w = window.innerWidth;
		let h = window.innerHeight;
		let targetX = w * 0.55;
		let targetY = h * 0.45;
		let currX = targetX;
		let currY = targetY;
		let rafId = 0;

		const resize = () => {
			const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
			w = Math.max(320, window.innerWidth);
			h = Math.max(240, window.innerHeight);
			canvas.width = Math.floor(w * dpr);
			canvas.height = Math.floor(h * dpr);
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		};

		const createEmber = (initial = false): EmberParticle => ({
			x: Math.random() * w,
			y: initial ? Math.random() * h : h + 12 + Math.random() * 40,
			r: 0.7 + Math.random() * 1.85,
			vy: -(0.18 + Math.random() * 0.46),
			vx: (Math.random() - 0.5) * 0.22,
			phase: Math.random() * Math.PI * 2,
			speed: 0.008 + Math.random() * 0.016,
			alpha: 0.16 + Math.random() * 0.44,
			hue: 26 + Math.random() * 18,
		});

		resize();
		const embers: EmberParticle[] = Array.from({ length: EMBER_COUNT }, () => createEmber(true));

		const handlePointer = (event: PointerEvent) => {
			targetX = event.clientX;
			targetY = event.clientY;
		};

		const render = () => {
			if (document.hidden) {
				rafId = 0;
				return;
			}
			currX += (targetX - currX) * 0.035;
			currY += (targetY - currY) * 0.035;

			ctx.clearRect(0, 0, w, h);

			// Мягкий факельный ореол за курсором
			const torch = ctx.createRadialGradient(currX, currY, 0, currX, currY, Math.max(w, h) * 0.34);
			torch.addColorStop(0, 'rgba(200, 145, 65, 0.055)');
			torch.addColorStop(0.45, 'rgba(158, 31, 36, 0.024)');
			torch.addColorStop(1, 'rgba(8, 7, 6, 0)');
			ctx.fillStyle = torch;
			ctx.fillRect(0, 0, w, h);

			for (let i = 0; i < embers.length; i++) {
				const p = embers[i];
				p.phase += p.speed;
				p.x += p.vx + Math.sin(p.phase) * 0.22;
				p.y += p.vy;

				if (p.y < -16 || p.x < -24 || p.x > w + 24) {
					embers[i] = createEmber(false);
					continue;
				}

				const flicker = 0.72 + Math.sin(p.phase * 2.4) * 0.28;
				const a = p.alpha * flicker;

				const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4.2);
				glow.addColorStop(0, `hsla(${p.hue + 10}, 92%, 76%, ${a})`);
				glow.addColorStop(0.4, `hsla(${p.hue}, 86%, 54%, ${a * 0.45})`);
				glow.addColorStop(1, 'rgba(200, 120, 40, 0)');

				ctx.fillStyle = glow;
				ctx.beginPath();
				ctx.arc(p.x, p.y, p.r * 4.2, 0, Math.PI * 2);
				ctx.fill();
			}

			rafId = window.requestAnimationFrame(render);
		};

		const handleVisibility = () => {
			if (!document.hidden && rafId === 0) {
				rafId = window.requestAnimationFrame(render);
			}
		};

		window.addEventListener('resize', resize, { passive: true });
		window.addEventListener('pointermove', handlePointer, { passive: true });
		document.addEventListener('visibilitychange', handleVisibility);
		rafId = window.requestAnimationFrame(render);

		return () => {
			if (rafId) {
				window.cancelAnimationFrame(rafId);
			}
			window.removeEventListener('resize', resize);
			window.removeEventListener('pointermove', handlePointer);
			document.removeEventListener('visibilitychange', handleVisibility);
		};
	}, [pausedInMatch]);

	return (
		<div className={classes.root} aria-hidden>
			<canvas ref={canvasRef} className={classes.canvas} />
			<div className={classes.grain} />
		</div>
	);
};
