import { ArrowUpRight, Coins, Pause, Play } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';

import {
	categoryLabel,
	fetchItems,
	ITEM_TARGET_LABEL,
	type ItemBrief,
	tierRarity,
} from '@/entities/item';
import { getSceneUrl } from '@/shared/lib/staticUrl';
import { FiligreeDivider, FiligreePlaque } from '@/shared/ui/Filigree';
import { ItemGlyph } from '@/shared/ui/ItemGlyph';
import { OrnateLink } from '@/shared/ui/OrnateButton';
import { Reveal } from '@/shared/ui/Reveal';

import styles from './RelicVaultSection.module.css';

const ROMAN_RANK: Record<number, string> = {
	1: 'I',
	2: 'II',
	3: 'III',
	4: 'IV',
	5: 'V',
	6: 'VI',
	7: 'VII',
	8: 'VIII',
	9: 'IX',
};

const VAULT_FILTERS = [
	{ id: 'featured', label: 'Легендарные находки', categories: null as readonly number[] | null },
	{ id: 'war', label: 'Военное дело и реликвии', categories: [9, 6, 5] as const },
	{ id: 'magic', label: 'Посохи, свитки и сферы', categories: [8, 4, 3] as const },
	{ id: 'craft', label: 'Талисманы, механизмы и зелья', categories: [1, 2, 7] as const },
] as const;

