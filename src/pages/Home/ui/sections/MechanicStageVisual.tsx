import { BowArrow, Clock, Shield, Sparkles, Swords } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';

import { getHeroPortraitUrl } from '@/entities/hero';
import { ItemGlyph } from '@/shared/ui/ItemGlyph';

import type { MechanicStageKind } from '../../model/mechanics';
import styles from './MechanicStageVisual.module.css';

type CounterChoice = {
	readonly code: 'Assassin' | 'Abbess' | 'Titan';
	readonly name: string;
	readonly rowLabel: string;
	readonly answer: string;
};

const COUNTER_CHOICES: readonly CounterChoice[] = [
	{
		code: 'Assassin',
		name: 'Ассасин',
		rowLabel: 'Стремительный удар',
		answer:
			'Ходит раньше вражеского Архилича и наносит прицельный удар прежде, чем тот наколдует чуму.',
	},
	{
		code: 'Abbess',
		name: 'Аббатиса',
		rowLabel: 'Целитель заднего ряда',
		answer: 'Снимает отравление сразу со всего отряда и удерживает строй живым в затяжном бою.',
	},
	{
		code: 'Titan',
		name: 'Титан',
		rowLabel: 'Живой бастион',
		answer:
			'Закрывает собой два места в переднем ряду и принимает главный натиск на каменную броню.',
	},
];

const RELIC_SAMPLES = [
	{
		code: 715,
		category: 7,
		tier: 7,
		name: 'Эликсир и реликвия боя',
		bonus: 'Усиливает натиск героя и помогает пробить плотную защиту первого ряда.',
	},
	{
		code: 613,
		category: 6,
		tier: 6,
		name: 'Древний артефакт защиты',
		bonus: 'Укрепляет броню владельца и снижает урон от вражеских стихийных чар.',
	},
	{
		code: 444,
		category: 4,
		tier: 5,
		name: 'Боевой свиток зоркости',
		bonus: 'Повышает скорость хода и точность каждого удара по выбранной цели.',
	},
] as const;

const SquadStage = () => {
	const [picked, setPicked] = useState<CounterChoice['code']>('Assassin');
	const active = COUNTER_CHOICES.find((c) => c.code === picked) ?? COUNTER_CHOICES[0];

	return (
		<figure className={styles.board} aria-label="Сбор отряда по очереди с соперником">
			<div className={styles.boardHeader}>
				<span className={styles.boardLabel}>Стол сбора отряда · Ваш ответный выбор</span>
				<span className={styles.boardHint}>Нажмите на героя внизу</span>
			</div>

			<div className={styles.duelSides}>
				<div className={styles.sideCol}>
					<span className={styles.sideHeadingAlly}>Ваш отряд</span>
					<div className={styles.medalSlots}>
						<div className={styles.medalCard}>
							<img src={getHeroPortraitUrl('Antipaladin')} alt="" />
							<div>
								<strong>Антипаладин</strong>
								<span>Передний ряд</span>
							</div>
						</div>
						<div className={styles.medalCard}>
							<img src={getHeroPortraitUrl('Angel')} alt="" />
							<div>
								<strong>Ангел</strong>
								<span>Поддержка и свет</span>
							</div>
						</div>
						<motion.div
							key={active.code}
							initial={{ opacity: 0, scale: 0.94 }}
							animate={{ opacity: 1, scale: 1 }}
							className={`${styles.medalCard} ${styles.medalCardGold}`}
						>
							<img src={getHeroPortraitUrl(active.code)} alt="" />
							<div>
								<strong>{active.name}</strong>
								<span>{active.rowLabel}</span>
							</div>
						</motion.div>
					</div>
				</div>

				<div className={styles.vsBadge} aria-hidden>
					<Swords size={18} />
				</div>

				<div className={styles.sideCol}>
					<span className={styles.sideHeadingEnemy}>Отряд соперника</span>
					<div className={styles.medalSlots}>
						<div className={`${styles.medalCard} ${styles.medalCardEnemy}`}>
							<img src={getHeroPortraitUrl('Titan')} alt="" />
							<div>
								<strong>Титан</strong>
								<span>Занимает 2 места</span>
							</div>
						</div>
						<div className={`${styles.medalCard} ${styles.medalCardThreat}`}>
							<img src={getHeroPortraitUrl('Archlich')} alt="" />
							<div>
								<strong>Архилич</strong>
								<span>Угроза ядом и нежитью</span>
							</div>
						</div>
					</div>
				</div>
			</div>

			<div className={styles.choiceBar}>
				<div className={styles.choiceButtons}>
					{COUNTER_CHOICES.map((choice) => (
						<button
							key={choice.code}
							type="button"
							onClick={() => setPicked(choice.code)}
							className={[styles.choiceBtn, choice.code === picked ? styles.choiceBtnActive : null]
								.filter(Boolean)
								.join(' ')}
						>
							<img src={getHeroPortraitUrl(choice.code)} alt="" />
							<span>{choice.name}</span>
						</button>
					))}
				</div>
				<AnimatePresence mode="wait">
					<motion.p
						key={active.code}
						initial={{ opacity: 0, y: 5 }}
						animate={{ opacity: 1, y: 0 }}
						exit={{ opacity: 0, y: -4 }}
						transition={{ duration: 0.18 }}
						className={styles.answerNote}
					>
						{active.answer}
					</motion.p>
				</AnimatePresence>
			</div>
		</figure>
	);
};

