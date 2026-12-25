# Sylvenarr design (pen.dev)

Source of truth for visual tokens and screen frames: [`sylvenarr.pen`](./sylvenarr.pen).

## Sync with code («Золото, Пергамент и Алая Печать» — Larian / BG3)

| pen.dev / Design token | Code |
|------------------|------|
| `color.brass` | Mantine `brand` / `#C89B4B` (`#F0D28A` bright gold) in `src/app/providers/theme.ts` |
| `color.crimson` | Mantine `crimson` / `#9E1F24` (алая сургучная печать — главные CTA и знамёна) |
| `color.accent` | Mantine `accent` / `#A45D18` (кованая медь и янтарь — боевые слоты и навыки) |
| `color.moss` | Mantine `moss` / `#4E9E68` (изумруд жизни — победы, исцеление, прирост рейтинга) |
| `color.bg` / `surface` / `parchment` | `#080706` / `#1B1613` / `#F2E6CE` (`theme.other` & `src/app/styles/brand.css` `--app-*` vars) |
| `font.display` | `Cormorant SC` (`src/shared/ui/AppFonts/AppFonts.tsx`) |
| `font.headings` | `Cormorant Garamond` (`lining-nums`) |
| `font.body` | `Onest` |
| `font.mono` | `JetBrains Mono` |

Dark-first CRPG (*Baldur's Gate 3* / Larian): forced dark color scheme (`#080706` уголь, `#1B1613` кожа, `#F2E6CE` костяной пергамент), векторная филигрань `FiligreeDivider` / `FiligreePlaque` / `HeraldicBanner`, сургучно-золотые `OrnateButton` и полотна `public/scenes/larian-*.webp`.

## Workflow

1. Open `sylvenarr.pen` in pen.dev or edit tokens in `src/app/providers/theme.ts` and `src/app/styles/brand.css`.
2. Keep original hero portraits, full-body character art, and item icons intact (never alter canonical game sprites).
3. Keep this folder next to `src/` so Design ↔ Code stays in one workspace.
