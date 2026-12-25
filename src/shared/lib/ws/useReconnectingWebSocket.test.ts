import { describe, expect, test } from 'bun:test';

import {
	buildApiWsUrl,
	computeWsReconnectDelay,
	connectManagedWebSocket,
} from './useReconnectingWebSocket';

class FakeSocket {
	static instances: FakeSocket[] = [];
	static OPEN = 1;
	static CLOSED = 3;

	readonly url: string;
	readyState = 0;
	readonly sent: string[] = [];
	private readonly listeners = new Map<string, Set<(ev?: unknown) => void>>();

	constructor(url: string) {
		this.url = url;
		FakeSocket.instances.push(this);
	}

	addEventListener(type: string, handler: (ev?: unknown) => void): void {
		let set = this.listeners.get(type);
		if (!set) {
			set = new Set();
			this.listeners.set(type, set);
		}
		set.add(handler);
	}

	send(payload: string): void {
		this.sent.push(payload);
	}

	close(): void {
		this.readyState = FakeSocket.CLOSED;
		this.emit('close');
	}

	emit(type: string, event?: unknown): void {
		for (const fn of this.listeners.get(type) ?? []) {
			fn(event);
		}
	}
}

describe('useReconnectingWebSocket core controller', () => {
	test('builds ws/wss URLs from http/https base URLs', () => {
		expect(buildApiWsUrl('/matches/ws/123', 'https://api.wormgod.site')).toBe(
			'wss://api.wormgod.site/matches/ws/123',
		);
		expect(buildApiWsUrl('/tournaments/ws/abc', 'http://localhost:4000/')).toBe(
			'ws://localhost:4000/tournaments/ws/abc',
		);
	});

	test('computes capped exponential backoff delays', () => {
		expect(computeWsReconnectDelay(0, 1000, 8000)).toBe(1000);
		expect(computeWsReconnectDelay(1, 1000, 8000)).toBe(2000);
		expect(computeWsReconnectDelay(2, 1000, 8000)).toBe(4000);
		expect(computeWsReconnectDelay(5, 1000, 8000)).toBe(8000);
	});

	test('handles open, JSON message parsing, sendJson, reconnect, and dispose cleanly', () => {
		FakeSocket.instances = [];
		const received: unknown[] = [];
		let unexpectedCloses = 0;
		const scheduledTimers: Array<() => void> = [];

		const handle = connectManagedWebSocket({
			url: 'ws://localhost:4000/matches/ws/m1',
			createSocket: (url) => new FakeSocket(url) as unknown as WebSocket,
			setIntervalFn: () => 101,
			clearIntervalFn: () => {},
			setTimeoutFn: (fn) => {
				scheduledTimers.push(fn);
				return 202;
			},
			clearTimeoutFn: () => {},
			onOpen: (sendJson) => {
				sendJson({ type: 'join' });
			},
			onMessage: (payload) => {
				received.push(payload);
			},
			onUnexpectedClose: () => {
				unexpectedCloses += 1;
			},
		});

		const first = FakeSocket.instances[0];
		if (!first) {
			throw new Error('expected first FakeSocket');
		}
		expect(handle.sendJson({ type: 'action' })).toBe(false);

		first.readyState = FakeSocket.OPEN;
		first.emit('open');
		expect(first.sent).toEqual(['{"type":"join"}']);
		expect(handle.sendJson({ type: 'ping' })).toBe(true);

		first.emit('message', { data: '{"type":"battle:spectators","count":4}' });
		first.emit('message', { data: 'not-valid-json' });
		expect(received).toEqual([{ type: 'battle:spectators', count: 4 }]);

		// Симулируем обрыв соединения -> планирование реконнекта
		first.readyState = FakeSocket.CLOSED;
		first.emit('close');
		expect(unexpectedCloses).toBe(1);
		expect(scheduledTimers.length).toBe(1);

		scheduledTimers[0]?.();
		expect(FakeSocket.instances.length).toBe(2);

		// Dispose закрывает активный сокет без повторного реконнекта
		handle.dispose();
		expect(unexpectedCloses).toBe(1);
		expect(scheduledTimers.length).toBe(1);
	});
});
