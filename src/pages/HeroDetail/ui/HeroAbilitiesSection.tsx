import { Anchor, Group, Stack, Text, Title } from '@mantine/core';
import { Link } from '@tanstack/react-router';
import { motion, useReducedMotion } from 'motion/react';

import {
	formatAbilityPreview,
	getAbilityPreview,
	getHeroAbilities,
	type HeroClass,
	previewCtxFromHero,
} from '@/entities/hero';
import { AbilityTags } from '@/features/battle';

import styles from './HeroAbilitiesSection.module.css';

const EASE_TOME: [number, number, number, number] = [0.16, 1, 0.3, 1];

const LIST_VARIANTS = {
	hidden: {},
	visible: {
		transition: {
			staggerChildren: 0.055,
			delayChildren: 0.04,
		},
	},
};

const ENTRY_VARIANTS = {
	hidden: { opacity: 0, y: 12 },
	visible: {
		opacity: 1,
		y: 0,
		transition: { duration: 0.36, ease: EASE_TOME },
	},
};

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
	const reduced = useReducedMotion();
	const doc = getHeroAbilities(code, isPlayable);
	const lvl = hero.lvl ?? 1;
	const ctx = previewCtxFromHero({ ...hero, lvl });
	const atLevelLabel = `на ${lvl} ур.`;
	const passivePreview = formatAbilityPreview(getAbilityPreview(code, 'passive', ctx), {
		atLevelLabel,
	});

	return (
		<motion.div
			key={code}
			variants={reduced ? undefined : LIST_VARIANTS}
			initial={reduced ? false : 'hidden'}
			animate="visible"
		>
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
					<motion.div
						className={`${styles.entry} ${styles.entryPassive}`}
						variants={reduced ? undefined : ENTRY_VARIANTS}
					>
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
					</motion.div>
				)}

				{doc.slots.map((slot) => {
					const numeric = formatAbilityPreview(getAbilityPreview(code, slot.slot, ctx), {
						atLevelLabel,
					});
					return (
						<motion.div
							key={slot.slot}
							className={styles.entry}
							variants={reduced ? undefined : ENTRY_VARIANTS}
						>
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
						</motion.div>
					);
				})}

				<Anchor component={Link} to="/heroes/effects" size="sm" c="brand" w="fit-content">
					Справочник всех боевых состояний →
				</Anchor>
			</Stack>
		</motion.div>
	);
};
