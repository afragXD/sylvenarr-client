import { Anchor, Button, Stack, Text } from '@mantine/core';
import { Link, useNavigate, useParams } from '@tanstack/react-router';
import { useUnit } from 'effector-react';
import { KeyRound } from 'lucide-react';
import { useEffect, useState } from 'react';

import { $player, $sessionChecked } from '@/entities/player';
import { joinTournamentByCode } from '@/entities/tournament';
import { ApiError } from '@/shared/api/http';
import { setAuthRedirect } from '@/shared/lib/authRedirect';
import { getSceneUrl } from '@/shared/lib/staticUrl';
import { FiligreePlaque } from '@/shared/ui/Filigree';
import { PageFrame } from '@/shared/ui/PageFrame';

/**
 * Страница прямого перехода по секретной инвайт-ссылке закрытого турнира (/tournaments/join/:inviteCode).
 */
export const TournamentJoinByCodePage = () => {
	const { inviteCode } = useParams({ from: '/tournaments/join/$inviteCode' });
	const navigate = useNavigate();
	const player = useUnit($player);
	const sessionChecked = useUnit($sessionChecked);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (sessionChecked && !player) {
			setAuthRedirect(`/tournaments/join/${encodeURIComponent(inviteCode)}`);
		}
	}, [inviteCode, player, sessionChecked]);

	const handleJoin = async () => {
		if (!player || busy) {
			return;
		}
		setBusy(true);
		setError(null);
		try {
			const tournament = await joinTournamentByCode(inviteCode);
			void navigate({ to: '/tournaments/$slug', params: { slug: tournament.slug } });
		} catch (err) {
			setError(
				err instanceof ApiError ? err.message : 'Не удалось вступить в турнир по этому коду',
			);
		} finally {
			setBusy(false);
		}
	};

	return (
		<PageFrame
			eyebrow="Закрытый турнир"
			title="Приглашение по коду"
			lead={`Код приглашения: ${inviteCode.toUpperCase()}`}
			scene={getSceneUrl('larian-colosseum.webp')}
		>
			<FiligreePlaque padded>
				<Stack gap="md">
					{!sessionChecked ? (
						<Text c="var(--app-text-muted)">Проверка сессии…</Text>
					) : !player ? (
						<>
							<Text size="sm" c="var(--app-text-muted)">
								Войдите в свой аккаунт, чтобы принять приглашение в закрытый турнир.
							</Text>
							<Button component={Link} to="/sign-in" color="brand">
								Войти в игру
							</Button>
						</>
					) : (
						<>
							<Text size="sm">
								Вы входите как <strong>{player.displayName}</strong>. Нажмите кнопку ниже, чтобы
								занять слот в закрытом турнире.
							</Text>
							{error ? (
								<Text size="sm" c="red" role="alert">
									{error}
								</Text>
							) : null}
							<Button
								color="brand"
								leftSection={<KeyRound size={16} aria-hidden />}
								loading={busy}
								onClick={() => void handleJoin()}
							>
								Принять приглашение и вступить
							</Button>
						</>
					)}
					<Anchor component={Link} to="/tournaments" size="sm" c="brand">
						← Ко всем турнирам
					</Anchor>
				</Stack>
			</FiligreePlaque>
		</PageFrame>
	);
};