const RowsStage = () => {
	const [attackType, setAttackType] = useState<'melee' | 'ranged'>('melee');

	return (
		<figure className={styles.board} aria-label="Построение в два ряда и защита задней линии">
			<div className={styles.boardHeader}>
				<span className={styles.boardLabel}>Геометрия поля 2 × 3</span>
				<div className={styles.toggleRow}>
					<button
						type="button"
						onClick={() => setAttackType('melee')}
						className={[styles.modeBtn, attackType === 'melee' ? styles.modeBtnActive : null]
							.filter(Boolean)
							.join(' ')}
					>
						<Swords size={13} aria-hidden />
						<span>Удар мечом</span>
					</button>
					<button
						type="button"
						onClick={() => setAttackType('ranged')}
						className={[styles.modeBtn, attackType === 'ranged' ? styles.modeBtnActive : null]
							.filter(Boolean)
							.join(' ')}
					>
						<BowArrow size={13} aria-hidden />
						<span>Стрелы и чары</span>
					</button>
				</div>
			</div>

			<div className={styles.formationArena}>
				<div className={styles.rowBox}>
					<span className={styles.rowTitle}>
						<Shield size={13} aria-hidden /> Передний ряд врага (принимает удар)
					</span>
					<div className={styles.cellsGrid}>
						<div className={`${styles.unitCell} ${styles.unitCellTarget}`}>
							<img src={getHeroPortraitUrl('Titan')} alt="" />
							<div>
								<strong>Титан</strong>
								<span>Открыт для атаки</span>
							</div>
						</div>
						<div className={`${styles.unitCell} ${styles.unitCellTarget}`}>
							<img src={getHeroPortraitUrl('Antipaladin')} alt="" />
							<div>
								<strong>Антипаладин</strong>
								<span>Открыт для атаки</span>
							</div>
						</div>
					</div>
				</div>

				<div className={styles.shieldLine}>
					<AnimatePresence mode="wait">
						<motion.span
							key={attackType}
							initial={{ opacity: 0, y: 4 }}
							animate={{ opacity: 1, y: 0 }}
							exit={{ opacity: 0, y: -4 }}
							transition={{ duration: 0.18 }}
						>
							{attackType === 'melee'
								? 'Щиты переднего ряда преграждают путь мечникам'
								: 'Заклинания и стрелы перелетают через строй защитников'}
						</motion.span>
					</AnimatePresence>
				</div>

				<div className={styles.rowBox}>
					<span className={styles.rowTitle}>
						<Sparkles size={13} aria-hidden /> Задний ряд врага (маги и целители)
					</span>
					<div className={styles.cellsGrid}>
						<div
							className={[
								styles.unitCell,
								attackType === 'melee' ? styles.unitCellProtected : styles.unitCellVulnerable,
							].join(' ')}
						>
							<img src={getHeroPortraitUrl('Archlich')} alt="" />
							<div>
								<strong>Архилич</strong>
								<span>
									{attackType === 'melee' ? 'Защищён спинами воинов' : 'Поражается чарами!'}
								</span>
							</div>
						</div>
						<div
							className={[
								styles.unitCell,
								attackType === 'melee' ? styles.unitCellProtected : styles.unitCellVulnerable,
							].join(' ')}
						>
							<img src={getHeroPortraitUrl('Abbess')} alt="" />
							<div>
								<strong>Аббатиса</strong>
								<span>{attackType === 'melee' ? 'Недоступна для меча' : 'В зоне выстрела!'}</span>
							</div>
						</div>
					</div>
				</div>
			</div>
		</figure>
	);
};

