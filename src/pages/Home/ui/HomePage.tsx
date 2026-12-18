import { useLoaderData } from '@tanstack/react-router';
import { useEffect, useState } from 'react';

import { fetchHeroes, type HeroClass } from '@/entities/hero';

import classes from './HomePage.module.css';
import {
	FaqSection,
	HeroBanner,
	HeroesShowcase,
	MechanicsSection,
	NewsSection,
	RelicVaultSection,
} from './sections';

export const HomePage = () => {
	const loaderData = useLoaderData({ from: '/' });
	const [heroes, setHeroes] = useState<HeroClass[]>(loaderData.heroes);
	const [heroCount, setHeroCount] = useState<number | null>(
		loaderData.heroes.length > 0 ? loaderData.heroes.length : null,
	);

	useEffect(() => {
		if (loaderData.heroes.length > 0) {
			return;
		}
		void fetchHeroes()
			.then((list) => {
				setHeroes(list);
				setHeroCount(list.length);
			})
			.catch(() => {
				setHeroes([]);
				setHeroCount(null);
			});
	}, [loaderData.heroes.length]);

	return (
		<div className={classes.page}>
			<HeroBanner heroes={heroes} heroCount={heroCount} />
			<MechanicsSection />
			<HeroesShowcase heroes={heroes} heroCount={heroCount} />
			<RelicVaultSection />
			<NewsSection
				initialNews={loaderData.news}
				initialLeaders={loaderData.leaders}
				initialPopularHeroes={loaderData.popularHeroes}
			/>
			<FaqSection />
		</div>
	);
};
