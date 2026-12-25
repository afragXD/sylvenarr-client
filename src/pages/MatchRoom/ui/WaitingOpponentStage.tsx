import { Box, Button, Group, Loader, Stack, Text } from '@mantine/core';
import { Check, Link2 } from 'lucide-react';
import { useEffect, useState } from 'react';

import { formatRulesPlain, type Match, type MatchDraftPick } from '@/entities/match';
import { absoluteUrl } from '@/shared/constants';
import { InviteCodeChip } from '@/shared/ui/InviteCodeChip';
import { PlayerIdentity } from '@/shared/ui/PlayerAvatar';

import { formatWaitClock } from '../model/matchRoomFrame';
import draftStyles from './MatchRoomDraft.module.css';

export type SquadsSnapshot = {
	readonly hostName: string;
	readonly guestName: string;
	readonly hostPicks: MatchDraftPick[];
	readonly guestPicks: MatchDraftPick[];
};

const SquadPreview = ({
	title,
	picks,
	fallbackUnits,
}: {
	readonly title: string;
	readonly picks: MatchDraftPick[];
	readonly fallbackUnits?: ReadonlyArray<{
		displayName: string;
		heroClassCode: string;
		id?: string;
	}>;
}) => {
	const items =
		picks.length > 0
			? picks.map((pick) => ({
					key: pick.id,
					name: pick.displayName === 'Скрыто' || !pick.heroClassCode ? 'Скрыто' : pick.displayName,
				}))
			: (fallbackUnits ?? []).map((unit) => ({
					key: unit.id ?? `${unit.heroClassCode}-${unit.displayName}`,
					name: unit.displayName,
				}));
	return (
		<Box>
			<Text fw={700} mb={6}>
				{title}
			</Text>
			<ul className={draftStyles.squadsReadyList}>
				{items.length === 0 ? (
					<li>
						<Text size="sm" c="var(--app-text-muted)">
							—
						</Text>
					</li>
				) : (
					items.map((item) => (
						<li key={item.key}>
							<Text size="sm">{item.name}</Text>
						</li>
					))
				)}
			</ul>
		</Box>
	);
};

export const SquadsReadyOverlay = ({
	snapshot,
	battleUnits,
}: {
	readonly snapshot: SquadsSnapshot;
	readonly battleUnits?: ReadonlyArray<{
		displayName: string;
		heroClassCode: string;
		id?: string;
		team: number;
	}>;
}) => (
	<output className={draftStyles.squadsReady} aria-live="polite">
		<div className={draftStyles.squadsReadyCard}>
			<h2 className={draftStyles.squadsReadyTitle}>Отряды собраны</h2>
			<div className={draftStyles.squadsReadyTeams}>
				<SquadPreview
					title={snapshot.hostName}
					picks={snapshot.hostPicks}
					fallbackUnits={battleUnits?.filter((unit) => unit.team === 0)}
				/>
				<SquadPreview
					title={snapshot.guestName}
					picks={snapshot.guestPicks}
					fallbackUnits={battleUnits?.filter((unit) => unit.team === 1)}
				/>
			</div>
		</div>
	</output>
);

/** AC-7: живой таймер ожидания + копия ссылки-приглашения. */
export const WaitingOpponentPanel = ({ match }: { readonly match: Match }) => {
	const [elapsedSec, setElapsedSec] = useState(() => {
		const started = Date.parse(match.createdAt);
		return Number.isFinite(started) ? Math.max(0, (Date.now() - started) / 1000) : 0;
	});
	const [linkCopied, setLinkCopied] = useState(false);

	useEffect(() => {
		const started = Date.parse(match.createdAt);
		if (!Number.isFinite(started)) {
			return;
		}
		const tick = () => setElapsedSec(Math.max(0, (Date.now() - started) / 1000));
		tick();
		const id = window.setInterval(tick, 1000);
		return () => window.clearInterval(id);
	}, [match.createdAt]);

	const inviteUrl = absoluteUrl(`/lobby?code=${encodeURIComponent(match.inviteCode)}`);

	const handleCopyLink = async () => {
		try {
			await navigator.clipboard.writeText(inviteUrl);
			setLinkCopied(true);
			window.setTimeout(() => setLinkCopied(false), 1600);
		} catch {
			/* ignore clipboard errors */
		}
	};

	return (
		<Box className="sylvenarr-panel" maw={520}>
			<Stack gap="sm">
				<Group gap="sm" align="center" wrap="nowrap">
					<Loader color="brand" size="sm" type="dots" />
					<Text fw={600} style={{ fontVariantNumeric: 'tabular-nums' }}>
						ждём соперника · {formatWaitClock(elapsedSec)}
					</Text>
				</Group>
				<Text size="sm" c="var(--app-text-muted)">
					Передайте ссылку или код другу. После входа начнётся набор отряда — ходит игрок 1.
				</Text>
				{match.rules && (
					<Text size="sm" c="var(--app-text-muted)">
						{formatRulesPlain(match.rules)}
					</Text>
				)}
				<InviteCodeChip code={match.inviteCode} />
				<Button
					variant="light"
					color="brand"
					leftSection={
						linkCopied ? <Check size={16} aria-hidden /> : <Link2 size={16} aria-hidden />
					}
					onClick={() => void handleCopyLink()}
				>
					{linkCopied ? 'Скопировано' : 'Скопировать ссылку'}
				</Button>
				<PlayerIdentity
					name={match.host.displayName}
					avatarUrl={match.host.avatarUrl}
					prefix="Игрок 1"
					size={28}
					muted
				/>
			</Stack>
		</Box>
	);
};
