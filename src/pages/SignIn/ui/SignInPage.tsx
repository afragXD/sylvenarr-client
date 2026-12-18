import {
	Alert,
	Button,
	Divider,
	Group,
	PasswordInput,
	Stack,
	Text,
	TextInput,
} from '@mantine/core';
import { useForm } from '@tanstack/react-form';
import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { useUnit } from 'effector-react';
import { ShieldCheck, Sparkles, Swords } from 'lucide-react';
import { useEffect, useState } from 'react';

import {
	$player,
	$sessionChecked,
	type AuthProvider,
	fetchAuthProviders,
	fetchCurrentPlayer,
	loginWithPassword,
	logoutFx,
	playerUpdated,
} from '@/entities/player';
import { ApiError } from '@/shared/api/http';
import { setAuthRedirect, takeAuthRedirect } from '@/shared/lib/authRedirect';
import { getSceneUrl } from '@/shared/lib/staticUrl';
import { RuneGateIcon } from '@/shared/ui/BrandMark';
import { FiligreePlaque } from '@/shared/ui/Filigree';
import { OrnateLink } from '@/shared/ui/OrnateButton';
import { OAuthProviderButton } from '@/shared/ui/oauth';
import { PageFrame } from '@/shared/ui/PageFrame';
import { PlayerIdentity } from '@/shared/ui/PlayerAvatar';

import { signInSchema } from '../model/signInSchema';

const goAfterSignIn = async (navigate: ReturnType<typeof useNavigate>): Promise<void> => {
	const redirect = takeAuthRedirect();
	if (redirect) {
		window.location.assign(redirect);
		return;
	}
	await navigate({ to: '/lobby' });
};

function fieldErrorMessage(errors: unknown[]): string | undefined {
	const first = errors[0];
	if (!first) {
		return undefined;
	}
	if (typeof first === 'string') {
		return first;
	}
	if (typeof first === 'object' && first !== null && 'message' in first) {
		const message = (first as { message: unknown }).message;
		return typeof message === 'string' ? message : undefined;
	}
	return undefined;
}

