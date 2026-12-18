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
	const [heroes, setHeroes] = useState<HeroClass[]>([]);
	const [heroCount, setHeroCount] = useState<number | null>(null);

	useEffect(() => {
		void fetchHeroes()
			.then((list) => {
				setHeroes(list);
				setHeroCount(list.length);
			})
			.catch(() => {
				setHeroes([]);
				setHeroCount(null);
			});
	}, []);

	return (
		<div className={classes.page}>
			<HeroBanner heroes={heroes} heroCount={heroCount} />
			<MechanicsSection />
			<HeroesShowcase heroes={heroes} heroCount={heroCount} />
			<RelicVaultSection />
			<NewsSection />
			<FaqSection />
		</div>
	);
};
