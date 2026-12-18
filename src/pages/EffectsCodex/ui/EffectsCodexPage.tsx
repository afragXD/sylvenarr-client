import { Stack, Text, TextInput } from '@mantine/core';
import { Search } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useMemo, useState } from 'react';

import { type EffectMeta, listBuffs, listDebuffs } from '@/features/battle';
import { getSceneUrl } from '@/shared/lib/staticUrl';
import { CodexSubnav } from '@/shared/ui/CodexSubnav';
import { FiligreePlaque } from '@/shared/ui/Filigree';
import { GoldRule } from '@/shared/ui/GoldRule';
import { PageFrame } from '@/shared/ui/PageFrame';

import styles from './EffectsCodexPage.module.css';

export const EffectsCodexPage = () => {
	const [query, setQuery] = useState('');
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const reduced = useReducedMotion();

	const { filteredBuffs, filteredDebuffs, all, total, shown } = useMemo(() => {
		const buffs = listBuffs();
		const debuffs = listDebuffs();
		const q = query.trim().toLocaleLowerCase('ru');
		const match = (effect: EffectMeta) => {
			if (!q) {
				return true;
			}
			const hay = [effect.label, effect.description, effect.mechanics, effect.id]
				.join(' ')
				.toLocaleLowerCase('ru');
			return hay.includes(q);
		};
		const nextBuffs = buffs.filter(match);
		const nextDebuffs = debuffs.filter(match);
		const merged = [...nextBuffs, ...nextDebuffs];
		return {
			filteredBuffs: nextBuffs,
			filteredDebuffs: nextDebuffs,
			all: merged,
			total: buffs.length + debuffs.length,
			shown: merged.length,
		};
	}, [query]);

	const selected = all.find((effect) => effect.id === selectedId) ?? all[0] ?? null;

	const toolbar = (
		<div className={styles.listToolbar}>
			<TextInput
				leftSection={<Search size={16} />}
				placeholder="Найти состояние по названию или действию в бою…"
				value={query}
				onChange={(event) => setQuery(event.currentTarget.value)}
				aria-label="Поиск боевых состояний"
				className={styles.search}
			/>
			<Text size="sm" c="var(--text-ash)" className="sylvenarr-tabular">
				{shown === total ? `${total} состояний` : `${shown} из ${total}`}
			</Text>
		</div>
	);

	return (
		<PageFrame
			width="wide"
			eyebrow="Книга мира"
			title="Боевые состояния и чары"
			lead="Шестьдесят одно состояние на поле боя: благословения, защитные обереги, проклятия, стихийные раны и правила их снятия."
			scene={getSceneUrl('larian-grimoire.webp')}
			actions={<CodexSubnav />}
		>
			{shown === 0 ? (
				<div className={styles.listColumn}>
					{toolbar}
					<Text c="var(--app-text-muted)">Ничего не найдено по запросу «{query.trim()}».</Text>
				</div>
			) : (
				<div className={styles.layout}>
					<div className={styles.listColumn}>
						{toolbar}
						<FiligreePlaque className={styles.gridPanel} contentClassName={styles.gridInner}>
							{filteredBuffs.length > 0 ? (
								<EffectGrid
									title="Благословения и защита"
									effects={filteredBuffs}
									selectedId={selected?.id ?? null}
									onSelect={setSelectedId}
								/>
							) : null}
							{filteredDebuffs.length > 0 ? (
								<EffectGrid
									title="Проклятия и ослабления"
									effects={filteredDebuffs}
									selectedId={selected?.id ?? null}
									onSelect={setSelectedId}
								/>
							) : null}
						</FiligreePlaque>
					</div>

					{selected ? (
						<FiligreePlaque
							tone={selected.kind === 'buff' ? 'brass' : 'crimson'}
							className={styles.detailPanel}
						>
							<AnimatePresence mode="wait">
								<motion.div
									key={selected.id}
									initial={reduced ? false : { opacity: 0, y: 8 }}
									animate={{ opacity: 1, y: 0 }}
									exit={reduced ? undefined : { opacity: 0, y: -6 }}
									transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
								>
									<Stack gap="sm" className={styles.detailBody}>
										<div className={styles.detailIconBadge} data-kind={selected.kind}>
											{(() => {
												const Icon = selected.Icon;
												return <Icon size={26} strokeWidth={1.7} />;
											})()}
										</div>
										<span className={styles.kind} data-kind={selected.kind}>
											{selected.kind === 'buff'
												? 'Благословение и усиление'
												: 'Проклятие и ослабление'}
										</span>
										<h2 className={styles.detailTitle}>{selected.label}</h2>
										<GoldRule align="start" />
										<Text c="var(--text-vellum)" style={{ lineHeight: 1.6 }}>
											{selected.description}
										</Text>
										<div className={styles.mechanicsBox}>
											<span className={styles.mechanicsLabel}>Как работает в бою</span>
											<p className={styles.mechanics}>{selected.mechanics}</p>
										</div>
										{selected.exampleAtL ? (
											<Text size="xs" c="var(--text-ash)" className="sylvenarr-tabular">
												{selected.exampleAtL}
											</Text>
										) : null}
									</Stack>
								</motion.div>
							</AnimatePresence>
						</FiligreePlaque>
					) : null}
				</div>
			)}
		</PageFrame>
	);
};

const EffectGrid = ({
	title,
	effects,
	selectedId,
	onSelect,
}: {
	title: string;
	effects: EffectMeta[];
	selectedId: string | null;
	onSelect: (id: string) => void;
}) => (
	<div className={styles.group}>
		<p className={styles.groupTitle}>{title}</p>
		<div className={styles.iconGrid} role="listbox" aria-label={title}>
			{effects.map((effect) => {
				const Icon = effect.Icon;
				const selected = effect.id === selectedId;
				return (
					<button
						key={effect.id}
						type="button"
						role="option"
						aria-selected={selected}
						aria-label={effect.label}
						className={styles.iconBtn}
						data-kind={effect.kind}
						data-selected={selected || undefined}
						onClick={() => onSelect(effect.id)}
					>
						<span className={styles.icon} aria-hidden>
							<Icon size={19} strokeWidth={1.75} />
						</span>
						<span className={styles.iconLabel}>{effect.label}</span>
					</button>
				);
			})}
		</div>
	</div>
);
