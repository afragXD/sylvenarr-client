import { type CSSVariablesResolver, createTheme, type MantineColorsTuple } from '@mantine/core';

/** Чеканное золото Larian (primary / brand) */
const brand: MantineColorsTuple = [
	'#fcf6e8',
	'#f5e7c8',
	'#ebd39e',
	'#dfbd74',
	'#d4ab58',
	'#cc9f4c',
	'#C89B4B',
	'#a87f36',
	'#836126',
	'#583f15',
];

/** Кованая медь и тёмный янтарь — боевые слоты, навыки и ремесло (accent) */
const accent: MantineColorsTuple = [
	'#fdf4e7',
	'#f7e4c8',
	'#ecc795',
	'#dea45f',
	'#cf8739',
	'#bc7124',
	'#A45D18',
	'#854810',
	'#653409',
	'#442104',
];

/** Изумруд жизни — победы, исцеление, прирост рейтинга (moss) */
const moss: MantineColorsTuple = [
	'#ecf8f0',
	'#d1eedb',
	'#a3dcb7',
	'#74c792',
	'#59b278',
	'#4E9E68',
	'#3d8354',
	'#2e6741',
	'#204a2e',
	'#122d1b',
];

/** Алая сургучная печать — главные действия, знамёна и опасность (crimson) */
const crimson: MantineColorsTuple = [
	'#fdedee',
	'#f8d0d2',
	'#eea1a5',
	'#e16f75',
	'#cf434a',
	'#b82b32',
	'#9E1F24',
	'#7e171b',
	'#5e1013',
	'#3d090b',
];

/** Тёплый уголь, тёсаный камень и выделанная кожа (dark) */
const dark: MantineColorsTuple = [
	'#F2E6CE',
	'#D6C6AA',
	'#A5957D',
	'#746653',
	'#4A3F33',
	'#332A22',
	'#251E18',
	'#1B1613',
	'#120F0D',
	'#080706',
];

const DISPLAY_FONT = '"Cormorant SC", "Cormorant Garamond", "Georgia", serif';
const SERIF_FONT = '"Cormorant Garamond", "Georgia", serif';
const SANS_FONT = '"Onest", system-ui, -apple-system, sans-serif';
const MONO_FONT = '"JetBrains Mono", ui-monospace, monospace';