const TurnStage = () => {
	const [waited, setWaited] = useState(false);
	const [relicIdx, setRelicIdx] = useState(0);

	const queue = waited
		? [
				{ code: 'Titan', name: 'Титан (враг)', speed: 45, ally: false },
				{ code: 'Archlich', name: 'Архилич (враг)', speed: 42, ally: false },
				{ code: 'Assassin', name: 'Ваш Ассасин', speed: 62, ally: true },
			]
		: [
				{ code: 'Assassin', name: 'Ваш Ассасин', speed: 62, ally: true },
				{ code: 'Titan', name: 'Титан (враг)', speed: 45, ally: false },
				{ code: 'Archlich', name: 'Архилич (враг)', speed: 42, ally: false },
			];

	const relic = RELIC_SAMPLES[relicIdx] ?? RELIC_SAMPLES[0];

	return (
		<figure className={styles.board} aria-label="Очередь ходов, прогноз урона и артефакты">
			<div className={styles.boardHeader}>
				<span className={styles.boardLabel}>Очередь ходов в раунде</span>
				<button
					type="button"
					onClick={() => setWaited((v) => !v)}
					className={[styles.modeBtn, waited ? styles.modeBtnActive : null]
						.filter(Boolean)
						.join(' ')}
				>
					<Clock size={13} aria-hidden />
					<span>{waited ? 'Вернуть первый ход' : 'Подождать удобного момента'}</span>
				</button>
			</div>

			<div className={styles.queueTrack}>
				{queue.map((unit, idx) => (
					<motion.div
						key={unit.code}
						layout
						transition={{ type: 'spring', stiffness: 380, damping: 30 }}
						className={[styles.queueMedal, unit.ally ? styles.queueAlly : styles.queueEnemy].join(
							' ',
						)}
					>
						<span className={styles.queueOrder}>{idx + 1}</span>
						<img src={getHeroPortraitUrl(unit.code)} alt="" />
						<div>
							<strong>{unit.name}</strong>
							<span>Скорость {unit.speed}</span>
						</div>
					</motion.div>
				))}
			</div>

			<div className={styles.forecastPanel}>
				<div className={styles.forecastNumbers}>
					<div>
						<span>Прогноз урона до удара</span>
						<strong>78 – 92 ед.</strong>
					</div>
					<div>
						<span>Шанс точного попадания</span>
						<strong>95%</strong>
					</div>
				</div>
				<p className={styles.forecastHint}>
					{waited
						? 'Вы пропустили врага вперёд — он вышел из защиты, и теперь ваш удар бьёт в полную силу.'
						: 'Перед каждым действием вы заранее видите точный урон, броню цели и вероятность попадания.'}
				</p>
			</div>

			<div className={styles.relicStrip}>
				<span className={styles.relicStripTitle}>Снаряжение из лавки между раундами:</span>
				<div className={styles.relicRow}>
					<div className={styles.relicSockets}>
						{RELIC_SAMPLES.map((item, idx) => (
							<button
								key={item.code}
								type="button"
								onClick={() => setRelicIdx(idx)}
								aria-label={item.name}
								className={[styles.relicSocket, idx === relicIdx ? styles.relicSocketActive : null]
									.filter(Boolean)
									.join(' ')}
							>
								<ItemGlyph
									category={item.category}
									tier={item.tier}
									code={item.code}
									size={40}
									title={item.name}
								/>
							</button>
						))}
					</div>
					<AnimatePresence mode="wait">
						<motion.div
							key={relic.code}
							initial={{ opacity: 0, x: 6 }}
							animate={{ opacity: 1, x: 0 }}
							exit={{ opacity: 0, x: -6 }}
							transition={{ duration: 0.18 }}
							className={styles.relicDesc}
						>
							<strong>{relic.name}</strong>
							<span>{relic.bonus}</span>
						</motion.div>
					</AnimatePresence>
				</div>
			</div>
		</figure>
	);
};

export const MechanicStageVisual = ({ stage }: { stage: MechanicStageKind }) => {
	if (stage === 'rows') {
		return <RowsStage />;
	}
	if (stage === 'turn') {
		return <TurnStage />;
	}
	return <SquadStage />;
};
