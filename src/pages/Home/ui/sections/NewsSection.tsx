import { Link } from '@tanstack/react-router';
import { ArrowUpRight, Crown, Medal, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';

import { type FavoriteHeroStat, fetchFavoriteHeroes, getHeroPortraitUrl } from '@/entities/hero';
import { fetchNewsList, NEWS_CATEGORY_LABEL, type NewsSummary } from '@/entities/news';
import { fetchRating, type RatingRow } from '@/entities/rating';
import { getSceneUrl, resolveStaticUrl } from '@/shared/lib/staticUrl';
import { FiligreeDivider, FiligreePlaque, HeraldicBanner } from '@/shared/ui/Filigree';
import { OrnateLink } from '@/shared/ui/OrnateButton';
import { PlayerIdentity } from '@/shared/ui/PlayerAvatar';
import { Reveal, StaggerGroup, StaggerItem } from '@/shared/ui/Reveal';

import styles from './NewsSection.module.css';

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

const BANNER_TITLES: Record<1 | 2 | 3, string> = {
	1: '1-е место · Чемпион арены',
	2: '2-е место · Серебряный призёр',
	3: '3-е место · Бронзовый призёр',
};

type NewsSectionProps = {
	initialNews?: NewsSummary[];
	initialLeaders?: RatingRow[];
	initialPopularHeroes?: FavoriteHeroStat[];
};

export const NewsSection = ({
	initialNews = [],
	initialLeaders = [],
	initialPopularHeroes = [],
}: NewsSectionProps) => {
	const [news, setNews] = useState<NewsSummary[]>(initialNews);
	const [leaders, setLeaders] = useState<RatingRow[]>(initialLeaders);
	const [popularHeroes, setPopularHeroes] = useState<FavoriteHeroStat[]>(initialPopularHeroes);

	useEffect(() => {
		if (initialNews.length === 0) {
			void fetchNewsList({ limit: 4 })
				.then((result) => setNews(result.items))
				.catch(() => setNews([]));
		}

		if (initialLeaders.length === 0) {
			void fetchRating()
				.then((rows) => setLeaders(rows.slice(0, 7)))
				.catch(() => setLeaders([]));
		}

		if (initialPopularHeroes.length === 0) {
			void fetchFavoriteHeroes(4)
				.then((items) => setPopularHeroes(items.slice(0, 4)))
				.catch(() => setPopularHeroes([]));
		}
	}, [initialLeaders.length, initialNews.length, initialPopularHeroes.length]);

	if (news.length === 0 && leaders.length === 0) {
		return null;
	}

	const topThree = leaders.slice(0, 3);
	const podiumOrder: Array<{ row: RatingRow; rank: 1 | 2 | 3 }> = [];
	if (topThree[1]) {
		podiumOrder.push({ row: topThree[1], rank: 2 });
	}
	if (topThree[0]) {
		podiumOrder.push({ row: topThree[0], rank: 1 });
	}
	if (topThree[2]) {
		podiumOrder.push({ row: topThree[2], rank: 3 });
	}

	const chasers = leaders.slice(3, 7);
	const [feature, ...restNews] = news;
	const dispatches = restNews.slice(0, 3);

	return (
		<>
			{leaders.length > 0 ? (
				<section className={styles.hallSection} aria-labelledby="hall-of-fame-heading">
					<div className={styles.backdrop} aria-hidden>
						<img
							src={getSceneUrl('larian-warhall.webp')}
							alt=""
							className={styles.backdropImg}
							loading="lazy"
							draggable={false}
						/>
						<div className={styles.vignette} />
					</div>

					<div className={styles.shell}>
						<FiligreeDivider />

						<Reveal className={styles.headerRow} y={16}>
							<div>
								<span className="sylvenarr-eyebrow">Соревновательный сезон</span>
								<h2 id="hall-of-fame-heading" className={styles.title}>
									Зал славы Сильвенарра
								</h2>
							</div>
							<OrnateLink to="/rating" variant="outline" size="md">
								Полная таблица игроков
							</OrnateLink>
						</Reveal>

						{podiumOrder.length > 0 ? (
							<div className={styles.bannersGrid}>
								{podiumOrder.map(({ row, rank }) => {
									const total = row.wins + row.losses;
									const winPct = total > 0 ? Math.round((row.wins / total) * 100) : 0;
									return (
										<HeraldicBanner
											key={row.playerId}
											rank={rank}
											className={rank === 1 ? styles.bannerChampion : styles.bannerFlank}
										>
											<span className={styles.bannerCrestIcon} aria-hidden>
												{rank === 1 ? <Crown size={22} /> : <Medal size={20} />}
											</span>
											<span className={styles.bannerRankLabel}>{BANNER_TITLES[rank]}</span>
											<div className={styles.bannerIdentity}>
												<PlayerIdentity
													name={row.displayName}
													avatarUrl={row.avatarUrl}
													size={rank === 1 ? 46 : 40}
												/>
											</div>
											<div className={styles.bannerScore}>
												<strong>{row.pts}</strong>
												<span>очков рейтинга</span>
											</div>
											<div className={styles.bannerRecord}>
												<span>Побед: {row.wins}</span>
												<i aria-hidden />
												<span>Доля побед: {winPct}%</span>
											</div>
										</HeraldicBanner>
									);
								})}
							</div>
						) : null}

						<div className={styles.lowerHallGrid}>
							{chasers.length > 0 ? (
								<Reveal className={styles.ledgerBox} delay={0.08} y={16}>
									<div className={styles.subHead}>
										<span>Ближайшие претенденты</span>
										<Link to="/rating" className={styles.inlineLink}>
											<span>Смотреть весь список</span>
											<ArrowUpRight size={14} aria-hidden />
										</Link>
									</div>
									<StaggerGroup as="ol" className={styles.chasersList} stagger={0.06}>
										{chasers.map((row, idx) => (
											<StaggerItem as="li" key={row.playerId} className={styles.chaserRow} y={10}>
												<span className={styles.chaserRank}>{idx + 4}-е</span>
												<div className={styles.chaserPlayer}>
													<PlayerIdentity
														name={row.displayName}
														avatarUrl={row.avatarUrl}
														size={30}
													/>
												</div>
												<div className={styles.chaserStats}>
													<strong>{row.pts} очк.</strong>
													<span>
														{row.wins} побед / {row.losses} пораж.
													</span>
												</div>
											</StaggerItem>
										))}
									</StaggerGroup>
								</Reveal>
							) : null}

							{popularHeroes.length > 0 ? (
								<Reveal className={styles.ledgerBox} delay={0.14} y={16}>
									<div className={styles.subHead}>
										<span>
											<Sparkles size={14} aria-hidden /> Любимцы игроков в боях
										</span>
										<Link to="/heroes/popular" className={styles.inlineLink}>
											<span>Статистика выбора</span>
											<ArrowUpRight size={14} aria-hidden />
										</Link>
									</div>
									<StaggerGroup className={styles.favoritesGrid} stagger={0.07}>
										{popularHeroes.map((hero) => (
											<StaggerItem key={hero.code} y={10}>
												<Link
													to="/heroes/$code"
													params={{ code: hero.code }}
													className={styles.favoriteMedal}
												>
													<img
														src={getHeroPortraitUrl(hero.code)}
														alt=""
														loading="lazy"
														decoding="async"
														draggable={false}
													/>
													<div>
														<strong>{hero.displayName}</strong>
														<span>Взят в отряд: {hero.pickCount} раз</span>
													</div>
												</Link>
											</StaggerItem>
										))}
									</StaggerGroup>
								</Reveal>
							) : null}
						</div>
					</div>
				</section>
			) : null}

			{news.length > 0 ? (
				<section className={styles.gazetteSection} aria-labelledby="gazette-heading">
					<div className={styles.shell}>
						<FiligreeDivider />

						<Reveal className={styles.headerRow} y={16}>
							<div>
								<span className="sylvenarr-eyebrow">Вестник Сильвенарра</span>
								<h2 id="gazette-heading" className={styles.title}>
									Свежие вести и обновления игры
								</h2>
							</div>
							<OrnateLink to="/news" variant="outline" size="md">
								Все выпуски новостей
							</OrnateLink>
						</Reveal>

						<div className={styles.gazetteGrid}>
							{feature ? (
								<Link
									to="/news/$slug"
									params={{ slug: feature.slug }}
									className={styles.leadArticleLink}
								>
									<FiligreePlaque className={styles.leadArticle}>
										{feature.coverUrl ? (
											<div className={styles.leadCover}>
												<img
													src={resolveStaticUrl(feature.coverUrl) ?? feature.coverUrl}
													alt=""
													loading="lazy"
												/>
											</div>
										) : null}
										<div className={styles.leadBody}>
											<span className={styles.articleDate}>
												{NEWS_CATEGORY_LABEL[feature.category]}
												{feature.publishedAt ? ` · ${formatDate(feature.publishedAt)}` : ''}
											</span>
											<h3 className={styles.leadTitle}>{feature.title}</h3>
											<p className={styles.leadSummary}>{feature.summary}</p>
											<span className={styles.readMore}>
												<span>Читать выпуск целиком</span>
												<ArrowUpRight size={15} aria-hidden />
											</span>
										</div>
									</FiligreePlaque>
								</Link>
							) : null}

							{dispatches.length > 0 ? (
								<StaggerGroup className={styles.dispatchColumn} stagger={0.08}>
									{dispatches.map((item) => (
										<StaggerItem key={item.id} className={styles.dispatchItem} y={14}>
											<Link
												to="/news/$slug"
												params={{ slug: item.slug }}
												className={styles.dispatchCard}
											>
												<span className={styles.articleDate}>
													{NEWS_CATEGORY_LABEL[item.category]}
													{item.publishedAt ? ` · ${formatDate(item.publishedAt)}` : ''}
												</span>
												<h4 className={styles.dispatchTitle}>{item.title}</h4>
												<p className={styles.dispatchSummary}>{item.summary}</p>
											</Link>
										</StaggerItem>
									))}
								</StaggerGroup>
							) : null}
						</div>
					</div>
				</section>
			) : null}
		</>
	);
};
