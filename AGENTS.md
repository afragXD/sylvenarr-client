# Frontend — Sylvenarr Client

Senior React/TypeScript engineer for `sylvenarr-client`. Follow requirements precisely. Prefer readable, complete code over clever optimizations. No placeholders or TODOs. If unsure — say so.

## Stack

- **Runtime / app:** React 19, TypeScript, Vite 8, TanStack Start, Nitro (`bun`)
- **Routing:** TanStack Router (file-based in `src/routes`)
- **UI:** Mantine 9 (`@mantine/core`, `@mantine/hooks`)
- **State:** Effector (`effector` + `effector-react`); бизнес-логика в `entities/*/model`, в UI — `useUnit`
- **Tables & Forms:** TanStack Table (`@tanstack/react-table`) + рендер через Mantine `Table.*`; TanStack Form + Zod 4
- **DnD & Audio:** `@dnd-kit/*`, `howler` (динамический SSR-safe импорт)
- **Icons:** `lucide-react`
- **Architecture:** Feature-Sliced Design (`app` → `pages` → `widgets` → `features` → `entities` → `shared`)
- **Lint/format:** Biome (`biome.json`)
- **Tests:** `bun test src`

Do **not** use Next.js, Tailwind, Shadcn, Radix, or CSS Modules as the primary styling approach.

## Effector

- Stores/events/effects живут в `entities/<name>/model/` (или `features/<name>/model` для UI-состояния фичи).
- Страницы подписываются через `useUnit`; не дублировать fetch-state в `useState` и не дёргать `fetchCurrentPlayer()` локально, если уже есть общий стор `$player`.
- API-вызовы — `createEffect` поверх `entities/*/api`; связывание через `sample`.
- Feature-таблицы получают `data` пропсом и не импортируют effector-сторы entity напрямую.

## FSD

- Размещай UI в правильном слое; экспортируй только через `index.ts` слайса.
- Имена папок слайсов и shared UI — в `PascalCase` (`Header`, `ThemeToggle`, `Home`).
- Роуты в `src/routes` остаются тонкими: импортируют page/widget, без бизнес-UI инлайн.
- Не импортировать вверх по слоям (например, `shared` не может импортировать `features`).
- Никогда не редактировать сгенерированный `src/routeTree.gen.ts` — запускать `bun run generate-routes`.

## UI (Mantine)

- Предпочитай компоненты и style props Mantine (`m`, `p`, `c`, `bg`, `gap`, …) вместо кастомного CSS.
- Тема и токены — через `createTheme` и CSS-переменные Mantine; основная палитра `brand`, акцент `accent` (тёмное технофэнтези, `forceColorScheme="dark"`).
- Иконки из `lucide-react` размером 18–20px в шапке и действиях.

## Code style

- Функциональные компоненты, типизированные пропсы, ранние возвраты (`early return`).
- Обработчики событий с префиксом `handle*` (`handleClick`, `handleKeyDown`).
- Доступность: осмысленные `aria-label` / `aria-labelledby` на icon-only кнопках, поддержка клавиатуры.
- Паттерны, совместимые с React Compiler: не добавлять лишние `useMemo` / `useCallback`.
- Форматирование и линт через Biome (`bun run lint` / `bun run format`: tabs, indentWidth 2, single quotes в JS/TS, double в JSX).

## Browser UI / E2E проверки

- Для визуальной проверки, smoke и E2E-тестов используй MCP-сервер **`chrome-devtools`** (или встроенный browser subagent).
- Типовой поток: `list_pages` → `navigate_page` / `new_page` → `take_snapshot` → взаимодействия (`click`, `fill`, `fill_form`, `press_key`) → при ошибках `list_console_messages`, `list_network_requests`, `take_screenshot`.
- Локальный URL по умолчанию: `http://localhost:3000`.

## Git-коммиты

- Формат на русском языке: `<type>: <краткое описание на русском>` (`feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`).
- **Запрещено добавлять ИИ в соавторы:** никогда не включать `Co-authored-by` трейлеры и упоминания ИИ-ассистентов/агентов/моделей в коммиты и PR; при автоматической подстановке — убрать до `git push`.
