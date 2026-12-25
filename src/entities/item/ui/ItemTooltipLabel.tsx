import { categoryLabel } from '../model/labels';
import { tierRarity, tierRarityTitle } from '../model/tierRarity';
import styles from './ItemTooltipLabel.module.css';

export const ITEM_TOOLTIP_STYLES = {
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

type ItemTooltipLabelProps = {
	readonly name: string;
	readonly category: number;
	readonly tier: number;
	readonly quantity?: number;
	readonly description?: string | null;
	readonly metaPrefix?: string;
	readonly metaSuffix?: string;
	readonly buyPrice?: number;
	readonly sellPrice?: number;
	readonly note?: string | null;
	readonly noteTone?: 'neutral' | 'warn';
};

/**
 * Единое содержимое тултипа предмета для ярмарки (покупка/продажа) и боевой сумки.
 */
export function ItemTooltipLabel({
	name,
	category,
	tier,
	quantity = 1,
	description,
	metaPrefix,
	metaSuffix,
	buyPrice,
	sellPrice,
	note,
	noteTone = 'neutral',
}: ItemTooltipLabelProps) {
	const rarity = tierRarity(tier);
	const rarityStyle = rarity.color ? { color: rarity.color } : undefined;
	const metaParts = [
		metaPrefix,
		categoryLabel(category),
		`${tierRarityTitle(tier)} (ранг ${tier})`,
		metaSuffix,
	].filter(Boolean);

	return (
		<div className={styles.tip}>
			<strong style={rarityStyle}>
				{name}
				{quantity > 1 ? ` ×${quantity}` : ''}
			</strong>
			<span className={styles.meta}>{metaParts.join(' · ')}</span>
			{description ? <span>{description}</span> : null}
			{typeof buyPrice === 'number' ? (
				<span className={styles.buyPrice}>Цена покупки: {buyPrice} золота</span>
			) : null}
			{typeof sellPrice === 'number' ? (
				<span className={styles.sellPrice}>Выручка при продаже: +{sellPrice} золота</span>
			) : null}
			{note ? (
				<span className={noteTone === 'warn' ? styles.warn : styles.meta}>{note}</span>
			) : null}
		</div>
	);
}
