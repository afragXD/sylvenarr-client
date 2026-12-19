import { Badge, Button, Group, Stack, Text } from '@mantine/core';
import { Link } from '@tanstack/react-router';
import { Check, Lock, X } from 'lucide-react';
import { useState } from 'react';

import {
	formatTournamentDateTime,
	type MyTournamentInvite,
	myInvitesRequested,
	respondToTournamentInvite,
	TOURNAMENT_INVITE_STATUS_LABELS,
} from '@/entities/tournament';
import { ApiError } from '@/shared/api/http';
import { FiligreePlaque } from '@/shared/ui/Filigree';

type MyInvitesListProps = {
	invites: MyTournamentInvite[];
	onAccepted?: (slug: string) => void;
};

/**
 * Список входящих приглашений текущего игрока в закрытые турниры.
 */
export const MyInvitesList = ({ invites, onAccepted }: MyInvitesListProps) => {
	const [busyId, setBusyId] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);

	const handleRespond = async (invite: MyTournamentInvite, action: 'accept' | 'decline') => {
		setBusyId(invite.id);
		setError(null);
		try {
			await respondToTournamentInvite({ inviteId: invite.id, action });
			myInvitesRequested();
			if (action === 'accept') {
				onAccepted?.(invite.tournament.slug);
			}
		} catch (err) {
			setError(err instanceof ApiError ? err.message : 'Не удалось обработать приглашение');
		} finally {
			setBusyId(null);
		}
	};

	if (invites.length === 0) {
		return (
			<FiligreePlaque padded>
				<Text size="sm" c="var(--app-text-muted)">
					У вас пока нет приглашений в закрытые турниры.
				</Text>
			</FiligreePlaque>
		);
	}

	return (
		<Stack gap="md">
			{error ? (
				<Text size="sm" c="red" role="alert">
					{error}
				</Text>
			) : null}
			{invites.map((invite) => {
				const isPending = invite.status === 'pending';
				const canAccept = isPending && invite.tournament.status === 'registration';
				return (
					<FiligreePlaque key={invite.id} padded>
						<Group justify="space-between" align="flex-start" wrap="wrap" gap="md">
							<Stack gap={6} style={{ flex: 1, minWidth: 220 }}>
								<Group gap="xs" wrap="wrap">
									<Badge
										size="sm"
										radius="xs"
										variant="light"
										color="brand"
										leftSection={<Lock size={12} aria-hidden />}
									>
										Приглашение
									</Badge>
									<Badge
										size="sm"
										radius="xs"
										variant="light"
										color={
											invite.status === 'accepted'
												? 'moss'
												: invite.status === 'pending'
													? 'brand'
													: 'dark'
										}
									>
										{TOURNAMENT_INVITE_STATUS_LABELS[invite.status]}
									</Badge>
								</Group>
								<Text
									component={Link}
									to={`/tournaments/${invite.tournament.slug}`}
									fw={700}
									style={{
										fontFamily: 'var(--font-display, serif)',
										fontSize: '1.25rem',
										textDecoration: 'none',
										color: 'var(--app-text)',
									}}
								>
									{invite.tournament.title}
								</Text>
								<Text size="xs" c="var(--app-text-muted)">
									Пригласил: {invite.invitedBy.displayName} · Старт:{' '}
									{formatTournamentDateTime(invite.tournament.startsAt)} · Участников:{' '}
									{invite.tournament.participantsCount}/{invite.tournament.maxParticipants}
								</Text>
								{invite.message ? (
									<Text size="sm" fs="italic" c="var(--app-text)">
										«{invite.message}»
									</Text>
								) : null}
							</Stack>
							<Group gap="xs">
								{canAccept ? (
									<>
										<Button
											size="sm"
											color="brand"
											leftSection={<Check size={15} aria-hidden />}
											loading={busyId === invite.id}
											onClick={() => void handleRespond(invite, 'accept')}
										>
											Принять участие
										</Button>
										<Button
											size="sm"
											variant="default"
											leftSection={<X size={15} aria-hidden />}
											disabled={busyId === invite.id}
											onClick={() => void handleRespond(invite, 'decline')}
										>
											Отклонить
										</Button>
									</>
								) : (
									<Button
										component={Link}
										to={`/tournaments/${invite.tournament.slug}`}
										size="sm"
										variant="light"
										color="brand"
									>
										Открыть турнир
									</Button>
								)}
							</Group>
						</Group>
					</FiligreePlaque>
				);
			})}
		</Stack>
	);
};
