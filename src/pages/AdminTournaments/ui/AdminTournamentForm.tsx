import {
	Button,
	Group,
	NumberInput,
	SegmentedControl,
	Select,
	SimpleGrid,
	Stack,
	Switch,
	Text,
	Textarea,
	TextInput,
} from '@mantine/core';
import { useEffect, useState } from 'react';

import { fetchHeroes, type HeroClass } from '@/entities/hero';
import { DEFAULT_MATCH_RULES, type MatchRules, validateMatchRules } from '@/entities/match';
import {
	type CreateTournamentPayload,
	datetimeLocalToIso,
	isoToDatetimeLocal,
	type TournamentDetail,
	type TournamentSeedingMode,
	type TournamentVisibility,
} from '@/entities/tournament';
import { MatchRulesForm } from '@/features/match-rules-form';
import { FiligreePlaque } from '@/shared/ui/Filigree';

type AdminTournamentFormProps = {
	initial?: TournamentDetail;
	submitLabel: string;
	busy?: boolean;
	error?: string | null;
	onSubmit: (payload: CreateTournamentPayload) => void;
};

function defaultStartDatetimeLocal(): string {
	const date = new Date(Date.now() + 24 * 60 * 60 * 1000);
	date.setMinutes(0, 0, 0);
	return isoToDatetimeLocal(date.toISOString());
}

/**
 * Форма создания и редактирования турнира для admin/creator.
 */