export const RelicVaultSection = () => {
	const [items, setItems] = useState<ItemBrief[]>([]);
	const [filterId, setFilterId] = useState<(typeof VAULT_FILTERS)[number]['id']>('featured');
	const [activeCode, setActiveCode] = useState<number | null>(null);
	const [ribbonPaused, setRibbonPaused] = useState(false);
	const reduced = useReducedMotion();

	useEffect(() => {
		void fetchItems()
			.then((list) => {
				setItems(list);
				if (list.length > 0) {
					const topItem = [...list].sort((a, b) => b.tier - a.tier || b.cost - a.cost)[0];
					if (topItem) {
						setActiveCode(topItem.code);
					}
				}
			})
			.catch(() => setItems([]));
	}, []);

	const activeFilter = VAULT_FILTERS.find((entry) => entry.id === filterId) ?? VAULT_FILTERS[0];

	const ribbonItems = useMemo(() => {
		return [...items]
			.filter((item) => !item.sellOnly)
			.sort((a, b) => b.tier - a.tier || a.code - b.code)
			.slice(0, 26);
	}, [items]);

	const visibleItems = useMemo(() => {
		const categories: readonly number[] | null = activeFilter.categories;
		const filtered = categories
			? items.filter((item) => categories.includes(item.category))
			: items;
		return [...filtered].sort((a, b) => b.tier - a.tier || a.code - b.code).slice(0, 24);
	}, [items, activeFilter]);

	const inspected = useMemo(
		() => items.find((item) => item.code === activeCode) ?? visibleItems[0] ?? items[0] ?? null,
		[items, visibleItems, activeCode],
	);

	if (items.length === 0) {
		return null;
	}

	const rarity = inspected ? tierRarity(inspected.tier) : null;
	const rarityColor = rarity?.color ?? '#C89B4B';
	const rankRoman = inspected
		? (ROMAN_RANK[Math.round(inspected.tier)] ?? String(inspected.tier))
		: 'I';

	return (
		<section className={styles.vaultSection} aria-labelledby="relic-vault-heading">
			<div className={styles.backdrop} aria-hidden>
				<img
					src={getSceneUrl('larian-grimoire.webp')}
					alt=""
					className={styles.backdropImg}
					loading="lazy"
					draggable={false}
				/>
				<div className={styles.vignette} />
			</div>

			<div className={styles.shell}>
				<FiligreeDivider />

				<Reveal className={styles.headerRow} y={16}>
					<div className={styles.headerCopy}>
						<span className="sylvenarr-eyebrow">Снаряжение и золото между раундами</span>
						<h2 id="relic-vault-heading" className={styles.title}>
							Лавка ста пятнадцати артефактов
						</h2>
						<p className={styles.subtitle}>
							Зарабатывайте золото в бою и вооружайте отряд древними клинками, свитками, посохами и
							оберегами — нажмите на любой предмет, чтобы осмотреть его свойства.
						</p>
					</div>
					<OrnateLink to="/heroes/items" variant="outline" size="md">
						Открыть всю лавку ({items.length})
					</OrnateLink>
				</Reveal>
			</div>

			{ribbonItems.length > 0 ? (
				<div className={styles.ribbonBar}>
					<div className={styles.ribbonViewport} data-paused={ribbonPaused ? 'true' : 'false'}>
						<div className={styles.ribbonTrack}>
							{(['first', 'second'] as const).flatMap((pass) =>
								ribbonItems.map((item) => (
									<button
										key={`${pass}-${item.code}`}
										type="button"
										className={styles.ribbonItem}
										onClick={() => setActiveCode(item.code)}
										title={item.name}
									>
										<ItemGlyph
											category={item.category}
											tier={item.tier}
											code={item.code}
											size={44}
											title={item.name}
										/>
										<span>{item.name}</span>
									</button>
								)),
							)}
						</div>
					</div>
					{!reduced ? (
						<button
							type="button"
							className={styles.ribbonToggleBtn}
							onClick={() => setRibbonPaused((prev) => !prev)}
							aria-label={
								ribbonPaused
									? 'Запустить движение ленты артефактов'
									: 'Остановить движение ленты артефактов'
							}
							title={ribbonPaused ? 'Запустить ленту' : 'Остановить ленту'}
						>
							{ribbonPaused ? <Play size={13} aria-hidden /> : <Pause size={13} aria-hidden />}
						</button>
					) : null}
				</div>
			) : null}

			<div className={styles.shell}>
				<div className={styles.filterTabs} role="tablist" aria-label="Разделы снаряжения">
					{VAULT_FILTERS.map((entry) => {
						const active = entry.id === filterId;
						return (
							<button
								key={entry.id}
								type="button"
								role="tab"
								aria-selected={active}
								onClick={() => setFilterId(entry.id)}
								className={[styles.filterTab, active ? styles.filterTabActive : null]
									.filter(Boolean)
									.join(' ')}
							>
								{active && !reduced ? (
									<motion.span
										layoutId="vault-filter-seal"
										className={styles.filterTabSeal}
										transition={{ type: 'spring', stiffness: 400, damping: 32 }}
										aria-hidden
									/>
								) : null}
								<span className={styles.filterTabLabel}>{entry.label}</span>
							</button>
						);
					})}
				</div>

				<div className={styles.tableLayout}>
					<div className={styles.socketsWrap}>
						<AnimatePresence mode="wait">
							<motion.div
								key={filterId}
								className={styles.socketsGrid}
								role="listbox"
								aria-label="Ячейки предметов"
								initial={reduced ? false : { opacity: 0, y: 10 }}
								animate={{ opacity: 1, y: 0 }}
								exit={reduced ? undefined : { opacity: 0, y: -6 }}
								transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
							>
								{visibleItems.map((item) => {
									const selected = inspected?.code === item.code;
									const itemRarity = tierRarity(item.tier);
									return (
										<button
											key={item.code}
											type="button"
											role="option"
											aria-selected={selected}
											style={{
												['--socket-color' as string]: itemRarity.color ?? '#C89B4B',
											}}
											className={[styles.socketCell, selected ? styles.socketCellActive : null]
												.filter(Boolean)
												.join(' ')}
											onClick={() => setActiveCode(item.code)}
										>
											<ItemGlyph
												category={item.category}
												tier={item.tier}
												code={item.code}
												size={50}
												title={item.name}
											/>
											<span className={styles.socketRank}>
												{ROMAN_RANK[Math.round(item.tier)] ?? item.tier}
											</span>
										</button>
									);
								})}
							</motion.div>
						</AnimatePresence>

						<div className={styles.economyFooter}>
							<span>
								<strong>9</strong> разделов снаряжения
							</span>
							<i aria-hidden />
							<span>
								<strong>I – IX</strong> ранги ценности
							</span>
							<i aria-hidden />
							<span>Общая казна отряда между раундами</span>
						</div>
					</div>

					{inspected ? (
						<FiligreePlaque
							borderColor={rarityColor}
							glowColor={`${rarityColor}33`}
							className={styles.tooltipPlaque}
						>
							<AnimatePresence mode="wait">
								<motion.div
									key={inspected.code}
									initial={reduced ? false : { opacity: 0, y: 8 }}
									animate={{ opacity: 1, y: 0 }}
									exit={reduced ? undefined : { opacity: 0, y: -6 }}
									transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
								>
									<div
										className={styles.tooltipBanner}
										style={{ borderBottomColor: `${rarityColor}55` }}
									>
										<div className={styles.tooltipSocket} style={{ borderColor: rarityColor }}>
											<ItemGlyph
												category={inspected.category}
												tier={inspected.tier}
												code={inspected.code}
												size={64}
												title={inspected.name}
											/>
										</div>
										<div className={styles.tooltipHeadCopy}>
											<span className={styles.tooltipRarity} style={{ color: rarityColor }}>
												{rarity?.name ?? 'Обычный'} предмет · {rankRoman} ранг
											</span>
											<h3 className={styles.tooltipName}>{inspected.name}</h3>
											<span className={styles.tooltipCategory}>
												{categoryLabel(inspected.category)} ·{' '}
												{ITEM_TARGET_LABEL[inspected.target] ?? inspected.target}
											</span>
										</div>
									</div>

									<div className={styles.tooltipBody}>
										<p className={styles.tooltipDescription}>{inspected.description}</p>

										<div className={styles.tooltipMetaGrid}>
											<div className={styles.tooltipMetaCell}>
												<span>Базовая цена (в лавке ×120%)</span>
												<strong>
													<Coins size={15} aria-hidden />
													{inspected.cost > 0 ? `${inspected.cost} золота` : 'Трофей боя'}
												</strong>
											</div>
											<div className={styles.tooltipMetaCell}>
												<span>Применение</span>
												<strong>{ITEM_TARGET_LABEL[inspected.target] ?? 'В бою'}</strong>
											</div>
										</div>

										<OrnateLink
											to="/heroes/items"
											variant="outline"
											size="sm"
											withDiamonds={false}
											className={styles.tooltipLinkBtn}
										>
											<span>Смотреть все предметы и особые навыки</span>
											<ArrowUpRight size={15} aria-hidden />
										</OrnateLink>
									</div>
								</motion.div>
							</AnimatePresence>
						</FiligreePlaque>
					) : null}
				</div>
			</div>
		</section>
	);
};
