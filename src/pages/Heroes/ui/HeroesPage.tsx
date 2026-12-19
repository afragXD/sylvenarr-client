import { Box, Group, Loader, Text, TextInput } from '@mantine/core';
import { Link, useLoaderData } from '@tanstack/react-router';
import { useUnit } from 'effector-react';
import { LayoutGrid, Search, TableProperties } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';

import {
	$heroes,
	$heroesError,
	$heroesPending,
	$heroesReady,
	displayAttack,
	HeroImage,
	HeroRoleTags,
	heroesPageMounted,
	isTransformForm,
} from '@/entities/hero';
import { HeroesTable } from '@/features/HeroesTable';
import { getSceneUrl } from '@/shared/lib/staticUrl';
import { CodexSubnav } from '@/shared/ui/CodexSubnav';
import { FiligreePlaque } from '@/shared/ui/Filigree';
import { PageFrame } from '@/shared/ui/PageFrame';

import styles from './HeroesPage.module.css';

type ViewMode = 'gallery' | 'table';
type RosterScope = 'all' | 'playable' | 'summons';

export const HeroesPage = () => {
	const loaderHeroes = useLoaderData({ from: '/heroes/' });
	const {
		heroes: storeHeroes,
		error,
		isPending,
		isReady,
	} = useUnit({
		heroes: $heroes,
		error: $heroesError,
		isPending: $heroesPending,
		isReady: $heroesReady,
	});
	const heroes = storeHeroes.length > 0 ? storeHeroes : loaderHeroes;
	const [query, setQuery] = useState('');
	const [viewMode, setViewMode] = useState<ViewMode>('gallery');
	const [scope, setScope] = useState<RosterScope>('all');
	const reduced = useReducedMotion();

	useEffect(() => {
		heroesPageMounted();
	}, []);

	const counts = useMemo(() => {
		let playable = 0;
		let summons = 0;
		for (const hero of heroes) {
			if (hero.isPlayable) {
				playable += 1;
			} else {
				summons += 1;
			}
		}
		return { all: heroes.length, playable, summons };
	}, [heroes]);

	const filtered = useMemo(() => {
		const q = query.trim().toLocaleLowerCase('ru');
		return heroes.filter((hero) => {
			if (scope === 'playable' && !hero.isPlayable) {
				return false;
			}
			if (scope === 'summons' && hero.isPlayable) {
				return false;
			}
			if (!q) {
				return true;
			}
			const hay = [
				hero.displayName,
				hero.code,
				hero.roleSummary ?? '',
				hero.description ?? '',
				...(hero.tags?.map((t) => t.label) ?? []),
			]
				.join(' ')
				.toLocaleLowerCase('ru');
			return hay.includes(q);
		});
	}, [heroes, query, scope]);

	const showLoader = heroes.length === 0 && (isPending || !isReady);
	const showEmpty = isReady && !isPending && !error && heroes.length === 0;
	const showContent = heroes.length > 0;

	return (
		<PageFrame
			width="wide"
			eyebrow="Герои Сильвенарра"
			title="Книга героев и существ"
			lead={
				counts.all > 0
					? counts.summons > 0
						? `${counts.playable} основных бойцов для вашего отряда и ${counts.summons} призываемых существ и боевых обликов мира Сильвенарр.`
						: `${counts.all} героев мира Сильвенарр: основные бойцы для вашего отряда, боевые облики и призываемые существа.`
					: 'Основные бойцы для вашего отряда, боевые облики и призываемые существа.'
			}
			scene={getSceneUrl('larian-grimoire.webp')}
			actions={<CodexSubnav />}
		>
			{showContent ? (
				<div className={styles.toolbar}>
					<TextInput
						className={styles.searchInput}
						leftSection={<Search size={16} />}
						placeholder="Найти героя по имени, роли или истории…"
						value={query}
						onChange={(event) => setQuery(event.currentTarget.value)}
						aria-label="Поиск героев"
					/>

					<div className={styles.filterGroup} role="tablist" aria-label="Фильтр героев">
						{(
							[
								['all', `Все существа (${counts.all})`],
								['playable', `Основные герои (${counts.playable})`],
								['summons', `Призывы и облики (${counts.summons})`],
							] as const
						).map(([id, label]) => (
							<button
								key={id}
								type="button"
								role="tab"
								aria-selected={scope === id}
								className={[styles.filterBtn, scope === id ? styles.filterBtnActive : null]
									.filter(Boolean)
									.join(' ')}
								onClick={() => setScope(id)}
							>
								{scope === id && !reduced ? (
									<motion.span
										layoutId="heroes-scope-seal"
										className={styles.activeBtnSeal}
										transition={{ type: 'spring', stiffness: 420, damping: 32 }}
										aria-hidden
									/>
								) : null}
								<span className={styles.btnLabel}>{label}</span>
							</button>
						))}
					</div>

					<div className={styles.rightControls}>
						<Text size="sm" c="var(--text-ash)" className="sylvenarr-tabular">
							{filtered.length === heroes.length
								? `Всего: ${heroes.length}`
								: `${filtered.length} из ${heroes.length}`}
						</Text>

						<div className={styles.viewSwitch} role="tablist" aria-label="Вид отображения">
							<button
								type="button"
								role="tab"
								aria-selected={viewMode === 'gallery'}
								aria-label="Портретные карты героев"
								className={[styles.viewBtn, viewMode === 'gallery' ? styles.viewBtnActive : null]
									.filter(Boolean)
									.join(' ')}
								onClick={() => setViewMode('gallery')}
							>
								<LayoutGrid size={15} aria-hidden="true" />
								<span>Портреты</span>
							</button>
							<button
								type="button"
								role="tab"
								aria-selected={viewMode === 'table'}
								aria-label="Таблица сравнения характеристик"
								className={[styles.viewBtn, viewMode === 'table' ? styles.viewBtnActive : null]
									.filter(Boolean)
									.join(' ')}
								onClick={() => setViewMode('table')}
							>
								<TableProperties size={15} aria-hidden="true" />
								<span>Таблица сравнения</span>
							</button>
						</div>
					</div>
				</div>
			) : null}

			{showLoader ? (
				<Group gap="sm" py="xl">
					<Loader color="brand" size="sm" />
					<Text size="sm" c="var(--app-text-muted)">
						Открываем книгу героев…
					</Text>
				</Group>
			) : null}

			{error ? (
				<Text c="red" role="alert">
					{error}. Проверьте соединение с сервером и обновите страницу.
				</Text>
			) : null}

			{showEmpty ? <Text c="var(--app-text-muted)">Список героев пока пуст.</Text> : null}

			{showContent && filtered.length === 0 ? (
				<Text c="var(--app-text-muted)">
					{query.trim()
						? `По запросу «${query.trim()}» существ не найдено.`
						: 'В выбранной категории нет существ.'}
				</Text>
			) : null}

			{showContent && filtered.length > 0 ? (
				<AnimatePresence mode="wait">
					{viewMode === 'gallery' ? (
						<motion.ul
							key={`gallery-${scope}`}
							className={styles.galleryGrid}
							initial={reduced ? false : { opacity: 0, y: 10 }}
							animate={{ opacity: 1, y: 0 }}
							exit={reduced ? undefined : { opacity: 0, y: -6 }}
							transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
						>
							{filtered.map((hero) => {
								const kindLabel = hero.isPlayable
									? 'Основной герой'
									: isTransformForm(hero.code)
										? 'Боевой облик'
										: 'Призыв';
								return (
									<li key={hero.code} className={styles.galleryItem}>
										<Link
											to="/heroes/$code"
											params={{ code: hero.code }}
											className={styles.cardLink}
										>
											<FiligreePlaque
												tone={hero.isPlayable ? 'brass' : 'crimson'}
												className={styles.heroCard}
												contentClassName={styles.cardInner}
											>
												<div className={styles.artStage}>
													<div className={styles.artAura} aria-hidden="true" />
													<div className={styles.stageBadges}>
														<span
															className={[
																styles.cardKind,
																hero.isPlayable ? styles.cardKindPlayable : styles.cardKindSummon,
															].join(' ')}
														>
															{kindLabel}
														</span>
														<span className={styles.cardSlot}>
															{hero.size > 1 ? 'II клетки' : 'I клетка'}
														</span>
													</div>
													<div
														className={styles.figureBox}
														style={{ viewTransitionName: `hero-portrait-${hero.code}` }}
													>
														<HeroImage
															code={hero.code}
															alt={hero.displayName}
															variant="character"
															w="100%"
															h="100%"
															radius={0}
															bg="transparent"
															fit="contain"
														/>
													</div>
												</div>

												<div className={styles.cardBody}>
													<h2 className={styles.cardName}>{hero.displayName}</h2>

													{hero.tags && hero.tags.length > 0 ? (
														<HeroRoleTags tags={hero.tags.slice(0, 3)} />
													) : null}

													{hero.roleSummary || hero.description ? (
														<p className={styles.cardSummary}>
															{hero.roleSummary || hero.description}
														</p>
													) : null}

													<dl className={styles.cardTeleGrid}>
														<div>
															<dt>Здоровье</dt>
															<dd>{hero.health}</dd>
														</div>
														<div>
															<dt>Удар</dt>
															<dd>{displayAttack(hero.damage, hero.power)}</dd>
														</div>
														<div>
															<dt>Броня</dt>
															<dd>{hero.armor}</dd>
														</div>
														<div>
															<dt>Скорость</dt>
															<dd>{hero.initiative}</dd>
														</div>
													</dl>
												</div>
											</FiligreePlaque>
										</Link>
									</li>
								);
							})}
						</motion.ul>
					) : (
						<motion.div
							key={`table-${scope}`}
							initial={reduced ? false : { opacity: 0, y: 10 }}
							animate={{ opacity: 1, y: 0 }}
							exit={reduced ? undefined : { opacity: 0, y: -6 }}
							transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
						>
							<Box style={{ overflowX: 'auto' }}>
								<HeroesTable data={filtered} />
							</Box>
						</motion.div>
					)}
				</AnimatePresence>
			) : null}
		</PageFrame>
	);
};