export const AdminTournamentForm = ({
	initial,
	submitLabel,
	busy = false,
	error = null,
	onSubmit,
}: AdminTournamentFormProps) => {
	const lockedBracket = initial?.status === 'running' || initial?.status === 'finished';

	const [heroes, setHeroes] = useState<HeroClass[]>([]);
	const [title, setTitle] = useState(initial?.title ?? '');
	const [description, setDescription] = useState(initial?.description ?? '');
	const [visibility, setVisibility] = useState<TournamentVisibility>(initial?.visibility ?? 'open');
	const [status, setStatus] = useState<'draft' | 'registration'>(
		initial?.status === 'registration' ? 'registration' : 'draft',
	);
	const [seedingMode, setSeedingMode] = useState<TournamentSeedingMode>(
		initial?.seedingMode ?? 'pts_desc',
	);
	const [maxParticipants, setMaxParticipants] = useState<number>(initial?.maxParticipants ?? 16);
	const [bestOf, setBestOf] = useState<'1' | '3' | '5'>(
		String(initial?.bestOf ?? 1) as '1' | '3' | '5',
	);
	const [finalBestOf, setFinalBestOf] = useState<'1' | '3' | '5'>(
		String(initial?.finalBestOf ?? 3) as '1' | '3' | '5',
	);
	const [hasThirdPlaceMatch, setHasThirdPlaceMatch] = useState(
		initial?.hasThirdPlaceMatch ?? false,
	);
	const [minPts, setMinPts] = useState<string | number>(initial?.minPts ?? '');
	const [maxPts, setMaxPts] = useState<string | number>(initial?.maxPts ?? '');
	const [registrationStartsAt, setRegistrationStartsAt] = useState(
		isoToDatetimeLocal(initial?.registrationStartsAt),
	);
	const [registrationEndsAt, setRegistrationEndsAt] = useState(
		isoToDatetimeLocal(initial?.registrationEndsAt),
	);
	const [startsAt, setStartsAt] = useState(
		initial ? isoToDatetimeLocal(initial.startsAt) : defaultStartDatetimeLocal(),
	);
	const [endsAt, setEndsAt] = useState(isoToDatetimeLocal(initial?.endsAt));
	const [checkInWindowMinutes, setCheckInWindowMinutes] = useState<number>(
		initial?.checkInWindowMinutes ?? 15,
	);
	const [rules, setRules] = useState<MatchRules>(
		initial?.rules ?? {
			...DEFAULT_MATCH_RULES,
			rated: false,
			allowDrawOffer: false,
			presetsAllowed: true,
			spectatorsAllowed: true,
			bannedHeroCodes: [],
		},
	);
	const [localError, setLocalError] = useState<string | null>(null);

	useEffect(() => {
		void fetchHeroes()
			.then(setHeroes)
			.catch(() => setHeroes([]));
	}, []);

	const handleFormSubmit = (event: React.FormEvent) => {
		event.preventDefault();
		setLocalError(null);

		if (title.trim().length < 3) {
			setLocalError('Название турнира должно быть не короче 3 символов');
			return;
		}
		const startsIso = datetimeLocalToIso(startsAt);
		if (!startsIso) {
			setLocalError('Укажите корректную дату и время старта турнира');
			return;
		}
		const validatedRules = validateMatchRules(rules);
		if (!validatedRules.ok) {
			setLocalError(validatedRules.message);
			return;
		}

		const parsedMinPts = minPts === '' ? null : Number(minPts);
		const parsedMaxPts = maxPts === '' ? null : Number(maxPts);
		if (parsedMinPts !== null && parsedMaxPts !== null && parsedMinPts > parsedMaxPts) {
			setLocalError('Минимальный ПТС не может быть больше максимального');
			return;
		}

		onSubmit({
			title: title.trim(),
			description: description.trim(),
			visibility,
			format: 'single_elimination',
			...(!initial ? { status } : {}),
			seedingMode,
			maxParticipants,
			bestOf: Number(bestOf) as 1 | 3 | 5,
			finalBestOf: Number(finalBestOf) as 1 | 3 | 5,
			hasThirdPlaceMatch,
			minPts: parsedMinPts,
			maxPts: parsedMaxPts,
			registrationStartsAt: datetimeLocalToIso(registrationStartsAt),
			registrationEndsAt: datetimeLocalToIso(registrationEndsAt),
			startsAt: startsIso,
			endsAt: datetimeLocalToIso(endsAt),
			checkInWindowMinutes,
			rules: validatedRules.rules,
		});
	};

	const shownError = localError ?? error;

	return (
		<form onSubmit={handleFormSubmit}>
			<Stack gap="lg">
				<FiligreePlaque padded>
					<Stack gap="lg">
						<Stack gap={4}>
							<Text
								fw={700}
								style={{
									fontFamily: 'var(--font-display, Georgia, serif)',
									fontSize: '1.45rem',
									lineHeight: 1.12,
									color: 'var(--text-vellum, #f2e6ce)',
								}}
							>
								Основные параметры и даты
							</Text>
							<Text size="sm" c="var(--text-sand)" style={{ lineHeight: 1.45 }}>
								Название, регламент, режим доступа, окно регистрации и формат турнирной сетки.
							</Text>
						</Stack>

						<TextInput
							required
							label="Название турнира"
							placeholder="Например: Кубок Сильвенарра · Зима"
							value={title}
							onChange={(event) => setTitle(event.currentTarget.value)}
						/>

						<Textarea
							label="Описание, регламент и призы"
							placeholder="Условия участия, расписание туров, особые замечания организатора…"
							minRows={4}
							autosize
							value={description}
							onChange={(event) => setDescription(event.currentTarget.value)}
						/>

						<SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
							<Stack gap={5}>
								<Text size="sm" c="#D6C6AA" fw={500}>
									Тип доступа
								</Text>
								<SegmentedControl
									fullWidth
									disabled={lockedBracket}
									value={visibility}
									onChange={(value) => setVisibility(value as TournamentVisibility)}
									data={[
										{ value: 'open', label: 'Открытый (свободная запись)' },
										{ value: 'closed', label: 'Закрытый (приглашения и код)' },
									]}
								/>
							</Stack>

							{!initial ? (
								<Stack gap={5}>
									<Text size="sm" c="#D6C6AA" fw={500}>
										Начальный статус
									</Text>
									<SegmentedControl
										fullWidth
										value={status}
										onChange={(value) => setStatus(value as 'draft' | 'registration')}
										data={[
											{ value: 'draft', label: 'Черновик (скрыт)' },
											{ value: 'registration', label: 'Сразу открыть набор' },
										]}
									/>
								</Stack>
							) : null}
						</SimpleGrid>

						<SimpleGrid cols={{ base: 1, sm: 2, md: 4 }} spacing="md">
							<TextInput
								required
								type="datetime-local"
								label="Старт турнира"
								value={startsAt}
								onChange={(event) => setStartsAt(event.currentTarget.value)}
							/>
							<TextInput
								type="datetime-local"
								label="Окончание (ориентир)"
								value={endsAt}
								onChange={(event) => setEndsAt(event.currentTarget.value)}
							/>
							<TextInput
								type="datetime-local"
								label="Старт регистрации"
								value={registrationStartsAt}
								onChange={(event) => setRegistrationStartsAt(event.currentTarget.value)}
							/>
							<TextInput
								type="datetime-local"
								label="Дедлайн регистрации"
								value={registrationEndsAt}
								onChange={(event) => setRegistrationEndsAt(event.currentTarget.value)}
							/>
						</SimpleGrid>

						<SimpleGrid cols={{ base: 1, sm: 2, md: 4 }} spacing="md">
							<Select
								disabled={lockedBracket}
								label="Лимит участников"
								value={String(maxParticipants)}
								onChange={(val) => setMaxParticipants(Number(val ?? 16))}
								data={[
									{ value: '4', label: '4 игрока' },
									{ value: '8', label: '8 игроков' },
									{ value: '16', label: '16 игроков' },
									{ value: '32', label: '32 игрока' },
									{ value: '64', label: '64 игрока' },
								]}
							/>
							<Select
								disabled={lockedBracket}
								label="Посев сетки"
								value={seedingMode}
								onChange={(val) => setSeedingMode((val as TournamentSeedingMode) ?? 'pts_desc')}
								data={[
									{ value: 'pts_desc', label: 'По рейтингу (ПТС)' },
									{ value: 'random', label: 'Случайный' },
									{ value: 'manual', label: 'Вручную' },
								]}
							/>
							<Select
								disabled={lockedBracket}
								label="Серия раундов"
								value={bestOf}
								onChange={(val) => setBestOf((val as '1' | '3' | '5') ?? '1')}
								data={[
									{ value: '1', label: 'Bo1 (до 1 победы)' },
									{ value: '3', label: 'Bo3 (до 2 побед)' },
									{ value: '5', label: 'Bo5 (до 3 побед)' },
								]}
							/>
							<Select
								disabled={lockedBracket}
								label="Серия финала"
								value={finalBestOf}
								onChange={(val) => setFinalBestOf((val as '1' | '3' | '5') ?? '3')}
								data={[
									{ value: '1', label: 'Bo1 (до 1 победы)' },
									{ value: '3', label: 'Bo3 (до 2 побед)' },
									{ value: '5', label: 'Bo5 (до 3 побед)' },
								]}
							/>
						</SimpleGrid>

						<SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
							<NumberInput
								disabled={lockedBracket}
								label="Мин. ПТС (необязательно)"
								min={0}
								max={10000}
								value={minPts}
								onChange={setMinPts}
								placeholder="Без порога"
							/>
							<NumberInput
								disabled={lockedBracket}
								label="Макс. ПТС (необязательно)"
								min={0}
								max={10000}
								value={maxPts}
								onChange={setMaxPts}
								placeholder="Без потолка"
							/>
							<NumberInput
								label="Окно явки (мин.)"
								min={5}
								max={180}
								value={checkInWindowMinutes}
								onChange={(val) => setCheckInWindowMinutes(Number(val) || 15)}
							/>
						</SimpleGrid>

						<Switch
							disabled={lockedBracket}
							label="Матч за 3-е место"
							description="Проигравшие полуфиналов сразятся за бронзовую позицию"
							checked={hasThirdPlaceMatch}
							onChange={(event) => setHasThirdPlaceMatch(event.currentTarget.checked)}
						/>
					</Stack>
				</FiligreePlaque>

				<MatchRulesForm
					mode="tournament"
					rules={rules}
					onChange={setRules}
					availableHeroes={heroes}
					disabled={lockedBracket}
				/>

				{shownError ? (
					<Text c="red" size="sm" role="alert">
						{shownError}
					</Text>
				) : null}

				<Group justify="flex-end" pt="xs">
					<Button type="submit" color="crimson" size="md" loading={busy}>
						{submitLabel}
					</Button>
				</Group>
			</Stack>
		</form>
	);
};
