import { Badge, Box, Button, Group, SimpleGrid, Stack, Text } from '@mantine/core';
import { Bot } from 'lucide-react';
import type { ReactNode } from 'react';

import type { HeroClass } from '@/entities/hero';
import type { Match, MatchDraftPick } from '@/entities/match';
import { DraftHeroCard, DraftRowDropZone } from '@/features/draft';
import { PlayerIdentity } from '@/shared/ui/PlayerAvatar';

import draftStyles from './MatchRoomDraft.module.css';

export const ROW_FRONT = 0;
export const ROW_BACK = 1;

const TeamPanel = ({
	title,
	ownerPlayerId,
	size,
	cap,
	projectedSize,
	picks,
	isTurn,
	acceptDrops,
	canDragUnits,
	mirrorRows = false,
}: {
	readonly title: ReactNode;
	readonly ownerPlayerId: string;
	readonly size: number;
	readonly cap: number;
	readonly projectedSize?: number | null;
	readonly picks: MatchDraftPick[];
	readonly isTurn: boolean;
	readonly acceptDrops: boolean;
	readonly canDragUnits: boolean;
	readonly mirrorRows?: boolean;
}) => {
	const front = picks.filter((pick) => pick.row === ROW_FRONT);
	const back = picks.filter((pick) => pick.row === ROW_BACK);
	const frontZone = (
		<DraftRowDropZone
			row={ROW_FRONT}
			label="Передний ряд"
			picks={front}
			acceptDrops={acceptDrops}
			ownerPlayerId={ownerPlayerId}
			canDragUnits={canDragUnits}
		/>
	);
	const backZone = (
		<DraftRowDropZone
			row={ROW_BACK}
			label="Задний ряд"
			picks={back}
			acceptDrops={acceptDrops}
			ownerPlayerId={ownerPlayerId}
			canDragUnits={canDragUnits}
		/>
	);
	const quotaText =
		projectedSize != null && projectedSize !== size
			? `${size}/${cap} → ${projectedSize}/${cap}`
			: `${size}/${cap}`;
	return (
		<Box
			className="sylvenarr-panel"
			style={{
				flex: '1 1 280px',
				minWidth: 260,
				outline: isTurn ? '2px solid var(--gold-bright, #F0D28A)' : undefined,
			}}
		>
			<Stack gap="sm">
				<Group justify="space-between" align="center" wrap="nowrap">
					{title}
					<Text size="sm" c="var(--app-text-muted)">
						{quotaText}
					</Text>
				</Group>
				<SimpleGrid cols={2} spacing="sm">
					{mirrorRows ? (
						<>
							{backZone}
							{frontZone}
						</>
					) : (
						<>
							{frontZone}
							{backZone}
						</>
					)}
				</SimpleGrid>
			</Stack>
		</Box>
	);
};

export type DraftStageProps = {
	readonly match: Match;
	readonly playerId: string;
	readonly heroes: readonly HeroClass[];
	readonly isBusy: boolean;
	readonly error: string | null;
	readonly selfIsHost: boolean;
	readonly isMyTurn: boolean;
	readonly mySize: number;
	readonly projectedSize: number | null;
	readonly quotaLabel: string;
	readonly lockedByPreset: boolean;
	readonly canDragUnits: boolean;
	readonly canApplyPreset: boolean;
	readonly presetsAllowed: boolean;
	readonly bannedHeroSet: ReadonlySet<string>;
	readonly focusedHeroCode: string | null;
	readonly onFocusHero: (code: string | null) => void;
	readonly onOpenHeroModal: (code: string) => void;
	readonly onPickRow: (heroCode: string, row: number) => void;
	readonly onOpenPresetModal: () => void;
	readonly onRandomPick: () => void;
};