export const theme = createTheme({
	primaryColor: 'brand',
	primaryShade: { light: 6, dark: 6 },
	autoContrast: true,
	luminanceThreshold: 0.34,
	black: '#080706',
	white: '#F2E6CE',
	colors: {
		brand,
		accent,
		moss,
		crimson,
		dark,
	},
	fontFamily: SANS_FONT,
	fontFamilyMonospace: MONO_FONT,
	headings: {
		fontFamily: DISPLAY_FONT,
		fontWeight: '600',
		sizes: {
			h1: { fontSize: 'clamp(2.45rem, 4.8vw, 4.1rem)', lineHeight: '1.04' },
			h2: { fontSize: 'clamp(1.9rem, 3.5vw, 2.95rem)', lineHeight: '1.08' },
			h3: { fontSize: 'clamp(1.35rem, 2.2vw, 1.8rem)', lineHeight: '1.16' },
			h4: { fontSize: '1.2rem', lineHeight: '1.24' },
		},
	},
	defaultRadius: 'xs',
	radius: {
		xs: '2px',
		sm: '4px',
		md: '6px',
		lg: '10px',
		xl: '16px',
	},
	other: {
		appBg: '#080706',
		appSurface: '#120F0D',
		appSurfaceMuted: '#1B1613',
		appSurfaceElevated: '#251E18',
		appGlass: 'rgba(18, 15, 13, 0.84)',
		appText: '#F2E6CE',
		appTextMuted: '#A5957D',
		appBorder: 'rgba(200, 155, 75, 0.24)',
		electrum: '#C89B4B',
		electrumBright: '#F0D28A',
		aether: '#D9A85B',
		aetherDeep: '#2A1D12',
		crimson: '#C42B32',
		verdant: '#4E9E68',
		/* Семантические токены во всех слайсах */
		brass: '#C89B4B',
		copper: '#F0D28A',
		enemy: '#C42B32',
		parchment: '#E6D4B2',
		parchmentInk: '#0D0A08',
		wine: '#381315',
		smoke: '#1B1613',
		smokeDeep: '#120F0D',
		matchResultBg: '#0D0A08',
	},
	components: {
		Button: {
			defaultProps: {
				radius: 'xs',
				autoContrast: true,
			},
			styles: {
				root: {
					fontFamily: SANS_FONT,
					fontWeight: 600,
					letterSpacing: '0.015em',
					transition: 'transform 160ms ease, box-shadow 180ms ease, background-color 160ms ease',
				},
			},
		},
		TextInput: {
			defaultProps: {
				radius: 'xs',
			},
			styles: {
				input: {
					backgroundColor: 'rgba(27, 22, 19, 0.88)',
					borderColor: 'rgba(200, 155, 75, 0.24)',
					color: '#F2E6CE',
				},
				label: {
					fontWeight: 500,
					color: '#D6C6AA',
					marginBottom: '0.3rem',
				},
			},
		},
		PasswordInput: {
			defaultProps: {
				radius: 'xs',
			},
			styles: {
				input: {
					backgroundColor: 'rgba(27, 22, 19, 0.88)',
					borderColor: 'rgba(200, 155, 75, 0.24)',
					color: '#F2E6CE',
				},
				label: {
					fontWeight: 500,
					color: '#D6C6AA',
					marginBottom: '0.3rem',
				},
			},
		},
		Select: {
			defaultProps: {
				radius: 'xs',
			},
			styles: {
				input: {
					backgroundColor: 'rgba(27, 22, 19, 0.88)',
					borderColor: 'rgba(200, 155, 75, 0.24)',
					color: '#F2E6CE',
				},
				dropdown: {
					backgroundColor: '#15110E',
					borderColor: 'rgba(200, 155, 75, 0.3)',
					backdropFilter: 'blur(16px)',
				},
				label: {
					fontWeight: 500,
					color: '#D6C6AA',
					marginBottom: '0.3rem',
				},
			},
		},
		NumberInput: {
			defaultProps: {
				radius: 'xs',
			},
			styles: {
				input: {
					backgroundColor: 'rgba(27, 22, 19, 0.88)',
					borderColor: 'rgba(200, 155, 75, 0.24)',
					color: '#F2E6CE',
					fontVariantNumeric: 'tabular-nums',
				},
				label: {
					fontWeight: 500,
					color: '#D6C6AA',
					marginBottom: '0.3rem',
				},
			},
		},
		Textarea: {
			defaultProps: {
				radius: 'xs',
			},
			styles: {
				input: {
					backgroundColor: 'rgba(27, 22, 19, 0.88)',
					borderColor: 'rgba(200, 155, 75, 0.24)',
					color: '#F2E6CE',
				},
				label: {
					fontWeight: 500,
					color: '#D6C6AA',
					marginBottom: '0.3rem',
				},
			},
		},
		MultiSelect: {
			defaultProps: {
				radius: 'xs',
			},
			styles: {
				input: {
					backgroundColor: 'rgba(27, 22, 19, 0.88)',
					borderColor: 'rgba(200, 155, 75, 0.24)',
					color: '#F2E6CE',
				},
				dropdown: {
					backgroundColor: '#15110E',
					borderColor: 'rgba(200, 155, 75, 0.3)',
					backdropFilter: 'blur(16px)',
				},
				pill: {
					backgroundColor: 'rgba(200, 155, 75, 0.16)',
					border: '1px solid rgba(200, 155, 75, 0.35)',
					color: '#F2E6CE',
				},
				label: {
					fontWeight: 500,
					color: '#D6C6AA',
					marginBottom: '0.3rem',
				},
			},
		},
		SegmentedControl: {
			defaultProps: {
				radius: 'xs',
			},
			styles: {
				root: {
					backgroundColor: '#120E0B',
					border: '1px solid rgba(200, 155, 75, 0.26)',
					padding: '3px',
				},
				indicator: {
					background: 'linear-gradient(180deg, #5d1519 0%, #380c0f 100%)',
					border: '1px solid rgba(240, 210, 138, 0.48)',
					boxShadow: '0 4px 12px rgba(0, 0, 0, 0.45)',
				},
				label: {
					fontFamily: SANS_FONT,
					fontWeight: 500,
					color: '#C7B79C',
				},
			},
		},
		Switch: {
			defaultProps: {
				color: 'crimson',
			},
			styles: {
				track: {
					cursor: 'pointer',
				},
				label: {
					fontWeight: 500,
					color: '#F2E6CE',
					cursor: 'pointer',
				},
				description: {
					color: '#A5957D',
				},
			},
		},
		Tabs: {
			styles: {
				list: {
					borderColor: 'rgba(200, 155, 75, 0.26)',
				},
				tab: {
					fontFamily: DISPLAY_FONT,
					fontSize: '0.98rem',
					fontWeight: 600,
					letterSpacing: '0.04em',
					padding: '0.62rem 1rem',
				},
			},
		},
		Table: {
			defaultProps: {
				borderColor: 'rgba(200, 155, 75, 0.22)',
				stripedColor: 'rgba(200, 155, 75, 0.04)',
				highlightOnHoverColor: 'rgba(200, 155, 75, 0.08)',
				verticalSpacing: 'sm',
				horizontalSpacing: 'md',
			},
			styles: {
				th: {
					fontFamily: DISPLAY_FONT,
					fontSize: '0.84rem',
					fontWeight: 600,
					letterSpacing: '0.06em',
					textTransform: 'uppercase',
					color: '#D6C6AA',
				},
			},
		},
		ActionIcon: {
			defaultProps: {
				radius: 'xs',
				autoContrast: true,
			},
		},
		Modal: {
			defaultProps: {
				radius: 'xs',
				overlayProps: {
					backgroundOpacity: 0.78,
					blur: 8,
				},
			},
			styles: {
				content: {
					backgroundColor: '#15110E',
					border: '1px solid rgba(200, 155, 75, 0.32)',
					boxShadow: '0 28px 80px rgba(0, 0, 0, 0.82)',
				},
				header: {
					backgroundColor: 'transparent',
				},
			},
		},
		Menu: {
			defaultProps: {
				radius: 'xs',
			},
			styles: {
				dropdown: {
					backgroundColor: 'rgba(20, 16, 13, 0.96)',
					borderColor: 'rgba(200, 155, 75, 0.32)',
					backdropFilter: 'blur(18px)',
					boxShadow: '0 22px 54px rgba(0, 0, 0, 0.78)',
				},
			},
		},
		Tooltip: {
			defaultProps: {
				radius: 'xs',
			},
			styles: {
				tooltip: {
					backgroundColor: '#1C1612',
					color: '#F2E6CE',
					border: '1px solid rgba(200, 155, 75, 0.36)',
					boxShadow: '0 14px 36px rgba(0, 0, 0, 0.7)',
				},
			},
		},
	},
});

