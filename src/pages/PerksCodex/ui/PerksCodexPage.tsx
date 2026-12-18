import { Group, Loader, Select, Stack, Text, TextInput } from '@mantine/core';
import { useLoaderData } from '@tanstack/react-router';
import { Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { categoryLabel, fetchPerks, type PerkBrief } from '@/entities/item';
import { getSceneUrl } from '@/shared/lib/staticUrl';
import { CodexSubnav } from '@/shared/ui/CodexSubnav';
import { FiligreePlaque } from '@/shared/ui/Filigree';
import { PageFrame } from '@/shared/ui/PageFrame';
import { PerkGlyph } from '@/shared/ui/PerkGlyph';

import styles from './PerksCodexPage.module.css';

const KIND_OPTIONS = [
	{ value: 'item', label: 'Владение видами снаряжения' },
	{ value: 'other', label: 'Боевые и золотые усиления' },
];

export const PerksCodexPage = () => {
	const loaderPerks = useLoaderData({ from: '/heroes/perks' });
	const [perks, setPerks] = useState<PerkBrief[]>(loaderPerks);
	const [pending, setPending] = useState(loaderPerks.length === 0);
	const [error, setError] = useState<string | null>(null);
	const [query, setQuery] = useState('');
	const [kind, setKind] = useState<string | null>(null);

	useEffect(() => {
		if (loaderPerks.length > 0) {
			return;
		}
		let cancelled = false;
		setPending(true);
		setError(null);
		fetchPerks()
			.then((nextPerks) => {
				if (!cancelled) {
					setPerks(nextPerks);
				}
			})
			.catch((err: unknown) => {
				if (!cancelled) {
					setError(err instanceof Error ? err.message : 'Не удалось загрузить особые навыки');
				}
			})
			.finally(() => {
				if (!cancelled) {
					setPending(false);
				}
			});
		return () => {
			cancelled = true;
		};
	}, [loaderPerks.length]);

	const filteredPerks = useMemo(() => {
		const q = query.trim().toLocaleLowerCase('ru');
		return perks.filter((perk) => {
			if (kind && perk.kind !== kind) {
				return false;
			}
			if (!q) {
				return true;
			}
			const hay = [perk.name, perk.description, perk.id, perk.kind]
				.join(' ')
				.toLocaleLowerCase('ru');
			return hay.includes(q);
		});
	}, [perks, query, kind]);

	return (
		<PageFrame
			width="wide"
			eyebrow="Книга мира"
			title="Особые навыки героев"
			lead="Двадцать пять навыков развития между раундами: одни усиливают бойца и приток золота, другие открывают доступ к редким видам артефактов."
			scene={getSceneUrl('larian-grimoire.webp')}
			actions={<CodexSubnav />}
		>
			{pending ? (
				<Group justify="center" py="xl">
					<Loader color="brand" />
				</Group>
			) : null}

			{error ? <Text c="var(--app-text-muted)">{error}</Text> : null}

			{!pending && !error ? (
				<Stack gap="lg">
					<div className={styles.filters}>
						<TextInput
							className={styles.search}
							label="Поиск навыка"
							leftSection={<Search size={16} />}
							placeholder="Название или свойство навыка…"
							value={query}
							onChange={(event) => setQuery(event.currentTarget.value)}
							aria-label="Поиск особых навыков"
						/>
						<Select
							className={styles.filterControl}
							label="Назначение"
							placeholder="Все навыки"
							clearable
							data={KIND_OPTIONS}
							value={kind}
							onChange={setKind}
						/>
						<Text size="sm" c="var(--text-ash)" className="sylvenarr-tabular" pb={8}>
							{filteredPerks.length === perks.length
								? `${perks.length} навыков`
								: `${filteredPerks.length} из ${perks.length}`}
						</Text>
					</div>

					{filteredPerks.length === 0 ? (
						<Text c="var(--app-text-muted)">По запросу навыков не найдено.</Text>
					) : (
						<div className={styles.perkGrid}>
							{filteredPerks.map((perk) => (
								<FiligreePlaque
									key={perk.id}
									tone={perk.kind === 'item' ? 'brass' : 'crimson'}
									className={styles.perkCard}
									contentClassName={styles.perkInner}
								>
									<div className={styles.perkHead}>
										<PerkGlyph perkId={perk.id} size={42} title={perk.name} />
										<div>
											<span className={styles.perkKind}>
												{perk.kind === 'item'
													? `Владение${perk.category ? ` · ${categoryLabel(perk.category)}` : ''}`
													: 'Боевое мастерство'}
											</span>
											<h2 className={styles.perkName}>{perk.name}</h2>
										</div>
									</div>
									<p className={styles.perkDesc}>{perk.description}</p>
								</FiligreePlaque>
							))}
						</div>
					)}
				</Stack>
			) : null}
		</PageFrame>
	);
};
