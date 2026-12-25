import { useEffect, useRef } from 'react';

import { API_BASE_URL } from '@/shared/constants';

export type SendWsJsonFn = (frame: Record<string, unknown>) => boolean;

export type ManagedWebSocketOptions = {
	readonly url: string;
	readonly pingIntervalMs?: number;
	readonly initialRetryMs?: number;
	readonly maxRetryMs?: number;
	readonly onOpen?: (sendJson: SendWsJsonFn) => void;
	readonly onMessage: (payload: Record<string, unknown>) => void;
	readonly onUnexpectedClose?: () => void;
	readonly createSocket?: (url: string) => WebSocket;
	readonly setIntervalFn?: (fn: () => void, ms: number) => number;
	readonly clearIntervalFn?: (id: number) => void;
	readonly setTimeoutFn?: (fn: () => void, ms: number) => number;
	readonly clearTimeoutFn?: (id: number) => void;
};

export type ManagedWebSocketHandle = {
	readonly sendJson: SendWsJsonFn;
	readonly dispose: () => void;
};

const WS_READY_STATE_OPEN = 1;

/**
 * Строит `ws://` или `wss://` URL к API из `API_BASE_URL` и относительного пути.
 */
export function buildApiWsUrl(path: string, baseUrl: string = API_BASE_URL): string {
	const normalizedBase = baseUrl.replace(/\/+$/, '').replace(/^http/i, 'ws');
	const normalizedPath = path.startsWith('/') ? path : `/${path}`;
	return `${normalizedBase}${normalizedPath}`;
}

/**
 * Вычисляет задержку экспоненциального реконнекта с верхним потолком.
 */
export function computeWsReconnectDelay(
	attempt: number,
	initialRetryMs = 1000,
	maxRetryMs = 8000,
): number {
	return Math.min(maxRetryMs, initialRetryMs * 2 ** Math.max(0, attempt));
}

/**
 * Чистый контроллер жизненного цикла WebSocket с ping-таймером и экспоненциальным реконнектом.
 */
export function connectManagedWebSocket(options: ManagedWebSocketOptions): ManagedWebSocketHandle {
	const {
		url,
		pingIntervalMs = 20_000,
		initialRetryMs = 1000,
		maxRetryMs = 8000,
		onOpen,
		onMessage,
		onUnexpectedClose,
		createSocket = (targetUrl) => new WebSocket(targetUrl),
		setIntervalFn = (fn, ms) => window.setInterval(fn, ms),
		clearIntervalFn = (id) => window.clearInterval(id),
		setTimeoutFn = (fn, ms) => window.setTimeout(fn, ms),
		clearTimeoutFn = (id) => window.clearTimeout(id),
	} = options;

	let closed = false;
	let socket: WebSocket | null = null;
	let attempt = 0;
	let generation = 0;
	let pingTimer = 0;
	let reconnectTimer = 0;

	const sendJson: SendWsJsonFn = (frame) => {
		if (!socket || socket.readyState !== WS_READY_STATE_OPEN) {
			return false;
		}
		socket.send(JSON.stringify(frame));
		return true;
	};

	const connect = () => {
		const mine = ++generation;
		const currentSocket = createSocket(url);
		socket = currentSocket;

		currentSocket.addEventListener('open', () => {
			if (closed || mine !== generation) {
				return;
			}
			attempt = 0;
			onOpen?.(sendJson);
			clearIntervalFn(pingTimer);
			pingTimer = setIntervalFn(() => {
				sendJson({ type: 'ping' });
			}, pingIntervalMs);
		});

		currentSocket.addEventListener('message', (event) => {
			if (closed || mine !== generation) {
				return;
			}
			try {
				const parsed: unknown = JSON.parse(String(event.data));
				if (typeof parsed === 'object' && parsed !== null) {
					onMessage(parsed as Record<string, unknown>);
				}
			} catch {
				/* игнорируем некорректные кадры */
			}
		});

		currentSocket.addEventListener('close', () => {
			clearIntervalFn(pingTimer);
			if (socket === currentSocket) {
				socket = null;
			}
			if (closed || mine !== generation) {
				return;
			}
			onUnexpectedClose?.();
			const delay = computeWsReconnectDelay(attempt, initialRetryMs, maxRetryMs);
			attempt += 1;
			reconnectTimer = setTimeoutFn(connect, delay);
		});
	};

	connect();

	return {
		sendJson,
		dispose: () => {
			closed = true;
			clearIntervalFn(pingTimer);
			clearTimeoutFn(reconnectTimer);
			const active = socket;
			socket = null;
			active?.close();
		},
	};
}

export type UseReconnectingWebSocketOptions = {
	readonly url: string | null;
	readonly enabled?: boolean;
	readonly pingIntervalMs?: number;
	readonly initialRetryMs?: number;
	readonly maxRetryMs?: number;
	readonly onOpen?: (sendJson: SendWsJsonFn) => void;
	readonly onMessage: (payload: Record<string, unknown>) => void;
	readonly onUnexpectedClose?: () => void;
};

/**
 * React-хук управляемого WebSocket-соединения с авто-пингом и реконнектом.
 */
export function useReconnectingWebSocket(options: UseReconnectingWebSocketOptions): {
	readonly sendJson: SendWsJsonFn;
} {
	const {
		url,
		enabled = true,
		pingIntervalMs = 20_000,
		initialRetryMs = 1000,
		maxRetryMs = 8000,
		onOpen,
		onMessage,
		onUnexpectedClose,
	} = options;

	const callbacksRef = useRef({ onOpen, onMessage, onUnexpectedClose });
	callbacksRef.current = { onOpen, onMessage, onUnexpectedClose };
	const handleRef = useRef<ManagedWebSocketHandle | null>(null);

	useEffect(() => {
		if (!enabled || !url) {
			handleRef.current = null;
			return;
		}
		const handle = connectManagedWebSocket({
			url,
			pingIntervalMs,
			initialRetryMs,
			maxRetryMs,
			onOpen: (sendJson) => callbacksRef.current.onOpen?.(sendJson),
			onMessage: (payload) => callbacksRef.current.onMessage(payload),
			onUnexpectedClose: () => callbacksRef.current.onUnexpectedClose?.(),
		});
		handleRef.current = handle;
		return () => {
			if (handleRef.current === handle) {
				handleRef.current = null;
			}
			handle.dispose();
		};
	}, [url, enabled, pingIntervalMs, initialRetryMs, maxRetryMs]);

	const sendJson: SendWsJsonFn = (frame) => handleRef.current?.sendJson(frame) ?? false;

	return { sendJson };
}
