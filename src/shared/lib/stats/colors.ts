/**
 * Цвета результата матча, винрейта и рейтинга ПТС («Obsidian & Aether»).
 */

type Rgb = readonly [number, number, number];

/** Победа (Liquid Electrum Bright) */
export const MATCH_RESULT_WIN = '#F2D99B';
/** Поражение (Crimson Vow) */
export const MATCH_RESULT_LOSS = '#E04F5F';
/** Фон оверлея итога */
export const MATCH_RESULT_OVERLAY_BG = '#080A11';

const WINRATE_LOW: Rgb = [224, 79, 95];
const WINRATE_MID: Rgb = [214, 180, 108];
const WINRATE_HIGH: Rgb = [76, 195, 138];

const lerp = (a: number, b: number, t: number): number => Math.round(a + (b - a) * t);

const lerpRgb = (from: Rgb, to: Rgb, t: number): string => {
	const clamped = Math.min(1, Math.max(0, t));
	return `rgb(${lerp(from[0], to[0], clamped)} ${lerp(from[1], to[1], clamped)} ${lerp(from[2], to[2], clamped)})`;
};

export const getMatchResultColor = (result: 'win' | 'loss' | 'draw'): string | undefined => {
	if (result === 'win') {
		return MATCH_RESULT_WIN;
	}
	if (result === 'loss') {
		return MATCH_RESULT_LOSS;
	}
	return 'var(--app-text-muted)';
};

export const getWinrateColor = (winrate: number): string => {
	const t = Math.min(100, Math.max(0, winrate)) / 100;
	if (t <= 0.5) {
		return lerpRgb(WINRATE_LOW, WINRATE_MID, t / 0.5);
	}
	return lerpRgb(WINRATE_MID, WINRATE_HIGH, (t - 0.5) / 0.5);
};

export const START_PTS = 1500;

export const PTS_ABOVE_START = '#4CC38A';
export const PTS_BELOW_START = '#F07582';

export const getPtsColor = (pts: number): string => {
	if (pts > START_PTS) {
		return PTS_ABOVE_START;
	}
	if (pts < START_PTS) {
		return PTS_BELOW_START;
	}
	return 'var(--app-text-muted)';
};

export const getPtsTitle = (pts: number): string => {
	if (pts > START_PTS) {
		return `Выше стартового уровня ${START_PTS}`;
	}
	if (pts < START_PTS) {
		return `Ниже стартового уровня ${START_PTS}`;
	}
	return `Стартовый уровень ${START_PTS}`;
};
