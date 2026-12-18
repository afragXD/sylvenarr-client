import { Badge, Box, Group, SimpleGrid, Stack, Text, Title } from '@mantine/core';

import { classStartingPerks, perkName } from '@/entities/item';

import { formatBaseResistsLine } from '../model/heroBaseResists';
import { isTransformForm } from '../model/heroKinds';
import type { HeroClass } from '../model/types';
import { HeroImage } from './HeroImage';
import { HeroRoleTags } from './HeroRoleTags';

type NumericStatKey =
	| 'health'
	| 'damage'
	| 'armor'
	| 'initiative'
	| 'dodge'
	| 'luck'
	| 'morale'
	| 'mana'
	| 'power'
	| 'accuracy'
	| 'gold'
	| 'size';

const statRows: ReadonlyArray<{ key: NumericStatKey; label: string }> = [
	{ key: 'health', label: 'Здоровье' },
	{ key: 'damage', label: 'Урон' },
	{ key: 'armor', label: 'Броня' },
	{ key: 'initiative', label: 'Инициатива' },
	{ key: 'dodge', label: 'Уклонение' },
	{ key: 'luck', label: 'Удача' },
	{ key: 'morale', label: 'Мораль' },
	{ key: 'mana', label: 'Мана' },
	{ key: 'power', label: 'Сила магии' },
	{ key: 'accuracy', label: 'Точность' },
	{ key: 'gold', label: 'Золото' },
	{ key: 'size', label: 'Слоты' },
];

type HeroBriefContentProps = {
	hero: HeroClass;
};

/**
 * Краткая карточка героя для модалки draft.
 */
export const HeroBriefContent = ({ hero }: HeroBriefContentProps) => {
	const resistsLine = formatBaseResistsLine(hero.code);
	return (
		<Group align="stretch" gap="lg" wrap="wrap" preventGrowOverflow={false} w="100%">
			<Box w={{ base: '100%', sm: 200 }} maw={220} style={{ flexShrink: 0, aspectRatio: '7 / 9' }}>
				<HeroImage
					code={hero.code}
					alt={hero.displayName}
					variant="character"
					w="100%"
					h="100%"
					radius={0}
					bg="transparent"
				/>
			</Box>
			<Stack gap="md" style={{ flex: '1 1 280px', minWidth: 0 }}>
				<Stack gap={8}>
					<Group gap="sm" align="center">
						<Title order={2}>{hero.displayName}</Title>
						{hero.isPlayable ? (
							<Badge color="brand" variant="light" radius={0} tt="none">
								Основной герой
							</Badge>
						) : isTransformForm(hero.code) ? (
							<Badge color="gray" variant="outline" radius={0} tt="none">
								Боевой облик
							</Badge>
						) : (
							<Badge color="gray" variant="outline" radius={0} tt="none">
								Призываемое существо
							</Badge>
						)}
					</Group>
					<HeroRoleTags tags={hero.tags ?? []} />
					{hero.description ? (
						<Text size="sm" style={{ lineHeight: 1.55 }}>
							{hero.description}
						</Text>
					) : null}
					{hero.roleSummary ? (
						<Text size="sm" c="var(--app-text-muted)" style={{ lineHeight: 1.5 }}>
							{hero.roleSummary}
						</Text>
					) : null}
				</Stack>
				<SimpleGrid cols={{ base: 2, sm: 3 }} spacing="xs">
					{statRows.map((stat) => (
						<Box key={stat.key} className="sylvenarr-stat-cell">
							<Text className="sylvenarr-stat-cell__label">{stat.label}</Text>
							<Text
								className="sylvenarr-stat-cell__value"
								style={{ fontVariantNumeric: 'tabular-nums' }}
							>
								{hero[stat.key]}
							</Text>
						</Box>
					))}
				</SimpleGrid>
				{resistsLine ? (
					<Text size="xs" c="var(--app-text-muted)" style={{ lineHeight: 1.5 }}>
						Защита от стихий и чар: {resistsLine}
					</Text>
				) : null}
				{hero.isPlayable ? (
					<Text size="xs" c="var(--app-text-muted)" style={{ lineHeight: 1.5 }}>
						Особые навыки на старте (с лавкой снаряжения):{' '}
						{classStartingPerks(hero.code).map(perkName).join(', ')}
					</Text>
				) : null}
			</Stack>
		</Group>
	);
};
