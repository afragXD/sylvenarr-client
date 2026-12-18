import { Group, Loader, Text } from '@mantine/core';
import { Link, useLoaderData } from '@tanstack/react-router';
import { ArrowUpRight } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

import { fetchNewsList, NEWS_CATEGORY_LABEL, type NewsSummary } from '@/entities/news';
import { getSceneUrl, resolveStaticUrl } from '@/shared/lib/staticUrl';
import { FiligreePlaque } from '@/shared/ui/Filigree';
import { OrnateButton } from '@/shared/ui/OrnateButton';
import { PageFrame } from '@/shared/ui/PageFrame';

import classes from './NewsListPage.module.css';

const formatDate = (iso: string | null): string => {
	if (!iso) {
		return '';
	}
	return new Intl.DateTimeFormat('ru-RU', {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
	}).format(new Date(iso));
};

export const NewsListPage = () => {
	const loaderData = useLoaderData({ from: '/news/' });
	const [items, setItems] = useState<NewsSummary[]>(loaderData.items);
	const [cursor, setCursor] = useState<string | null>(loaderData.nextCursor);
	const [loading, setLoading] = useState(loaderData.items.length === 0);
	const [error, setError] = useState<string | null>(null);

	const load = useCallback(async (next?: string | null, append = false) => {
		setLoading(true);
		setError(null);
		try {
			const result = await fetchNewsList({ limit: 9, cursor: next });
			setItems((prev) => (append ? [...prev, ...result.items] : result.items));
			setCursor(result.nextCursor);
		} catch (err) {
			setError(err instanceof Error ? err.message : 'Не удалось загрузить новости');
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		if (loaderData.items.length > 0) {
			return;
		}
		void load();
	}, [load, loaderData.items.length]);

	const [feature, ...rest] = items;

	return (
		<PageFrame
			title="Вестник Сильвенарра"
			eyebrow="Новости и обновления"
			lead="Свежие обновления игры, изменения баланса героев, анонсы новых персонажей и рассказы разработчиков."
			scene={getSceneUrl('larian-grimoire.webp')}
			width="wide"
		>
			{loading && items.length === 0 ? (
				<Group gap="sm" py="xl">
					<Loader color="brand" size="sm" />
					<Text size="sm" c="var(--app-text-muted)">
						Открываем свежие выпуски Вестника…
					</Text>
				</Group>
			) : null}

			{error ? <Text c="red">{error}</Text> : null}

			{feature ? (
				<Link to="/news/$slug" params={{ slug: feature.slug }} className={classes.link}>
					<FiligreePlaque tone="crimson" className={classes.featureCard}>
						<div className={classes.feature}>
							{feature.coverUrl ? (
								<div className={classes.featureCoverWrap}>
									<img
										src={resolveStaticUrl(feature.coverUrl) ?? feature.coverUrl}
										alt={feature.title}
										className={classes.featureCover}
									/>
								</div>
							) : null}
							<div className={classes.copy}>
								<span className={classes.meta}>
									Главный выпуск · {NEWS_CATEGORY_LABEL[feature.category]}
									{feature.publishedAt ? ` · ${formatDate(feature.publishedAt)}` : ''}
								</span>
								<h2 className={classes.featureTitle}>{feature.title}</h2>
								<p className={classes.summary}>{feature.summary}</p>
								<span className={classes.read}>
									<span>Читать статью</span>
									<ArrowUpRight size={15} aria-hidden="true" />
								</span>
							</div>
						</div>
					</FiligreePlaque>
				</Link>
			) : null}

			{rest.length > 0 ? (
				<div className={classes.grid}>
					{rest.map((item) => (
						<Link
							key={item.id}
							to="/news/$slug"
							params={{ slug: item.slug }}
							className={classes.link}
						>
							<FiligreePlaque className={classes.gridCard}>
								{item.coverUrl ? (
									<div className={classes.cardCoverWrap}>
										<img
											src={resolveStaticUrl(item.coverUrl) ?? item.coverUrl}
											alt={item.title}
											className={classes.cardCover}
											loading="lazy"
										/>
									</div>
								) : null}
								<div className={classes.cardBody}>
									<span className={classes.meta}>
										{NEWS_CATEGORY_LABEL[item.category]}
										{item.publishedAt ? ` · ${formatDate(item.publishedAt)}` : ''}
									</span>
									<h3 className={classes.cardTitle}>{item.title}</h3>
									<p className={classes.cardSummary}>{item.summary}</p>
								</div>
							</FiligreePlaque>
						</Link>
					))}
				</div>
			) : null}

			{cursor ? (
				<div>
					<OrnateButton
						variant="outline"
						disabled={loading}
						onClick={() => void load(cursor, true)}
					>
						Показать более ранние новости
					</OrnateButton>
				</div>
			) : null}

			{!loading && items.length === 0 && !error ? (
				<Text c="var(--app-text-muted)">Новостей пока нет.</Text>
			) : null}
		</PageFrame>
	);
};