export const cssVariablesResolver: CSSVariablesResolver = (theme) => ({
	variables: {
		/* Новая палитра Larian (Baldur's Gate 3): Золото, Пергамент и Алая Печать */
		'--bg-abyss': '#080706',
		'--bg-stone': '#120F0D',
		'--bg-leather': '#1B1613',
		'--bg-parchment-dark': '#251E18',
		'--text-vellum': '#F2E6CE',
		'--text-sand': '#C7B79C',
		'--text-ash': '#8D7E68',
		'--gold-bright': '#F0D28A',
		'--gold-brass': '#C89B4B',
		'--gold-bronze': '#6B4E24',
		'--crimson-seal': '#9E1F24',
		'--crimson-bright': '#C42B32',
		'--emerald-life': '#4E9E68',
		'--amethyst-weave': '#B87333',
		'--font-display': DISPLAY_FONT,
		'--font-serif': SERIF_FONT,
		'--font-sans': SANS_FONT,
		'--font-mono': MONO_FONT,
		/* Обратная совместимость существующих токенов на внутренних страницах */
		'--void-obsidian': theme.other.appBg,
		'--basalt-surface': theme.other.appSurface,
		'--steel-elevated': theme.other.appSurfaceMuted,
		'--steel-high': theme.other.appSurfaceElevated,
		'--obsidian-glass': theme.other.appGlass,
		'--electrum': theme.other.electrum,
		'--electrum-bright': theme.other.electrumBright,
		'--aether-cyan': theme.other.electrum,
		'--aether-deep': theme.other.aetherDeep,
		'--crimson-vow': theme.other.crimson,
		'--verdant-sigil': theme.other.verdant,
		'--ivory-ash': theme.other.appText,
		'--slate-mist': theme.other.appTextMuted,
		'--brass': theme.other.brass,
		'--copper': theme.other.copper,
		'--enemy': theme.other.enemy,
		'--match-result-bg': theme.other.matchResultBg,
		'--parchment': theme.other.parchment,
		'--parchment-ink': theme.other.parchmentInk,
		'--wine': theme.other.wine,
		'--smoke': theme.other.smoke,
		'--smoke-deep': theme.other.smokeDeep,
		'--page-inline': 'clamp(1.25rem, 4vw, 4rem)',
		'--page-max': '92rem',
		'--motion-fast': '180ms',
		'--motion-reveal': '720ms',
		'--motion-stagger': '85ms',
		'--ease-out-soft': 'cubic-bezier(0.16, 1, 0.3, 1)',
	},
	light: {
		'--mantine-color-body': theme.other.appBg,
		'--mantine-color-text': theme.other.appText,
		'--mantine-color-placeholder': 'rgba(165, 149, 125, 0.7)',
		'--app-surface': theme.other.appSurface,
		'--app-surface-muted': theme.other.appSurfaceMuted,
		'--app-text': theme.other.appText,
		'--app-text-muted': theme.other.appTextMuted,
		'--app-border': theme.other.appBorder,
	},
	dark: {
		'--mantine-color-body': theme.other.appBg,
		'--mantine-color-text': theme.other.appText,
		'--mantine-color-placeholder': 'rgba(165, 149, 125, 0.7)',
		'--app-surface': theme.other.appSurface,
		'--app-surface-muted': theme.other.appSurfaceMuted,
		'--app-text': theme.other.appText,
		'--app-text-muted': theme.other.appTextMuted,
		'--app-border': theme.other.appBorder,
	},
});
