import { Group, Loader, Select, Stack, Table, Text, TextInput } from '@mantine/core';
import { useLoaderData } from '@tanstack/react-router';
import { Coins, LayoutGrid, Search, TableProperties } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';

import {
	categoryLabel,
	fetchItems,
	ITEM_CATEGORY_LABEL,
	ITEM_TARGET_LABEL,
	type ItemBrief,
	tierRarity,
} from '@/entities/item';
import { getSceneUrl } from '@/shared/lib/staticUrl';
import { CodexSubnav } from '@/shared/ui/CodexSubnav';
import { FiligreePlaque } from '@/shared/ui/Filigree';
import { GoldRule } from '@/shared/ui/GoldRule';
import { ItemGlyph } from '@/shared/ui/ItemGlyph';
import { PageFrame } from '@/shared/ui/PageFrame';

import styles from './ItemsCodexPage.module.css';

type ItemsViewMode = 'vault' | 'list';

const ROMAN_RANK: Readonly<Record<number, string>> = {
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

function formatRomanRank(tier: number): string {
	return ROMAN_RANK[Math.round(tier)] ?? String(tier);
}

export const ItemsCodexPage = () => {
	const loaderItems = useLoaderData({ from: '/heroes/items' });
	const [items, setItems] = useState<ItemBrief[]>(loaderItems);
	const reduced = useReducedMotion();
	const [pending, setPending] = useState(loaderItems.length === 0);
	const [error, setError] = useState<string | null>(null);
	const [query, setQuery] = useState('');
	const [category, setCategory] = useState<string | null>(null);
	const [tier, setTier] = useState<string | null>(null);
	const [target, setTarget] = useState<string | null>(null);
	const [viewMode, setViewMode] = useState<ItemsViewMode>('vault');
	const [selectedCode, setSelectedCode] = useState<number | null>(null);

	useEffect(() => {
		if (loaderItems.length > 0) {
			return;
		}
		let cancelled = false;
		setPending(true);
		setError(null);
		fetchItems()
			.then((nextItems) => {
				if (!cancelled) {
					setItems(nextItems);
				}
			})
			.catch((err: unknown) => {
				if (!cancelled) {
					setError(err instanceof Error ? err.message : 'Не удалось загрузить артефакты');
				}
			})
			.finally(() => {
				if (!cancelled) {
					setPending(false);
				}
			});
		return () => {
			cancelled = true;
		};
	}, [loaderItems.length]);

	const tierOptions = useMemo(() => {
		const set = new Set(items.map((item) => item.tier));
		return [...set]
			.sort((a, b) => a - b)
			.map((value) => {
				const rarity = tierRarity(value);
				return {
					value: String(value),
					label: `${formatRomanRank(value)} ранг · ${rarity.name}`,
				};
			});
	}, [items]);

	const categoryOptions = useMemo(
		() =>
			Object.entries(ITEM_CATEGORY_LABEL).map(([value, label]) => ({
				value,
				label,
			})),
		[],
	);

	const targetOptions = useMemo(() => {
		const set = new Set(items.map((item) => item.target));
		return [...set]
			.sort((a, b) => (ITEM_TARGET_LABEL[a] ?? a).localeCompare(ITEM_TARGET_LABEL[b] ?? b, 'ru'))
			.map((value) => ({ value, label: ITEM_TARGET_LABEL[value] ?? value }));
	}, [items]);

	const filteredItems = useMemo(() => {
		const q = query.trim().toLocaleLowerCase('ru');
		const categoryNum = category ? Number(category) : null;
		const tierNum = tier ? Number(tier) : null;
		return items.filter((item) => {
			if (categoryNum !== null && item.category !== categoryNum) {
				return false;
			}
			if (tierNum !== null && item.tier !== tierNum) {
				return false;
			}
			if (target && item.target !== target) {
				return false;
			}
			if (!q) {
				return true;
			}
			const hay = [item.name, item.description, String(item.code), categoryLabel(item.category)]
				.join(' ')
				.toLocaleLowerCase('ru');
			return hay.includes(q);
		});
	}, [items, query, category, tier, target]);

	const selectedItem = useMemo(
		() => filteredItems.find((item) => item.code === selectedCode) ?? filteredItems[0] ?? null,
		[filteredItems, selectedCode],
	);

	return (
		<PageFrame
			width="wide"
			eyebrow="Книга мира"
			title="Артефакты и снаряжение"
			lead="Сокровищница из ста пятнадцати реликвий, эликсиров, свитков и сфер, которые можно приобрести за золото между раундами боя."
			scene={getSceneUrl('larian-grimoire.webp')}
			actions={<CodexSubnav />}
		>
			{pending ? (
				<Group justify="center" py="xl">
					<Loader color="brand" />
				</Group>
			) : null}

			{error ? <Text c="var(--app-text-muted)">{error}</Text> : null}

			{!pending && !error ? (
				<Stack gap="lg">
					<div className={styles.filters}>
						<TextInput
							className={styles.search}
							label="Поиск артефакта"
							leftSection={<Search size={16} />}
							placeholder="Название или свойство предмета…"
							value={query}
							onChange={(event) => setQuery(event.currentTarget.value)}
							aria-label="Поиск предметов"
						/>
						<Select
							className={styles.filterControl}
							label="Раздел снаряжения"
							placeholder="Все разделы"
							clearable
							data={categoryOptions}
							value={category}
							onChange={setCategory}
						/>
						<Select
							className={styles.filterControl}
							label="Ранг редкости"
							placeholder="Все ранги"
							clearable
							data={tierOptions}
							value={tier}
							onChange={setTier}
						/>
						<Select
							className={styles.filterControl}
							label="На кого действует"
							placeholder="Любая цель"
							clearable
							data={targetOptions}
							value={target}
							onChange={setTarget}
						/>
						<div className={styles.toolbarTail}>
							<Text size="sm" c="var(--text-ash)" className="sylvenarr-tabular">
								{filteredItems.length === items.length
									? `${items.length} предметов`
									: `${filteredItems.length} из ${items.length}`}
							</Text>
							<div className={styles.viewSwitch} role="tablist" aria-label="Вид сокровищницы">
								<button
									type="button"
									role="tab"
									aria-selected={viewMode === 'vault'}
									className={[styles.viewBtn, viewMode === 'vault' ? styles.viewBtnActive : null]
										.filter(Boolean)
										.join(' ')}
									onClick={() => setViewMode('vault')}
								>
									<LayoutGrid size={15} aria-hidden="true" />
									<span>Сокровищница</span>
								</button>
								<button
									type="button"
									role="tab"
									aria-selected={viewMode === 'list'}
									className={[styles.viewBtn, viewMode === 'list' ? styles.viewBtnActive : null]
										.filter(Boolean)
										.join(' ')}
									onClick={() => setViewMode('list')}
								>
									<TableProperties size={15} aria-hidden="true" />
									<span>Полный список</span>
								</button>
							</div>
						</div>
					</div>

					<section className={styles.section} aria-label="Предметы">
						{filteredItems.length === 0 ? (
							<Text c="var(--app-text-muted)">По выбранным условиям артефактов не найдено.</Text>
						) : viewMode === 'vault' ? (
							<div className={styles.vaultLayout}>
								<FiligreePlaque contentClassName={styles.socketsWrap}>
									<div className={styles.socketsHeader}>
										<span className={styles.socketsHint}>
											Нажмите на ячейку предмета, чтобы раскрыть его свойства на свитке справа
										</span>
									</div>
									<div className={styles.socketsGrid} role="listbox" aria-label="Ячейки артефактов">
										{filteredItems.map((item) => {
											const isSelected = selectedItem?.code === item.code;
											const rarity = tierRarity(item.tier);
											return (
												<button
													key={item.code}
													type="button"
													role="option"
													aria-selected={isSelected}
													className={[styles.socketBtn, isSelected ? styles.socketBtnActive : null]
														.filter(Boolean)
														.join(' ')}
													onClick={() => setSelectedCode(item.code)}
												>
													<div className={styles.socketIconWrap}>
														<ItemGlyph
															code={item.code}
															category={item.category}
															tier={item.tier}
															size={54}
															title={item.name}
														/>
														<span
															className={styles.socketRank}
															style={rarity.color ? { color: rarity.color } : undefined}
														>
															{formatRomanRank(item.tier)}
														</span>
													</div>
													<span className={styles.socketName}>{item.name}</span>
												</button>
											);
										})}
									</div>
								</FiligreePlaque>

								{selectedItem ? (
									<div className={styles.inspectorSticky}>
										{(() => {
											const rarity = tierRarity(selectedItem.tier);
											return (
												<FiligreePlaque borderColor={rarity.color}>
													<AnimatePresence mode="wait">
														<motion.div
															key={selectedItem.code}
															className={styles.inspectorBody}
															initial={reduced ? false : { opacity: 0, y: 8 }}
															animate={{ opacity: 1, y: 0 }}
															exit={reduced ? undefined : { opacity: 0, y: -6 }}
															transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
														>
															<div className={styles.inspectorTop}>
																<ItemGlyph
																	code={selectedItem.code}
																	category={selectedItem.category}
																	tier={selectedItem.tier}
																	size={72}
																	title={selectedItem.name}
																/>
																<div className={styles.inspectorHeading}>
																	<span
																		className={styles.inspectorRarity}
																		style={rarity.color ? { color: rarity.color } : undefined}
																	>
																		{rarity.name} · {formatRomanRank(selectedItem.tier)} ранг
																	</span>
																	<h2
																		className={styles.inspectorTitle}
																		style={rarity.color ? { color: rarity.color } : undefined}
																	>
																		{selectedItem.name}
																	</h2>
																	<span className={styles.inspectorCategory}>
																		{categoryLabel(selectedItem.category)}
																	</span>
																</div>
															</div>

															<GoldRule align="start" />

															<p className={styles.inspectorDesc}>{selectedItem.description}</p>

															<dl className={styles.inspectorMeta}>
																<div>
																	<dt>Цена в лавке</dt>
																	<dd className={styles.goldPrice}>
																		<Coins size={15} aria-hidden="true" />
																		<span>{selectedItem.cost} золота</span>
																	</dd>
																</div>
																<div>
																	<dt>Применение</dt>
																	<dd>
																		{ITEM_TARGET_LABEL[selectedItem.target] ?? selectedItem.target}
																		{selectedItem.sellOnly ? ' (трофей на продажу)' : ''}
																	</dd>
																</div>
															</dl>
														</motion.div>
													</AnimatePresence>
												</FiligreePlaque>
											);
										})()}
									</div>
								) : null}
							</div>
						) : (
							<div className={styles.tableWrap}>
								<Table
									className="sylvenarr-registry-table"
									highlightOnHover
									horizontalSpacing="md"
									verticalSpacing="sm"
									style={{
										borderCollapse: 'collapse',
										width: '100%',
										minWidth: 720,
									}}
								>
									<Table.Thead>
										<Table.Tr>
											<Table.Th>Артефакт</Table.Th>
											<Table.Th>Раздел</Table.Th>
											<Table.Th>Ранг редкости</Table.Th>
											<Table.Th>Цена</Table.Th>
											<Table.Th>На кого действует</Table.Th>
										</Table.Tr>
									</Table.Thead>
									<Table.Tbody>
										{filteredItems.map((item) => {
											const rarity = tierRarity(item.tier);
											const rarityStyle = rarity.color ? { color: rarity.color } : undefined;
											return (
												<Table.Tr
													key={item.code}
													style={{ borderBottom: '1px solid rgba(200, 155, 75, 0.14)' }}
												>
													<Table.Td>
														<div className={styles.itemCell}>
															<ItemGlyph
																code={item.code}
																category={item.category}
																tier={item.tier}
																size={52}
																title={item.name}
															/>
															<div>
																<div className={styles.itemName} style={rarityStyle}>
																	{item.name}
																</div>
																<div className={styles.muted}>{item.description}</div>
															</div>
														</div>
													</Table.Td>
													<Table.Td>{categoryLabel(item.category)}</Table.Td>
													<Table.Td className="sylvenarr-tabular" fw={600} style={rarityStyle}>
														{formatRomanRank(item.tier)} ранг · {rarity.name}
													</Table.Td>
													<Table.Td className="sylvenarr-tabular" c="var(--gold-bright)" fw={600}>
														{item.cost} зол.
													</Table.Td>
													<Table.Td c="var(--text-sand)">
														{ITEM_TARGET_LABEL[item.target] ?? item.target}
														{item.sellOnly ? ' · трофей на продажу' : ''}
													</Table.Td>
												</Table.Tr>
											);
										})}
									</Table.Tbody>
								</Table>
							</div>
						)}
					</section>
				</Stack>
			) : null}
		</PageFrame>
	);
};
