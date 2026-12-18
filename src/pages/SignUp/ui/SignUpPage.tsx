import { Anchor, Button, Stack, Text, TextInput, Title } from '@mantine/core';
import { Link } from '@tanstack/react-router';
import { type FormEvent, useState } from 'react';

import { FiligreePlaque } from '@/shared/ui/Filigree';
import { PageFrame } from '@/shared/ui/PageFrame';

/**
 * Страница создания аккаунта (быстрый вход доступен на /sign-in).
 */
export const SignUpPage = () => {
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [notice, setNotice] = useState<string | null>(null);

	const handleSubmit = (event: FormEvent) => {
		event.preventDefault();
		setNotice(
			'Регистрация по почте скоро откроется. Сейчас войти можно в один клик на странице входа.',
		);
	};

	return (
		<PageFrame width="form" eyebrow="Врата арены" title="Создание аккаунта">
			<FiligreePlaque>
				<Stack p="xl" gap="md">
					<Stack gap={6}>
						<Title order={2}>Новый профиль игрока</Title>
						<Text c="var(--text-sand)">
							Отдельная регистрация по почте появится в ближайшем обновлении — пока используйте
							быстрый вход на странице входа.
						</Text>
					</Stack>
					<form onSubmit={handleSubmit}>
						<Stack gap="md">
							<TextInput
								label="Почта"
								type="email"
								autoComplete="email"
								required
								value={email}
								onChange={(event) => setEmail(event.currentTarget.value)}
								placeholder="you@example.com"
							/>
							<TextInput
								label="Пароль"
								type="password"
								autoComplete="new-password"
								required
								value={password}
								onChange={(event) => setPassword(event.currentTarget.value)}
								placeholder="Минимум 8 символов"
							/>
							<Button className="sylvenarr-plate-btn" type="submit" color="brand">
								Создать аккаунт
							</Button>
							{notice && (
								<Text size="sm" c="brand" role="status">
									{notice}
								</Text>
							)}
							<Text size="sm" c="var(--text-sand)">
								Готовы к бою?{' '}
								<Anchor component={Link} to="/sign-in" c="brand" fw={600}>
									Перейти ко входу
								</Anchor>
							</Text>
						</Stack>
					</form>
				</Stack>
			</FiligreePlaque>
		</PageFrame>
	);
};
