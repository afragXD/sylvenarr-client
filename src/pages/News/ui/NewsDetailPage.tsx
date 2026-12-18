import { Stack, Text } from '@mantine/core';
import { Link, useLoaderData, useParams } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { useEffect, useState } from 'react';

import { fetchNewsBySlug, NEWS_CATEGORY_LABEL, type NewsItem } from '@/entities/news';
import { getSceneUrl, resolveStaticUrl } from '@/shared/lib/staticUrl';
import { FiligreePlaque } from '@/shared/ui/Filigree';
import { MarkdownBody } from '@/shared/ui/MarkdownBody';
import { PageFrame } from '@/shared/ui/PageFrame';

import classes from './NewsDetailPage.module.css';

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

export const NewsDetailPage = () => {
	const { slug } = useParams({ from: '/news/$slug' });
	const loaderItem = useLoaderData({ from: '/news/$slug' });
	const [item, setItem] = useState<NewsItem | null>(loaderItem);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (loaderItem && loaderItem.slug === slug) {
			setItem(loaderItem);
			setError(null);
			return;
		}
		void fetchNewsBySlug(slug)
			.then(setItem)
			.catch((err: unknown) => {
				setError(err instanceof Error ? err.message : 'Статья не найдена');
			});
	}, [loaderItem, slug]);

	if (error) {
		return (
			<PageFrame title="Вестник Сильвенарра" width="content">
				<Text c="red">{error}</Text>
			</PageFrame>
		);
	}

	if (!item) {
		return (
			<PageFrame title="Вестник Сильвенарра" width="content">
				<Text c="var(--app-text-muted)">Открываем статью…</Text>
			</PageFrame>
		);
	}

	return (
		<PageFrame
			title={item.title}
			eyebrow={`${NEWS_CATEGORY_LABEL[item.category]}${item.publishedAt ? ` · ${formatDate(item.publishedAt)}` : ''}`}
			lead={item.summary}
			scene={getSceneUrl('larian-grimoire.webp')}
			width="content"
		>
			<Stack gap="lg">
				<Link to="/news" className={classes.backLink}>
					<ArrowLeft size={15} aria-hidden="true" />
					<span>Ко всем новостям</span>
				</Link>

				<article>
					{item.publishedAt ? (
						<time dateTime={item.publishedAt} hidden>
							{formatDate(item.publishedAt)}
						</time>
					) : null}
					<FiligreePlaque>
						{item.coverUrl ? (
							<div className={classes.coverWrap}>
								<img
									src={resolveStaticUrl(item.coverUrl) ?? item.coverUrl}
									alt={item.title}
									className={classes.coverImg}
								/>
							</div>
						) : null}
						<div className={classes.articleBody}>
							<MarkdownBody>{item.body}</MarkdownBody>
						</div>
					</FiligreePlaque>
				</article>
			</Stack>
		</PageFrame>
	);
};