export const SignInPage = () => {
	const search = useSearch({ from: '/sign-in' });
	const navigate = useNavigate();
	const signedIn = useUnit($player);
	const sessionChecked = useUnit($sessionChecked);
	const authError = search.auth === 'error';
	const [providers, setProviders] = useState<AuthProvider[]>([]);
	const [loadError, setLoadError] = useState<string | null>(null);
	const [serverError, setServerError] = useState<string | null>(null);
	const [isLoggingOut, setIsLoggingOut] = useState(false);

	useEffect(() => {
		if (typeof search.redirect === 'string') {
			setAuthRedirect(search.redirect);
		}
	}, [search.redirect]);

	const form = useForm({
		defaultValues: {
			loginOrEmail: '',
			password: '',
		},
		validators: {
			onChange: signInSchema,
		},
		onSubmit: async ({ value }) => {
			setServerError(null);
			try {
				await loginWithPassword(value);
				const me = await fetchCurrentPlayer();
				if (!me) {
					setServerError('Не удалось подтвердить вход');
					return;
				}
				playerUpdated(me);
				await goAfterSignIn(navigate);
			} catch (err) {
				const message =
					err instanceof ApiError
						? err.message
						: err instanceof Error
							? err.message
							: 'Неверный логин или пароль';
				setServerError(message);
			}
		},
	});

	useEffect(() => {
		let mounted = true;
		void fetchAuthProviders()
			.then((items) => {
				if (mounted) {
					setProviders(items);
				}
			})
			.catch((err: unknown) => {
				if (mounted) {
					setLoadError(
						err instanceof Error ? err.message : 'Не удалось загрузить провайдеры входа',
					);
				}
			});
		return () => {
			mounted = false;
		};
	}, []);

	const handleSwitchAccount = async () => {
		setIsLoggingOut(true);
		try {
			await logoutFx();
		} catch {
			/* ignore */
		} finally {
			setIsLoggingOut(false);
		}
	};

	if (!sessionChecked) {
		return (
			<PageFrame width="form" eyebrow="Врата арены" title="Вход в игру">
				<FiligreePlaque>
					<Stack p="xl">
						<Text c="var(--app-text-muted)">Проверяем ваш профиль…</Text>
					</Stack>
				</FiligreePlaque>
			</PageFrame>
		);
	}

	if (signedIn) {
		return (
			<PageFrame width="form" eyebrow="Врата арены" title="Вы уже в игре">
				<FiligreePlaque tone="crimson">
					<Stack gap="lg" p="xl">
						<Group justify="space-between" wrap="wrap">
							<PlayerIdentity
								name={signedIn.displayName}
								avatarUrl={signedIn.avatarUrl}
								size={42}
							/>
							<OrnateLink to="/lobby" variant="crimson" size="sm">
								<Swords size={15} aria-hidden="true" />
								<span>В Зал поединков</span>
							</OrnateLink>
						</Group>
						<Text size="sm" c="var(--text-sand)">
							Хотите войти под другим именем?{' '}
							<button
								type="button"
								disabled={isLoggingOut}
								onClick={() => void handleSwitchAccount()}
								style={{
									background: 'none',
									border: 0,
									padding: 0,
									color: 'var(--gold-bright)',
									fontWeight: 600,
									textDecoration: 'underline',
									cursor: isLoggingOut ? 'wait' : 'pointer',
									font: 'inherit',
								}}
							>
								Выйти и сменить аккаунт
							</button>
						</Text>
					</Stack>
				</FiligreePlaque>
			</PageFrame>
		);
	}

	return (
		<PageFrame width="content">
			<div
				style={{
					display: 'grid',
					gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
					gap: 'clamp(1.5rem, 3.5vw, 2.5rem)',
					alignItems: 'stretch',
				}}
			>
				<FiligreePlaque>
					<div
						style={{
							height: '100%',
							backgroundImage: `linear-gradient(180deg, rgba(16, 12, 9, 0.72) 0%, rgba(10, 8, 7, 0.96) 100%), url(${getSceneUrl('larian-warhall.webp')})`,
							backgroundSize: 'cover',
							backgroundPosition: 'center',
						}}
					>
						<Stack justify="space-between" h="100%" p="xl" gap="xl">
							<Stack gap="md">
								<div style={{ color: 'var(--gold-bright)' }}>
									<RuneGateIcon size={42} />
								</div>
								<Text
									size="xs"
									c="var(--gold-brass)"
									tt="uppercase"
									fw={700}
									style={{ fontFamily: 'var(--font-display, serif)', letterSpacing: '0.14em' }}
								>
									Мир Сильвенарр · Врата арены
								</Text>
								<h1
									style={{
										margin: 0,
										fontFamily: 'var(--font-display)',
										fontSize: 'clamp(2.1rem, 3.8vw, 3rem)',
										fontWeight: 700,
										lineHeight: 1.05,
									}}
								>
									Войдите под своим знаменем
								</h1>
								<Text
									c="var(--text-sand)"
									style={{
										fontFamily: 'var(--font-serif, Georgia, serif)',
										fontSize: '1.14rem',
										lineHeight: 1.54,
									}}
								>
									Игровой профиль сохраняет ваш рейтинг с отметки 1500 очков, готовые составы
									отрядов и полную историю проведённых поединков.
								</Text>
							</Stack>

							<Stack gap="xs">
								<Group gap="xs" wrap="nowrap">
									<Swords size={15} color="var(--gold-bright)" />
									<Text size="sm" c="var(--text-vellum)">
										Дуэли с друзьями по шестизначному коду приглашения
									</Text>
								</Group>
								<Group gap="xs" wrap="nowrap">
									<Sparkles size={15} color="var(--gold-brass)" />
									<Text size="sm" c="var(--text-vellum)">
										27 уникальных героев, 115 артефактов и честные правила боя
									</Text>
								</Group>
								<Group gap="xs" wrap="nowrap">
									<ShieldCheck size={15} color="var(--emerald-life)" />
									<Text size="sm" c="var(--text-vellum)">
										Вход в один клик — без рекламы и сторонних счётчиков
									</Text>
								</Group>
							</Stack>
						</Stack>
					</div>
				</FiligreePlaque>

				<FiligreePlaque tone="crimson">
					<Stack gap="md" p="xl">
						<div>
							<Text
								size="xs"
								c="var(--gold-brass)"
								tt="uppercase"
								fw={700}
								style={{ fontFamily: 'var(--font-display, serif)', letterSpacing: '0.12em' }}
							>
								Личный профиль
							</Text>
							<h2
								style={{
									margin: '0.25rem 0 0',
									fontFamily: 'var(--font-display)',
									fontSize: '1.95rem',
									fontWeight: 700,
								}}
							>
								Вход в игру
							</h2>
						</div>

						{authError ? (
							<Alert color="red" title="Не удалось завершить быстрый вход" role="alert">
								Повторите попытку входа. Если ошибка сохраняется, войдите по логину и паролю.
							</Alert>
						) : null}

						{serverError ? (
							<Alert color="red" title="Не удалось войти" role="alert">
								{serverError}
							</Alert>
						) : null}

						{loadError ? (
							<Text c="red" size="sm" role="alert">
								{loadError}
							</Text>
						) : null}

						{providers.length > 0 ? (
							<>
								<Stack gap="xs">
									{providers.map((provider) => (
										<OAuthProviderButton
											key={provider.id}
											providerId={provider.id}
											label={provider.label}
											rememberRedirect={
												typeof search.redirect === 'string' ? search.redirect : undefined
											}
										/>
									))}
								</Stack>
								<Divider label="или по логину и паролю" labelPosition="center" />
							</>
						) : null}

						<form
							onSubmit={(event) => {
								event.preventDefault();
								event.stopPropagation();
								void form.handleSubmit();
							}}
						>
							<Stack gap="sm">
								<form.Field name="loginOrEmail">
									{(field) => {
										const error = field.state.meta.isTouched
											? fieldErrorMessage(field.state.meta.errors)
											: undefined;
										return (
											<TextInput
												id={field.name}
												name={field.name}
												label="Логин или почта"
												placeholder="player@sylvenarr"
												autoComplete="username"
												value={field.state.value}
												onBlur={field.handleBlur}
												onChange={(event) => field.handleChange(event.currentTarget.value)}
												error={error}
											/>
										);
									}}
								</form.Field>
								<form.Field name="password">
									{(field) => {
										const error = field.state.meta.isTouched
											? fieldErrorMessage(field.state.meta.errors)
											: undefined;
										return (
											<PasswordInput
												id={field.name}
												name={field.name}
												label="Пароль"
												autoComplete="current-password"
												value={field.state.value}
												onBlur={field.handleBlur}
												onChange={(event) => field.handleChange(event.currentTarget.value)}
												error={error}
												visibilityToggleButtonProps={{
													'aria-label': 'Показать пароль',
												}}
											/>
										);
									}}
								</form.Field>
								<form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting]}>
									{([canSubmit, isSubmitting]) => (
										<Button
											type="submit"
											className="sylvenarr-plate-btn"
											color="brand"
											size="md"
											mt="xs"
											fullWidth
											disabled={!canSubmit}
											loading={isSubmitting}
										>
											Войти в игру
										</Button>
									)}
								</form.Subscribe>
							</Stack>
						</form>

						<Text size="xs" c="var(--text-ash)">
							Продолжая вход, вы соглашаетесь с использованием технической cookie для входа (
							<Link to="/privacy" style={{ color: 'var(--gold-bright)' }}>
								политика конфиденциальности
							</Link>
							).
						</Text>
					</Stack>
				</FiligreePlaque>
			</div>
		</PageFrame>
	);
};