export const DraftStage = ({
	match,
	playerId,
	heroes,
	isBusy,
	error,
	selfIsHost,
	isMyTurn,
	mySize,
	projectedSize,
	quotaLabel,
	lockedByPreset,
	canDragUnits,
	canApplyPreset,
	presetsAllowed,
	bannedHeroSet,
	focusedHeroCode,
	onFocusHero,
	onOpenHeroModal,
	onPickRow,
	onOpenPresetModal,
	onRandomPick,
}: DraftStageProps) => {
	const botMeta = match.bot ?? null;

	const hostPanel = (
		<TeamPanel
			title={
				<PlayerIdentity
					name={match.host.displayName}
					avatarUrl={match.host.avatarUrl}
					prefix="Игрок 1"
					size={28}
				/>
			}
			ownerPlayerId={match.host.id}
			size={match.draft.hostSize}
			cap={match.draft.initialTeamSize}
			projectedSize={selfIsHost ? projectedSize : null}
			picks={match.draft.hostPicks}
			isTurn={match.draft.turnPlayerId === match.host.id}
			acceptDrops={playerId === match.host.id && !isBusy && !lockedByPreset}
			canDragUnits={canDragUnits && playerId === match.host.id}
			mirrorRows={selfIsHost}
		/>
	);

	const guestPanel = (
		<TeamPanel
			title={
				<Group gap="xs" wrap="nowrap">
					<PlayerIdentity
						name={match.guest?.displayName ?? '…'}
						avatarUrl={match.guest?.avatarUrl}
						prefix={botMeta ? 'Бот' : 'Игрок 2'}
						size={28}
					/>
					{botMeta ? (
						<Badge
							size="xs"
							variant="light"
							color="brand"
							radius="xs"
							leftSection={<Bot size={11} aria-hidden />}
						>
							{botMeta.label}
						</Badge>
					) : null}
				</Group>
			}
			ownerPlayerId={match.guest?.id ?? 'guest'}
			size={match.draft.guestSize}
			cap={match.draft.initialTeamSize}
			projectedSize={!selfIsHost ? projectedSize : null}
			picks={match.draft.guestPicks}
			isTurn={match.draft.turnPlayerId === match.guest?.id}
			acceptDrops={
				Boolean(match.guest) && playerId === match.guest?.id && !isBusy && !lockedByPreset
			}
			canDragUnits={canDragUnits && Boolean(match.guest) && playerId === match.guest?.id}
			mirrorRows={!selfIsHost}
		/>
	);

	return (
		<div className={draftStyles.draftLayout}>
			<div className={draftStyles.teamsColumn}>
				{selfIsHost ? (
					<>
						{hostPanel}
						{guestPanel}
					</>
				) : (
					<>
						{guestPanel}
						{hostPanel}
					</>
				)}
				<Text size="sm" c="var(--app-text-muted)">
					Передний ряд принимает удар первым; задний ряд защищён, пока в переднем есть живые герои.
				</Text>
			</div>

			<div className={draftStyles.catalogPanel}>
				<Group
					className={draftStyles.turnBar}
					justify="space-between"
					align="center"
					wrap="wrap"
					gap="sm"
				>
					<Text fw={600}>
						{lockedByPreset
							? botMeta
								? 'Ваш отряд выставлен по готовому составу. Бот собирает свой отряд…'
								: 'Ваш отряд выставлен по готовому составу. Ждём соперника…'
							: isMyTurn
								? `Ваш ход · места в отряде: ${quotaLabel}. Выберите героя в передний или задний ряд.`
								: botMeta
									? 'Бот подбирает контрпик…'
									: 'Ход соперника…'}
					</Text>
					<Group gap="sm">
						{canApplyPreset ? (
							<Button variant="light" color="brand" disabled={isBusy} onClick={onOpenPresetModal}>
								Готовый отряд
							</Button>
						) : !presetsAllowed ? (
							<Badge variant="light" color="gray" radius="xs">
								Пресеты отключены правилами
							</Badge>
						) : null}
						<Button
							variant="light"
							color="crimson"
							loading={isBusy}
							disabled={!isMyTurn || lockedByPreset}
							onClick={onRandomPick}
						>
							Случайный герой (+1)
						</Button>
					</Group>
				</Group>
				{error && (
					<Text c="red" role="alert">
						{error}
					</Text>
				)}
				{!lockedByPreset ? (
					<>
						<Text size="sm" c="var(--app-text-muted)">
							Цифра в углу — слоты в отряде (I / II). Перетаскивание на ряд тоже работает.
						</Text>
						<div className={draftStyles.catalogScroll}>
							<SimpleGrid cols={{ base: 2, sm: 3, md: 4, lg: 5 }} spacing="md" verticalSpacing="md">
								{[...heroes]
									.sort(
										(a, b) => b.size - a.size || a.displayName.localeCompare(b.displayName, 'ru'),
									)
									.map((hero) => {
										const freeSlots = match.draft.initialTeamSize - mySize;
										const fits = hero.size <= freeSlots;
										const ownCodes = new Set(
											[...match.draft.hostPicks, ...match.draft.guestPicks]
												.filter((pick) => pick.playerId === playerId)
												.map((pick) => pick.heroClassCode),
										);
										const allCodes = new Set(
											[...match.draft.hostPicks, ...match.draft.guestPicks].map(
												(pick) => pick.heroClassCode,
											),
										);
										const selected = ownCodes.has(hero.code);
										const blockedByBan = bannedHeroSet.has(hero.code);
										const blockedByDupes =
											(match.rules.heroDupes === 'uniqueTeam' && selected) ||
											(match.rules.heroDupes === 'uniqueMatch' && allCodes.has(hero.code));
										const disabled = !isMyTurn || isBusy || !fits || blockedByDupes || blockedByBan;
										const disabledReason = blockedByBan
											? 'Этот герой запрещён правилами матча'
											: !isMyTurn
												? 'Сейчас ход соперника'
												: blockedByDupes
													? match.rules.heroDupes === 'uniqueMatch'
														? 'Этот класс уже выбран в матче'
														: 'Этот класс уже есть в вашем отряде'
													: !fits
														? `Не хватает места: нужно ${hero.size}, свободно ${freeSlots}`
														: undefined;
										return (
											<DraftHeroCard
												key={hero.code}
												hero={hero}
												disabled={disabled}
												disabledReason={disabledReason}
												selected={selected}
												focused={focusedHeroCode === hero.code}
												onFocusHero={onFocusHero}
												onOpen={onOpenHeroModal}
												onPickRow={onPickRow}
											/>
										);
									})}
							</SimpleGrid>
						</div>
					</>
				) : null}
			</div>
		</div>
	);
};
