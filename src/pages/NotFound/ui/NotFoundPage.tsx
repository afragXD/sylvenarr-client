import { Group, Stack, Text } from '@mantine/core';

import { FiligreePlaque } from '@/shared/ui/Filigree';
import { OrnateLink } from '@/shared/ui/OrnateButton';
import { PageFrame } from '@/shared/ui/PageFrame';

/**
 * Страница 404 в эстетике «Золото, Пергамент и Алая Печать».
 */
export const NotFoundPage = () => {
	return (
		<PageFrame width="form">
			<FiligreePlaque tone="crimson">
				<Stack gap="lg" p="xl">
					<Stack gap={8}>
						<Text
							size="xs"
							c="var(--gold-brass)"
							tt="uppercase"
							fw={700}
							style={{ fontFamily: 'var(--font-display, serif)', letterSpacing: '0.16em' }}
						>
							Страница 404 · Тропа обрывается
						</Text>
						<h1
							style={{
								margin: 0,
								fontFamily: 'var(--font-display)',
								fontSize: 'clamp(2.2rem, 4.5vw, 3.2rem)',
								fontWeight: 700,
								lineHeight: 1.06,
							}}
						>
							Здесь нет ни арены, ни таверны
						</h1>
						<Text c="var(--text-sand)" style={{ lineHeight: 1.6 }}>
							Запрошенная страница отсутствует или была перенесена. Вернитесь к вратам главной арены
							или откройте книгу героев Сильвенарра.
						</Text>
					</Stack>
					<Group gap="sm">
						<OrnateLink to="/" variant="crimson">
							На главную
						</OrnateLink>
						<OrnateLink to="/heroes" variant="outline">
							Книга героев
						</OrnateLink>
					</Group>
				</Stack>
			</FiligreePlaque>
		</PageFrame>
	);
};
