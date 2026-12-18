import { Anchor, Group, Stack, Text, Title } from '@mantine/core';
import { Link } from '@tanstack/react-router';

import {
	formatAbilityPreview,
	getAbilityPreview,
	getHeroAbilities,
	type HeroClass,
	previewCtxFromHero,
} from '@/entities/hero';
import { AbilityTags } from '@/features/battle';

import styles from './HeroAbilitiesSection.module.css';

type HeroAbilitiesSectionProps = {
	code: string;
	isPlayable: boolean;
	/** Статы (уже на выбранном уровне) для числового превью. */
	hero: Pick<HeroClass, 'damage' | 'power' | 'health' | 'luck' | 'gold'> & {
		lvl?: number;
	};
};

/**
 * Пассивка и слоты способностей на карточке героя.
 */
export const HeroAbilitiesSection = ({ code, isPlayable, hero }: HeroAbilitiesSectionProps) => {
	const doc = getHeroAbilities(code, isPlayable);
	const lvl = hero.lvl ?? 1;
	const ctx = previewCtxFromHero({ ...hero, lvl });
	const atLevelLabel = `на ${lvl} ур.`;
	const passivePreview = formatAbilityPreview(getAbilityPreview(code, 'passive', ctx), {
		atLevelLabel,
	});

	return (
		<Stack gap="md" className={styles.section}>
			<Title order={2} className={styles.heading}>
				Способности и приёмы
			</Title>

			{doc.summonNote && (
				<Text size="sm" c="var(--text-sand)" style={{ lineHeight: 1.55 }}>
					{doc.summonNote}
				</Text>
			)}

			{doc.passive && (
				<div className={`${styles.entry} ${styles.entryPassive}`}>
					<Text size="xs" className={styles.passiveKicker}>
						Врождённая особенность
					</Text>
					<Text size="md" fw={600} c="var(--gold-bright)">
						{doc.passive.title}
					</Text>
					<Text size="sm" c="var(--text-vellum)" style={{ lineHeight: 1.55 }}>
						{doc.passive.body}
					</Text>
					{doc.passive.mechanics && (
						<Text size="xs" c="var(--text-sand)" mt={4} style={{ lineHeight: 1.5 }}>
							{doc.passive.mechanics}
						</Text>
					)}
					{passivePreview ? (
						<Text
							size="xs"
							c="var(--gold-bright)"
							mt={4}
							style={{ lineHeight: 1.45, fontVariantNumeric: 'tabular-nums' }}
						>
							{passivePreview}
						</Text>
					) : null}
				</div>
			)}

			{doc.slots.map((slot) => {
				const numeric = formatAbilityPreview(getAbilityPreview(code, slot.slot, ctx), {
					atLevelLabel,
				});
				return (
					<div key={slot.slot} className={styles.entry}>
						<Group gap={8} wrap="wrap" style={{ minWidth: 0 }}>
							<span className={styles.slotNum}>Приём {slot.slot}</span>
							<Text size="md" fw={600} c="var(--text-vellum)" style={{ minWidth: 0 }}>
								{slot.title}
							</Text>
							<AbilityTags tags={slot.tags} />
						</Group>
						<Text size="sm" c="var(--text-vellum)" style={{ lineHeight: 1.55 }}>
							{slot.body}
						</Text>
						<Text size="xs" c="var(--text-sand)" mt={4} style={{ lineHeight: 1.5 }}>
							{slot.mechanics}
						</Text>
						{numeric ? (
							<Text
								size="xs"
								c="var(--gold-bright)"
								mt={4}
								style={{ lineHeight: 1.45, fontVariantNumeric: 'tabular-nums' }}
							>
								{numeric}
							</Text>
						) : null}
					</div>
				);
			})}

			<Anchor component={Link} to="/heroes/effects" size="sm" c="brand" w="fit-content">
				Справочник всех боевых состояний →
			</Anchor>
		</Stack>
	);
};
