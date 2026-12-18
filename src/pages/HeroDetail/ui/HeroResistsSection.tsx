import { Group, Stack, Text, Title } from '@mantine/core';

import {
	formatBaseResistPercent,
	formatBaseWardCharges,
	getHeroBaseResists,
	listBasePercentResists,
	listBaseWards,
} from '@/entities/hero';
import { ElementIcon, WardIcon } from '@/features/battle';
import { FiligreePlaque } from '@/shared/ui/Filigree';

type HeroResistsSectionProps = {
	code: string;
};

/**
 * Врождённая защита героя от стихий и чар в пергаментно-золотой оправе.
 */
export const HeroResistsSection = ({ code }: HeroResistsSectionProps) => {
	const resists = getHeroBaseResists(code);
	if (resists.length === 0) {
		return null;
	}
	const wards = listBaseWards(resists);
	const percents = listBasePercentResists(resists);
	return (
		<FiligreePlaque>
			<Stack gap="md" p="lg">
				<Title
					order={2}
					style={{
						fontFamily: 'var(--font-display, Georgia, serif)',
						fontSize: '1.5rem',
						fontWeight: 700,
					}}
				>
					Защита от стихий и чар
				</Title>
				{wards.length > 0 ? (
					<Stack gap={8}>
						<Text size="sm" fw={600} c="var(--gold-bright)">
							Щиты-обереги (полностью поглощают срабатывания)
						</Text>
						<Group gap={8} wrap="wrap">
							{wards.map((resist) => {
								const charges = formatBaseWardCharges(resist);
								return (
									<Group
										key={`ward-${resist.source}`}
										gap={6}
										wrap="nowrap"
										className="sylvenarr-stat-cell"
										title={`Оберег — ${resist.label}${charges ? `: ${charges}` : ''}`}
										aria-label={`Оберег — ${resist.label}${charges ? ` · ${charges}` : ''}`}
									>
										<WardIcon source={resist.source} size={14} />
										<Text size="xs" c="var(--text-sand)">
											{resist.label}
										</Text>
										{charges ? (
											<Text size="sm" fw={700} style={{ fontVariantNumeric: 'tabular-nums' }}>
												{charges}
											</Text>
										) : null}
									</Group>
								);
							})}
						</Group>
					</Stack>
				) : null}
				{percents.length > 0 ? (
					<Stack gap={8}>
						<Text size="sm" fw={600} c="var(--text-sand)">
							Врождённая устойчивость
						</Text>
						<Group gap={8} wrap="wrap">
							{percents.map((resist) => {
								const percent = formatBaseResistPercent(resist);
								return (
									<Group
										key={`resist-${resist.source}`}
										gap={6}
										wrap="nowrap"
										className="sylvenarr-stat-cell"
										title={`${resist.label}: ${percent}`}
										aria-label={`${resist.label}: ${percent}`}
									>
										<ElementIcon source={resist.source} size={12} />
										<Text size="xs" c="var(--text-sand)">
											{resist.label}
										</Text>
										<Text size="sm" fw={700} style={{ fontVariantNumeric: 'tabular-nums' }}>
											{percent}
										</Text>
									</Group>
								);
							})}
						</Group>
					</Stack>
				) : null}
			</Stack>
		</FiligreePlaque>
	);
};
