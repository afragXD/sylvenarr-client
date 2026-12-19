import { Anchor, Stack, Text } from '@mantine/core';
import { Link, useNavigate } from '@tanstack/react-router';
import { useUnit } from 'effector-react';
import { useState } from 'react';

import { $player, $sessionChecked } from '@/entities/player';
import { type CreateTournamentPayload, createTournament } from '@/entities/tournament';
import { ApiError } from '@/shared/api/http';
import { isStaffRole } from '@/shared/lib/staffRole';
import { getSceneUrl } from '@/shared/lib/staticUrl';
import { PageFrame } from '@/shared/ui/PageFrame';

import { AdminTournamentForm } from './AdminTournamentForm';

/**
 * Страница создания нового турнира (/admin/tournaments/new).
 */
export const AdminTournamentCreatePage = () => {
	const navigate = useNavigate();
	const player = useUnit($player);
	const sessionChecked = useUnit($sessionChecked);
	const isStaff = isStaffRole(player?.role);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);

	if (!sessionChecked) {
		return (
			<PageFrame width="wide" eyebrow="Кабинет организатора" title="Новый турнир">
				<Text c="var(--app-text-muted)">Проверка прав…</Text>
			</PageFrame>
		);
	}

	if (!isStaff) {
		return (
			<PageFrame width="wide" eyebrow="Кабинет организатора" title="Недостаточно прав">
				<Text c="red">Создавать турниры могут только администраторы и креаторы.</Text>
			</PageFrame>
		);
	}

	const handleSubmit = async (payload: CreateTournamentPayload) => {
		setBusy(true);
		setError(null);
		try {
			const created = await createTournament(payload);
			void navigate({ to: '/admin/tournaments/$id', params: { id: created.id } });
		} catch (err) {
			setError(err instanceof ApiError ? err.message : 'Не удалось создать турнир');
		} finally {
			setBusy(false);
		}
	};

	return (
		<PageFrame
			width="wide"
			eyebrow="Кабинет организатора"
			title="Создать турнир"
			lead="Настройте формат, даты проведения, доступ (открытый или закрытый) и правила боёв."
			scene={getSceneUrl('larian-colosseum.webp')}
		>
			<Stack gap="lg">
				<Anchor component={Link} to="/admin/tournaments" c="brand" fw={600} size="sm">
					← К списку турниров
				</Anchor>
				<AdminTournamentForm
					submitLabel="Создать турнир"
					busy={busy}
					error={error}
					onSubmit={(payload) => void handleSubmit(payload)}
				/>
			</Stack>
		</PageFrame>
	);
};
