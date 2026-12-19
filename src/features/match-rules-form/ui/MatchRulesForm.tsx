import { MultiSelect, SegmentedControl, Slider, Stack, Switch, Text } from '@mantine/core';
import { useMemo } from 'react';

import {
	applyPreset,
	detectPreset,
	type HeroDupesMode,
	healthBonusToPercent,
	healthPercentToBonus,
	MATCH_RULES_LIMITS,
	type MatchRules,
	validateMatchRules,
} from '@/entities/match';
import { FiligreePlaque } from '@/shared/ui/Filigree';
import { LevelSlider } from '@/shared/ui/LevelSlider';

import styles from './MatchRulesForm.module.css';

export type MatchRulesFormProps = {
	rules: MatchRules;
	onChange: (next: MatchRules) => void;
	mode?: 'lobby' | 'tournament';
	availableHeroes?: Array<{ code: string; displayName: string }>;
	disabled?: boolean;
};

const PRESET_DATA = [
	{ value: 'classic', label: 'Классика' },
	{ value: 'fast', label: 'Быстрый' },
	{ value: 'siege', label: 'Осада' },
	{ value: 'custom', label: 'Свой' },
] as const;

const HERO_DUPES_DATA: { value: HeroDupesMode; label: string }[] = [
	{ value: 'allow', label: 'Разрешён' },
	{ value: 'uniqueTeam', label: 'Один на отряд' },
	{ value: 'uniqueMatch', label: 'Один на матч' },
];

const intSeg = (min: number, max: number) =>
	Array.from({ length: max - min + 1 }, (_, index) => {
		const value = String(min + index);
		return { value, label: value };
	});

type RowColumnProps = {
	label: string;
	slotCount: number;
	front?: boolean;
};

const RowColumn = ({ label, slotCount, front = false }: RowColumnProps) => (
	<div className={styles.rowColumn}>
		<span className={styles.rowColumnLabel}>{label}</span>
		<div className={front ? `${styles.rowSlots} ${styles.rowSlotsFront}` : styles.rowSlots}>
			{Array.from({ length: slotCount }, (_, slotNumber) => `${label}-${slotNumber}`).map(
				(slotKey) => (
					<span
						key={slotKey}
						className={front ? `${styles.slot} ${styles.slotFront}` : styles.slot}
					/>
				),
			)}
		</div>
	</div>
);

type SidePreviewProps = {
	title: string;
	mirror: boolean;
	slotCount: number;
};

const SidePreview = ({ title, mirror, slotCount }: SidePreviewProps) => {
	const left = mirror ? (
		<RowColumn label="Зад" slotCount={slotCount} />
	) : (
		<RowColumn label="Перед" slotCount={slotCount} front />
	);
	const right = mirror ? (
		<RowColumn label="Перед" slotCount={slotCount} front />
	) : (
		<RowColumn label="Зад" slotCount={slotCount} />
	);

	return (
		<div className={styles.sidePreview}>
			<span className={styles.sideTitle}>{title}</span>
			<div className={styles.sideRows}>
				{left}
				{right}
			</div>
		</div>
	);
};

/**
 * Переиспользуемая форма правил поединка для Зала боёв и редактора турниров.
 */
