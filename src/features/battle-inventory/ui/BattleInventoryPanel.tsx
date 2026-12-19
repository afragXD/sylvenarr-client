import { Button, Tooltip } from '@mantine/core';
import { Backpack } from 'lucide-react';

import { categoryLabel, ITEM_TARGET_LABEL, tierRarity, tierRarityTitle } from '@/entities/item';
import type { BattleUnit, InventoryStack } from '@/entities/match';
import { ItemGlyph } from '@/shared/ui/ItemGlyph';

import { inventoryTotalCount } from '../lib/itemTargets';
import { requiredPerkForCategory, unitHasItemPerk } from '../model/itemPerks';
import styles from './BattleInventory.module.css';

const BAG_TOOLTIP_STYLES = {
	tooltip: {
		background: '#1A1410',
		color: '#F2E6CE',
		fontSize: 13.5,
		lineHeight: 1.44,
		padding: '0.62rem 0.82rem',
		border: '1px solid rgba(200, 155, 75, 0.42)',
		borderRadius: 2,
		boxShadow: '0 16px 36px rgba(0, 0, 0, 0.78)',
	},
} as const;

type BattleInventoryPanelProps = {
	readonly inventory: readonly InventoryStack[];
	readonly actor: BattleUnit;
	readonly open: boolean;
	readonly selectedCode: number | null;
	readonly busy: boolean;
	readonly onToggle: () => void;
	readonly onSelect: (stack: InventoryStack) => void;
};

/**
 * Кнопка «Сумка (N)» и список предметов отряда с тултипами описаний.
 */
export function BattleInventoryPanel({
	inventory,
	actor,
	open,
	selectedCode,
	busy,
	onToggle,
	onSelect,
}: BattleInventoryPanelProps) {
	const total = inventoryTotalCount(inventory);
	return (
		<div className={styles.wrap}>
			<Button
				variant="default"
				className={[styles.bagBtn, open ? styles.bagBtnOpen : null].filter(Boolean).join(' ')}
				leftSection={<Backpack size={15} aria-hidden />}
				loading={busy}
				onClick={onToggle}
			>
				Сумка ({total}){open && selectedCode != null ? ' — выберите цель' : open ? ' — выбор' : ''}
			</Button>
			{open ? (
				<section className={styles.panel} aria-label="Сумка отряда">
					<p className={styles.title}>Предметы вашего отряда</p>
					{inventory.length === 0 ? (
						<p className={styles.empty}>В сумке пусто</p>
					) : (
						<div className={styles.list}>
							{inventory.map((stack) => {
								const perk = requiredPerkForCategory(stack.category);
								const hasPerk = unitHasItemPerk(actor.perks, stack.category);
								const sellOnly = stack.target === 'sellOnly';
								const blocked = !hasPerk || sellOnly;
								const rarity = tierRarity(stack.tier);
								const rarityStyle = rarity.color ? { color: rarity.color } : undefined;
								const blockNote = sellOnly
									? 'Только на продажу на ярмарке'
									: !hasPerk && perk
										? `У активного героя нет навыка: ${perk.name}`
										: null;
								const tip = (
									<div className={styles.tip}>
										<strong style={rarityStyle}>
											{stack.name}
											{stack.quantity > 1 ? ` ×${stack.quantity}` : ''}
										</strong>
										<span className={styles.tipMeta}>
											{categoryLabel(stack.category)} · {tierRarityTitle(stack.tier)} ·{' '}
											{ITEM_TARGET_LABEL[stack.target] ?? stack.target}
										</span>
										{stack.description ? <span>{stack.description}</span> : null}
										{blockNote ? <span className={styles.tipWarn}>{blockNote}</span> : null}
									</div>
								);
								return (
									<Tooltip
										key={stack.code}
										label={tip}
										multiline
										maw={310}
										withArrow
										events={{ hover: true, focus: true, touch: true }}
										styles={BAG_TOOLTIP_STYLES}
									>
										<span className={styles.rowWrap}>
											<button
												type="button"
												className={`${styles.row}${selectedCode === stack.code ? ` ${styles.rowActive}` : ''}`}
												disabled={blocked || busy}
												onClick={() => onSelect(stack)}
											>
												<ItemGlyph
													code={stack.code}
													category={stack.category}
													tier={stack.tier}
													quantity={stack.quantity}
													size={44}
													title={stack.name}
												/>
												<span className={styles.meta}>
													<span className={styles.name} style={rarityStyle}>
														{stack.name}
													</span>
													{stack.description ? (
														<span className={styles.hint}>{stack.description}</span>
													) : null}
													{blockNote ? <span className={styles.warn}>{blockNote}</span> : null}
												</span>
											</button>
										</span>
									</Tooltip>
								);
							})}
						</div>
					)}
				</section>
			) : null}
		</div>
	);
}
