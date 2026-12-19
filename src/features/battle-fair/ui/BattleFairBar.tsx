import { Button, Tooltip } from '@mantine/core';
import { ShoppingBag, Store } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

import { categoryLabel, perkName, tierRarity, tierRarityTitle } from '@/entities/item';
import type { BattleUnit, FairShopEntry, FairSummary, InventoryStack } from '@/entities/match';
import { requiredPerkForCategory, teamHasItemPerk } from '@/features/battle-inventory';
import { ItemGlyph } from '@/shared/ui/ItemGlyph';
import { PerkGlyph } from '@/shared/ui/PerkGlyph';

import styles from './BattleFair.module.css';

const FAIR_TOOLTIP_STYLES = {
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

type FlyItem = {
	readonly seq: number;
	readonly code: number;
	readonly category: number;
	readonly tier: number;
	readonly buyerTeam: 0 | 1;
};

type BattleFairBarProps = {
	readonly fair: FairSummary;
	readonly units: readonly BattleUnit[];
	readonly myInventory?: readonly InventoryStack[];
	readonly hostGold: number;
	readonly guestGold: number;
	readonly myTeam: 0 | 1;
	readonly isMyTurn: boolean;
	readonly busy: boolean;
	readonly hostName: string;
	readonly guestName: string;
	readonly onBuy: (itemCode: number) => void;
	readonly onSell: (itemCode: number) => void;
	readonly onSellAll: () => void;
	readonly onStop: () => void;
};

/**
 * Прилавок ярмарки: кошельки, очередь, разделённые секции витрины и своей сумки, тултипы и торги.
 */
export function BattleFairBar({
	fair,
	units,
	myInventory = [],
	hostGold,
	guestGold,
	myTeam,
	isMyTurn,
	busy,
	hostName,
	guestName,
	onBuy,
	onSell,
	onSellAll,
	onStop,
}: BattleFairBarProps) {
	const [selectedShop, setSelectedShop] = useState<number | null>(null);
	const [selectedSell, setSelectedSell] = useState<number | null>(null);
	const [fly, setFly] = useState<FlyItem | null>(null);
	const prevFairRef = useRef<{ index: number; turnTeam: 0 | 1; shop: FairShopEntry[] }>({
		index: fair.index,
		turnTeam: fair.turnTeam,
		shop: fair.shop,
	});
	const flySeqRef = useRef(0);
	const prevTurnKeyRef = useRef(`${fair.index}:${fair.turnTeam}`);

	const shopEntries = useMemo(() => {
		const seen = new Map<number, number>();
		return fair.shop.map((item) => {
			const count = (seen.get(item.code) ?? 0) + 1;
			seen.set(item.code, count);
			return { item, key: `${item.code}-${item.buyPrice}-${count}` };
		});
	}, [fair.shop]);

	const turnName =
		fair.turnTeam === 0
			? (units.find((u) => u.id === fair.traderIds[0])?.displayName ?? hostName)
			: (units.find((u) => u.id === fair.traderIds[1])?.displayName ?? guestName);

	const myGold = myTeam === 0 ? hostGold : guestGold;
	const traderGold = fair.turnTeam === 0 ? hostGold : guestGold;
	const mySell = fair.sellByTeam[myTeam] ?? [];
	const selectedBuy = fair.shop.find((s) => s.code === selectedShop) ?? null;
	const selectedSellEntry = mySell.find((s) => s.code === selectedSell) ?? null;
	const canBuy = Boolean(isMyTurn && selectedBuy && myGold >= selectedBuy.buyPrice);
	const canSell = Boolean(isMyTurn && selectedSellEntry);

	const myAllies = useMemo(
		() =>
			units.filter(
				(unit) => (unit.enslavedOriginTeam ?? unit.team) === myTeam && unit.alive && !unit.isSummon,
			),
		[units, myTeam],
	);

	const inventoryByCode = useMemo(
		() => new Map(myInventory.map((stack) => [stack.code, stack])),
		[myInventory],
	);

	useEffect(() => {
		const prev = prevFairRef.current;
		prevFairRef.current = { index: fair.index, turnTeam: fair.turnTeam, shop: fair.shop };
		if (prev.index !== fair.index || prev.shop === fair.shop) {
			return;
		}
		const rest = [...fair.shop];
		const bought = prev.shop.find((entry) => {
			const at = rest.findIndex((s) => s.code === entry.code);
			if (at < 0) {
				return true;
			}
			rest.splice(at, 1);
			return false;
		});
		if (!bought) {
			return;
		}
		const reduced =
			typeof window !== 'undefined' &&
			window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (reduced) {
			return;
		}
		flySeqRef.current += 1;
		setFly({
			seq: flySeqRef.current,
			code: bought.code,
			category: bought.category,
			tier: bought.tier,
			buyerTeam: prev.turnTeam,
		});
	}, [fair.index, fair.turnTeam, fair.shop]);

	useEffect(() => {
		if (!fly) {
			return;
		}
		const t = window.setTimeout(() => setFly(null), 260);
		return () => window.clearTimeout(t);
	}, [fly]);

	useEffect(() => {
		const nextKey = `${fair.index}:${fair.turnTeam}`;
		if (prevTurnKeyRef.current !== nextKey) {
			prevTurnKeyRef.current = nextKey;
			setSelectedShop(null);
			setSelectedSell(null);
		}
	}, [fair.index, fair.turnTeam]);

	return (
		<>
			<section className={styles.bar} aria-label={`Ярмарка ${fair.index}`}>
				<div className={styles.wallets}>
					<span className={styles.walletSide} title={hostName}>
						{hostGold}
					</span>
					<p className={styles.turn}>
						Ярмарка #{fair.index} · Очередь: <strong>{turnName}</strong>
					</p>
					<span className={styles.walletSide} title={guestName}>
						{guestGold}
					</span>
				</div>

				{myAllies.length > 0 ? (
					<section className={styles.teamPerks} aria-label="Перки вашего отряда">
						<p className={styles.teamPerksTitle}>Навыки снаряжения отряда</p>
						<ul className={styles.teamPerksList}>
							{myAllies.map((unit) => (
								<li key={unit.id}>
									<span className={styles.teamPerksHero}>{unit.displayName}</span>
									<span className={styles.teamPerksValues}>
										{(unit.perks ?? []).length > 0
											? (unit.perks ?? []).map((id) => (
													<span key={id} className={styles.teamPerkChip}>
														<PerkGlyph perkId={id} size={16} />
														{perkName(id)}
													</span>
												))
											: '—'}
									</span>
								</li>
							))}
						</ul>
					</section>
				) : null}

				{/* Секция 1: Витрина торговца (покупка) */}
				<section className={styles.shopZone} aria-label="Прилавок ярмарки — покупка">
					<div className={styles.zoneHeader}>
						<div className={styles.zoneTitleWrap}>
							<Store size={15} className={styles.zoneIconShop} aria-hidden />
							<span className={styles.zoneTitle}>Прилавок ярмарки</span>
							<span className={styles.zoneBadgeShop}>Покупка</span>
						</div>
						<span className={styles.zoneCount}>
							{fair.shop.length > 0 ? `Лотов: ${fair.shop.length}` : 'Распродано'}
						</span>
					</div>

					{fair.shop.length === 0 ? (
						<p className={styles.zoneEmpty}>Все товары на прилавке распроданы.</p>
					) : (
						<div className={styles.shop}>
							{shopEntries.map(({ item, key }) => {
								const rarity = tierRarity(item.tier);
								const rarityStyle = rarity.color ? { color: rarity.color } : undefined;
								const perk = requiredPerkForCategory(item.category);
								const hasTeamPerk = teamHasItemPerk(myAllies, item.category);
								const tip = (
									<div className={styles.tip}>
										<strong style={rarityStyle}>{item.name}</strong>
										<span className={styles.tipMeta}>
											{categoryLabel(item.category)} · {tierRarityTitle(item.tier)} (ранг{' '}
											{item.tier})
										</span>
										{item.description ? <span>{item.description}</span> : null}
										<span className={styles.tipPrice}>Цена покупки: {item.buyPrice} золота</span>
										{perk ? (
											<span className={hasTeamPerk ? styles.tipMeta : styles.tipWarn}>
												{hasTeamPerk
													? `Навык в отряде есть: ${perk.name}`
													: `В отряде нет навыка: ${perk.name}`}
											</span>
										) : null}
									</div>
								);
								return (
									<Tooltip
										key={key}
										label={tip}
										multiline
										maw={310}
										withArrow
										events={{ hover: true, focus: true, touch: true }}
										styles={FAIR_TOOLTIP_STYLES}
									>
										<span className={styles.cardWrap}>
											<button
												type="button"
												className={`${styles.card}${selectedShop === item.code ? ` ${styles.cardSelected}` : ''}${!hasTeamPerk ? ` ${styles.cardNoPerk}` : ''}`}
												disabled={!isMyTurn || busy}
												onClick={() => {
													setSelectedShop(item.code);
													setSelectedSell(null);
												}}
											>
												<span className={styles.cardTop}>
													<ItemGlyph
														code={item.code}
														category={item.category}
														tier={item.tier}
														size={44}
														title={item.name}
													/>
													<span className={styles.cardName} style={rarityStyle}>
														{item.name}
													</span>
												</span>
												<span
													className={`${styles.price}${traderGold < item.buyPrice ? ` ${styles.priceShort}` : ''}`}
												>
													Купить · {item.buyPrice}
												</span>
												{perk ? (
													<span
														className={`${styles.cardPerk}${!hasTeamPerk ? ` ${styles.cardPerkMissing}` : ''}`}
													>
														{hasTeamPerk ? perk.name : `Нужен: ${perk.name}`}
													</span>
												) : null}
											</button>
										</span>
									</Tooltip>
								);
							})}
						</div>
					)}
				</section>

				<div className={styles.zoneDivider} aria-hidden>
					<span className={styles.zoneDividerDiamond} />
				</div>

				{/* Секция 2: Свои предметы отряда (продажа) */}
				<section className={styles.ownZone} aria-label="Ваши предметы на продажу">
					<div className={styles.zoneHeader}>
						<div className={styles.zoneTitleWrap}>
							<ShoppingBag size={15} className={styles.zoneIconOwn} aria-hidden />
							<span className={styles.zoneTitle}>Ваша сумка</span>
							<span className={styles.zoneBadgeOwn}>Свои предметы · Продажа</span>
						</div>
						<span className={styles.zoneCount}>
							{mySell.length > 0 ? `В сумке: ${mySell.length}` : 'Пусто'}
						</span>
					</div>

					{mySell.length === 0 ? (
						<p className={styles.zoneEmpty}>В сумке вашего отряда сейчас нет предметов.</p>
					) : (
						<div className={`${styles.shop} ${styles.sellList}`}>
							{mySell.map((item) => {
								const fallbackStack = inventoryByCode.get(item.code);
								const codeStr = String(item.code);
								const tier = item.tier ?? fallbackStack?.tier ?? (Number(codeStr[0]) || 1);
								const category =
									item.category ??
									fallbackStack?.category ??
									(Number(codeStr[codeStr.length - 1]) || 7);
								const quantity = item.quantity ?? fallbackStack?.quantity ?? 1;
								const description = item.description ?? fallbackStack?.description ?? '';
								const sellOnly = fallbackStack?.target === 'sellOnly';
								const perk = requiredPerkForCategory(category);
								const hasTeamPerk = teamHasItemPerk(myAllies, category);
								const rarity = tierRarity(tier);
								const rarityStyle = rarity.color ? { color: rarity.color } : undefined;
								const tip = (
									<div className={styles.tip}>
										<strong style={rarityStyle}>
											{item.name}
											{quantity > 1 ? ` ×${quantity}` : ''}
										</strong>
										<span className={styles.tipMeta}>
											Ваш предмет · {categoryLabel(category)} · {tierRarityTitle(tier)} (ранг {tier}
											)
										</span>
										{description ? <span>{description}</span> : null}
										<span className={styles.tipSell}>
											Выручка при продаже: +{item.sellPrice} золота
										</span>
										{sellOnly ? (
											<span className={styles.tipMeta}>
												Ценная бумага / трофей только для продажи на ярмарке
											</span>
										) : perk ? (
											<span className={hasTeamPerk ? styles.tipMeta : styles.tipWarn}>
												{hasTeamPerk
													? `Можно применить в бою (${perk.name})`
													: `Некому применить в бою — нет навыка «${perk.name}»`}
											</span>
										) : null}
									</div>
								);
								return (
									<Tooltip
										key={`sell-${item.code}`}
										label={tip}
										multiline
										maw={310}
										withArrow
										events={{ hover: true, focus: true, touch: true }}
										styles={FAIR_TOOLTIP_STYLES}
									>
										<span className={styles.cardWrap}>
											<button
												type="button"
												className={`${styles.card} ${styles.cardOwn}${selectedSell === item.code ? ` ${styles.cardSelectedOwn}` : ''}`}
												disabled={!isMyTurn || busy}
												onClick={() => {
													setSelectedSell(item.code);
													setSelectedShop(null);
												}}
											>
												<span className={styles.cardTop}>
													<ItemGlyph
														code={item.code}
														category={category}
														tier={tier}
														quantity={quantity}
														size={44}
														title={item.name}
													/>
													<span className={styles.cardName} style={rarityStyle}>
														{item.name}
													</span>
												</span>
												<span className={styles.priceOwn}>Продать · +{item.sellPrice}</span>
												<span className={styles.cardPerk}>
													{sellOnly ? 'Только продажа' : categoryLabel(category)}
												</span>
											</button>
										</span>
									</Tooltip>
								);
							})}
						</div>
					)}
				</section>

				<div className={styles.actions}>
					<Button
						color="crimson"
						loading={busy}
						disabled={!canBuy}
						onClick={() => selectedBuy && onBuy(selectedBuy.code)}
					>
						{selectedBuy ? `Купить за ${selectedBuy.buyPrice}` : 'Купить'}
					</Button>
					<Button
						variant="light"
						color="moss"
						loading={busy}
						disabled={!canSell}
						onClick={() => selectedSellEntry && onSell(selectedSellEntry.code)}
					>
						{selectedSellEntry ? `Продать за +${selectedSellEntry.sellPrice}` : 'Продать'}
					</Button>
					<Button
						variant="light"
						color="brand"
						loading={busy}
						disabled={!isMyTurn || mySell.length === 0}
						onClick={onSellAll}
					>
						Продать всё
					</Button>
					<Button variant="default" loading={busy} disabled={!isMyTurn} onClick={onStop}>
						Закончить торги
					</Button>
				</div>
			</section>
			{fly ? (
				<span
					key={fly.seq}
					className={`${styles.fly} ${fly.buyerTeam === 0 ? styles.flyHost : styles.flyGuest}`}
					aria-hidden
					onAnimationEnd={() => setFly(null)}
				>
					<ItemGlyph code={fly.code} category={fly.category} tier={fly.tier} size={56} />
				</span>
			) : null}
		</>
	);
}

export { styles as battleFairStyles };
