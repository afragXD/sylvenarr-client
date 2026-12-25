import { Badge, Button, Group, Text } from '@mantine/core';
import { ArrowLeftRight, Bot, Eye } from 'lucide-react';

import type { BattleState, BattleUnit, Match } from '@/entities/match';

import styles from './BattlePanel.module.css';
import { BattleSoundControl } from './BattleSoundControl';

export type BattleTopBarProps = {
	readonly match: Match;
	readonly battle: BattleState;
	readonly active: BattleUnit | null;
	readonly isSpectator: boolean;
	readonly isMyTurn: boolean;
	readonly liveSpectators: number;
	readonly busy: boolean;
	readonly allowDrawOffer: boolean;
	readonly drawOfferBy: string | null | undefined;
	readonly myDrawOffer: boolean;
	readonly opponentDrawOffer: boolean;
	readonly onSwapSides: () => void;
	readonly onOfferDraw: () => void;
	readonly onAcceptDraw: () => void;
	readonly onDeclineDraw: () => void;
	readonly onOpenSurrender: () => void;
};

export const BattleTopBar = ({
	match,
	battle,
	active,
	isSpectator,
	isMyTurn,
	liveSpectators,
	busy,
	allowDrawOffer,
	drawOfferBy,
	myDrawOffer,
	opponentDrawOffer,
	onSwapSides,
	onOfferDraw,
	onAcceptDraw,
	onDeclineDraw,
	onOpenSurrender,
}: BattleTopBarProps) => (
	<>
		<Group justify="space-between" wrap="wrap">
			<Group gap="sm" wrap="wrap">
				<Text fw={600}>
					Раунд {battle.stage}
					{battle.outcome === 'ongoing'
						? isSpectator
							? battle.turnPlayerId === match.host.id
								? ` · ход ${match.host.displayName}`
								: battle.turnPlayerId === match.guest?.id
									? ` · ход ${match.guest.displayName}`
									: ''
							: isMyTurn
								? ' · ваш ход'
								: match.bot
									? ' · ход бота'
									: ' · ход соперника'
						: ''}
				</Text>
				{match.bot ? (
					<Badge
						variant="light"
						color="brand"
						leftSection={<Bot size={13} aria-hidden />}
						radius="xs"
					>
						Бот · {match.bot.label}
					</Badge>
				) : null}
				{liveSpectators > 0 ? (
					<Badge
						variant="light"
						color="brand"
						leftSection={<Eye size={13} aria-hidden />}
						radius="xs"
					>
						{liveSpectators}
					</Badge>
				) : null}
			</Group>
			<Group gap="sm" wrap="wrap">
				<BattleSoundControl />
				{isSpectator ? (
					<Button
						variant="subtle"
						color="brand"
						radius={0}
						size="compact-sm"
						leftSection={<ArrowLeftRight size={14} aria-hidden />}
						onClick={onSwapSides}
					>
						Поменять стороны
					</Button>
				) : null}
				{active && battle.outcome === 'ongoing' && (
					<Text size="sm" c="var(--app-text-muted)">
						Ходит: {active.displayName}
						{typeof active.mana === 'number' && (active.mana > 0 || active.maxMana > 0)
							? ` · Мана ${active.mana}/${active.maxMana || active.mana}`
							: ''}
					</Text>
				)}
				{!isSpectator && battle.outcome === 'ongoing' && allowDrawOffer && !drawOfferBy && (
					<Button
						variant="subtle"
						color="brand"
						radius={0}
						size="compact-sm"
						disabled={busy}
						onClick={onOfferDraw}
					>
						Предложить ничью
					</Button>
				)}
				{!isSpectator && battle.outcome === 'ongoing' && myDrawOffer && (
					<Text size="sm" c="var(--app-text-muted)">
						Ожидание ответа…
					</Text>
				)}
				{!isSpectator && battle.outcome === 'ongoing' && (
					<Button
						variant="subtle"
						color="red"
						radius={0}
						size="compact-sm"
						disabled={busy}
						onClick={onOpenSurrender}
					>
						Сдаться
					</Button>
				)}
			</Group>
		</Group>

		{battle.outcome === 'ongoing' && opponentDrawOffer && (
			<div className={styles.confirm}>
				<Text size="sm" fw={600}>
					Соперник предлагает ничью
				</Text>
				<Group gap="sm" mt={8}>
					<Button color="brand" radius={0} loading={busy} onClick={onAcceptDraw}>
						Принять
					</Button>
					<Button variant="default" radius={0} disabled={busy} onClick={onDeclineDraw}>
						Отклонить
					</Button>
				</Group>
			</div>
		)}
	</>
);