export const MatchRulesForm = ({
	rules,
	onChange,
	mode = 'lobby',
	availableHeroes = [],
	disabled = false,
}: MatchRulesFormProps) => {
	const preset = detectPreset(rules);
	const validation = useMemo(() => validateMatchRules(rules), [rules]);
	const healthPercent = healthBonusToPercent(rules.healthBonus);

	const patch = (partial: Partial<MatchRules>) => {
		if (disabled) {
			return;
		}
		onChange({ ...rules, ...partial });
	};

	const setPreset = (value: string) => {
		if (disabled || value === 'custom') {
			return;
		}
		if (value === 'classic' || value === 'fast' || value === 'siege') {
			onChange(applyPreset(value, rules));
		}
	};

	const heroOptions = useMemo(
		() =>
			[...availableHeroes]
				.sort((a, b) => a.displayName.localeCompare(b.displayName, 'ru'))
				.map((hero) => ({ value: hero.code, label: hero.displayName })),
		[availableHeroes],
	);

	return (
		<FiligreePlaque contentClassName={styles.panel}>
			<Stack gap={4}>
				<Text
					fw={700}
					style={{ fontFamily: 'var(--font-display, serif)', fontSize: '1.45rem', lineHeight: 1.1 }}
				>
					{mode === 'tournament' ? 'Правила боёв турнира' : 'Правила поединка'}
				</Text>
				<Text size="sm" c="var(--text-sand)" style={{ lineHeight: 1.45 }}>
					{mode === 'tournament'
						? 'Единые правила для всех поединков турнирной сетки (пресеты, баны, экономика, зрители).'
						: 'Действуют для создаваемой комнаты. Ваш выбор сохраняется для следующих боёв.'}
				</Text>
			</Stack>

			<div className={styles.field}>
				<span className={styles.fieldLabel}>Формат боя</span>
				<SegmentedControl
					fullWidth
					disabled={disabled}
					value={preset}
					onChange={setPreset}
					data={[...PRESET_DATA]}
				/>
			</div>

			<Stack gap={10}>
				<Switch
					disabled={disabled}
					label="Товарищеский поединок (без ПТС)"
					description="Бой без изменения сезонного рейтинга игроков"
					checked={!rules.rated}
					onChange={(event) => patch({ rated: !event.currentTarget.checked })}
				/>
				<Switch
					disabled={disabled}
					label="Разрешить готовые отряды (пресеты)"
					description="Если выключено, бойцы собирают отряд только вручную на драфте"
					checked={rules.presetsAllowed !== false}
					onChange={(event) => patch({ presetsAllowed: event.currentTarget.checked })}
				/>
				<Switch
					disabled={disabled}
					label="Разрешить зрителей в реальном времени"
					description="Другие игроки и гости смогут наблюдать за боем по ссылке или из списка живых боёв"
					checked={rules.spectatorsAllowed !== false}
					onChange={(event) => patch({ spectatorsAllowed: event.currentTarget.checked })}
				/>
				{mode === 'tournament' ? (
					<Switch
						disabled={disabled}
						label="Разрешить предложение ничьей"
						description="По умолчанию на турнирах выключено — бой идёт до победы или лимита раундов"
						checked={rules.allowDrawOffer !== false}
						onChange={(event) => patch({ allowDrawOffer: event.currentTarget.checked })}
					/>
				) : null}
			</Stack>

			{mode === 'tournament' && heroOptions.length > 0 ? (
				<div className={styles.field}>
					<MultiSelect
						disabled={disabled}
						label="Запрещённые классы героев (бан-лист)"
						placeholder="Выберите героев, недоступных на этом турнире…"
						data={heroOptions}
						value={rules.bannedHeroCodes ?? []}
						onChange={(codes) => patch({ bannedHeroCodes: codes })}
						searchable
						clearable
						maxValues={20}
					/>
				</div>
			) : null}

			<Stack gap={8}>
				<p className={styles.sectionTitle}>Построение отряда</p>
				<div className={styles.field}>
					<span className={styles.fieldLabel}>Героев на старте</span>
					<SegmentedControl
						fullWidth
						disabled={disabled}
						value={String(rules.initialTeamSize)}
						onChange={(value) => patch({ initialTeamSize: Number(value) })}
						data={intSeg(
							MATCH_RULES_LIMITS.initialTeamSize.min,
							MATCH_RULES_LIMITS.initialTeamSize.max,
						)}
					/>
				</div>
				<div className={styles.field}>
					<span className={styles.fieldLabel}>Предел размера отряда (с призывами)</span>
					<SegmentedControl
						fullWidth
						disabled={disabled}
						value={String(rules.maxTeamSize)}
						onChange={(value) => patch({ maxTeamSize: Number(value) })}
						data={intSeg(MATCH_RULES_LIMITS.maxTeamSize.min, MATCH_RULES_LIMITS.maxTeamSize.max)}
					/>
				</div>
				<div className={styles.field}>
					<span className={styles.fieldLabel}>Клеток в одном ряду</span>
					<SegmentedControl
						fullWidth
						disabled={disabled}
						value={String(rules.maxRowSize)}
						onChange={(value) => patch({ maxRowSize: Number(value) })}
						data={intSeg(MATCH_RULES_LIMITS.maxRowSize.min, MATCH_RULES_LIMITS.maxRowSize.max)}
					/>
					<div className={styles.rowsPreview} aria-hidden="true">
						<SidePreview title="Отряд 1" mirror slotCount={rules.maxRowSize} />
						<SidePreview title="Отряд 2" mirror={false} slotCount={rules.maxRowSize} />
					</div>
				</div>
				<div className={styles.field}>
					<span className={styles.fieldLabel}>Одинаковые герои</span>
					<SegmentedControl
						fullWidth
						disabled={disabled}
						value={rules.heroDupes}
						onChange={(value) => patch({ heroDupes: value as HeroDupesMode })}
						data={HERO_DUPES_DATA}
					/>
					<Text size="sm" c="var(--text-ash)" style={{ lineHeight: 1.4 }}>
						Ограничивает только начальный набор отряда. Призывы и боевые облики не ограничиваются.
					</Text>
				</div>
				{!validation.ok && (
					<Text c="red" size="sm" role="alert">
						{validation.message}
					</Text>
				)}
			</Stack>

			<Stack gap={14}>
				<p className={styles.sectionTitle}>Ход битвы</p>
				<div className={styles.field}>
					<span className={styles.fieldLabel}>Запас здоровья героев</span>
					<div className={styles.sliderRow}>
						<Slider
							disabled={disabled}
							style={{ flex: 1 }}
							min={MATCH_RULES_LIMITS.healthPercent.min}
							max={MATCH_RULES_LIMITS.healthPercent.max}
							step={MATCH_RULES_LIMITS.healthPercent.step}
							value={healthPercent}
							onChange={(value) => patch({ healthBonus: healthPercentToBonus(value) })}
							marks={[
								{ value: 25, label: '25' },
								{ value: 50, label: '50' },
								{ value: 75, label: '75' },
								{ value: 100, label: '100' },
							]}
						/>
						<span className={styles.sliderValueAccent}>{healthPercent}%</span>
					</div>
				</div>
				<div className={styles.field}>
					<span className={styles.fieldLabel}>Максимум раундов</span>
					<div className={styles.sliderRow}>
						<Slider
							disabled={disabled}
							style={{ flex: 1 }}
							min={MATCH_RULES_LIMITS.maxRounds.min}
							max={MATCH_RULES_LIMITS.maxRounds.max}
							step={MATCH_RULES_LIMITS.maxRounds.step}
							value={rules.maxRounds}
							onChange={(value) => patch({ maxRounds: value })}
							marks={[
								{ value: 5, label: '5' },
								{ value: 20, label: '20' },
								{ value: 40, label: '40' },
							]}
						/>
						<span className={styles.sliderValue}>{rules.maxRounds}</span>
					</div>
				</div>
				<LevelSlider
					label="Начальный уровень героев"
					min={MATCH_RULES_LIMITS.startingLevel.min}
					max={MATCH_RULES_LIMITS.startingLevel.max}
					step={MATCH_RULES_LIMITS.startingLevel.step}
					value={rules.startingLevel}
					onChange={(value) => patch({ startingLevel: value })}
				/>
			</Stack>

			<div className={styles.fairBlock}>
				<Switch
					disabled={disabled}
					label="Лавка артефактов и особые навыки"
					description="Выбор навыков и покупка снаряжения за золото между раундами боя"
					checked={rules.fairEnabled}
					onChange={(event) => patch({ fairEnabled: event.currentTarget.checked })}
				/>
				{rules.fairEnabled && (
					<Stack gap={14} className={styles.fairSliders}>
						<div className={styles.field}>
							<span className={styles.fieldLabel}>Открытие лавки каждые N раундов</span>
							<div className={styles.sliderRow}>
								<Slider
									disabled={disabled}
									style={{ flex: 1 }}
									min={MATCH_RULES_LIMITS.fairFrequency.min}
									max={MATCH_RULES_LIMITS.fairFrequency.max}
									step={1}
									value={rules.fairFrequency}
									onChange={(value) => patch({ fairFrequency: value })}
									marks={[
										{ value: 3, label: '3' },
										{ value: 5, label: '5' },
										{ value: 10, label: '10' },
									]}
								/>
								<span className={styles.sliderValue}>{rules.fairFrequency}</span>
							</div>
						</div>
						<div className={styles.field}>
							<span className={styles.fieldLabel}>Артефактов на прилавке</span>
							<div className={styles.sliderRow}>
								<Slider
									disabled={disabled}
									style={{ flex: 1 }}
									min={MATCH_RULES_LIMITS.shopSize.min}
									max={MATCH_RULES_LIMITS.shopSize.max}
									step={1}
									value={rules.shopSize}
									onChange={(value) => patch({ shopSize: value })}
									marks={[
										{ value: 4, label: '4' },
										{ value: 8, label: '8' },
										{ value: 12, label: '12' },
									]}
								/>
								<span className={styles.sliderValue}>{rules.shopSize}</span>
							</div>
						</div>
						<div className={styles.field}>
							<span className={styles.fieldLabel}>Добыча золота</span>
							<div className={styles.sliderRow}>
								<Slider
									disabled={disabled}
									style={{ flex: 1 }}
									min={MATCH_RULES_LIMITS.goldBonus.min}
									max={MATCH_RULES_LIMITS.goldBonus.max}
									step={MATCH_RULES_LIMITS.goldBonus.step}
									value={rules.goldBonus}
									onChange={(value) => patch({ goldBonus: value })}
									marks={[
										{ value: 0.5, label: '×0,5' },
										{ value: 1, label: '×1' },
										{ value: 2, label: '×2' },
									]}
								/>
								<span className={styles.sliderValue}>
									×{String(rules.goldBonus).replace('.', ',')}
								</span>
							</div>
						</div>
					</Stack>
				)}
			</div>
		</FiligreePlaque>
	);
};
