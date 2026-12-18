import type { HeroRoleTag } from '../model/types';

import styles from './HeroRoleTags.module.css';

type HeroRoleTagsProps = {
	tags: ReadonlyArray<HeroRoleTag>;
};

const HUMAN_ROLE_LABELS: Readonly<Record<string, string>> = {
	'дд-мили': 'Ближний бой',
	'дд-рейндж': 'Дальний бой',
	'дд-маг': 'Боевой маг',
	'дд-воин': 'Ближний бой',
	'дд-стрелок': 'Дальний бой',
	дд: 'Ударный боец',
	аое: 'Урон по площади',
	криты: 'Критический удар',
	танк: 'Защитник передовой',
	саппорт: 'Поддержка отряда',
	баффер: 'Усиление союзников',
	дебаффер: 'Проклятия',
	хилер: 'Целитель',
	хил: 'Целитель',
	реген: 'Регенерация',
	морф: 'Смена облика',
	стелс: 'Скрытность',
	контроллер: 'Контроль поля',
};

function humanizeRoleTag(label: string): string {
	const key = label.trim().toLowerCase();
	return HUMAN_ROLE_LABELS[key] ?? label;
}

/**
 * Ролевые теги героя на живом русском языке без MMO-аббревиатур.
 */
export const HeroRoleTags = ({ tags }: HeroRoleTagsProps) => {
	if (tags.length === 0) {
		return null;
	}
	return (
		<ul className={styles.row} aria-label="Роли героя в бою">
			{tags.map((tag) => (
				<li key={tag.id} className={styles.tag} data-mood={tag.mood}>
					{humanizeRoleTag(tag.label)}
				</li>
			))}
		</ul>
	);
};
