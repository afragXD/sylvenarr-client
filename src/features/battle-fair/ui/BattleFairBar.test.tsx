import { describe, expect, test } from 'bun:test';
import { MantineProvider } from '@mantine/core';
import { renderToStaticMarkup } from 'react-dom/server';

import { theme } from '@/app/providers/theme';
import type { BattleUnit, FairSummary, InventoryStack } from '@/entities/match';

import { BattleFairBar } from './BattleFairBar';

function makeUnit(
	overrides: Partial<BattleUnit> & Pick<BattleUnit, 'id' | 'team' | 'displayName'>,
): BattleUnit {
	return {
		playerId: overrides.team === 0 ? 'h' : 'g',
		heroClassCode: 'Titan',
		row: 0,
		column: 0,
		health: 200,
		maxHp: 200,
		alive: true,
		defending: false,
		effects: [],
		isSummon: false,
		horseIsDead: false,
		mana: 10,
		maxMana: 10,
		damage: 30,
		armor: 10,
		initiative: 20,
		dodge: 0,
		luck: 0,
		accuracy: 100,
		power: 20,
		critBank: 0,
		ultaCharges: 0,
		perks: ['MISC'],
		...overrides,
	};
}

describe('BattleFairBar', () => {
	test('renders distinct shop and own-bag sections and excludes enslaved enemy perks', () => {
		const units: BattleUnit[] = [
			makeUnit({
				id: 'mer',
				team: 0,
				heroClassCode: 'Mermaid',
				displayName: 'Русалка',
				perks: ['MISC'],
			}),
			makeUnit({
				id: 'tit',
				team: 0,
				enslavedOriginTeam: 1,
				heroClassCode: 'Titan',
				displayName: 'Титан Врага',
				perks: ['MISC', 'ARTIFACTS'],
			}),
		];

		const fair: FairSummary = {
			index: 1,
			turnTeam: 0,
			stopped: [false, false],
			traderIds: ['mer', 'tit'],
			shop: [
				{
					code: 316,
					name: 'Кольцо власти',
					description: 'Усиливает героя',
					category: 6,
					tier: 3,
					cost: 400,
					buyPrice: 440,
				},
			],
			sellByTeam: [
				[
					{
						code: 327,
						name: 'Акция компании "Белетор&Сыновья"',
						description: 'Ценная бумага для выгодной перепродажи на ярмарке.',
						category: 7,
						tier: 3,
						quantity: 2,
						sellPrice: 280,
					},
				],
				[],
			],
		};

		const myInventory: InventoryStack[] = [
			{
				code: 327,
				name: 'Акция компании "Белетор&Сыновья"',
				description: 'Ценная бумага для выгодной перепродажи на ярмарке.',
				quantity: 2,
				category: 7,
				tier: 3,
				target: 'sellOnly',
			},
		];

		const html = renderToStaticMarkup(
			<MantineProvider theme={theme}>
				<BattleFairBar
					fair={fair}
					units={units}
					myInventory={myInventory}
					hostGold={900}
					guestGold={850}
					myTeam={0}
					isMyTurn
					busy={false}
					hostName="Игрок 1"
					guestName="Игрок 2"
					onBuy={() => undefined}
					onSell={() => undefined}
					onSellAll={() => undefined}
					onStop={() => undefined}
				/>
			</MantineProvider>,
		);

		expect(html).toContain('Прилавок ярмарки');
		expect(html).toContain('Покупка');
		expect(html).toContain('Ваша сумка');
		expect(html).toContain('Свои предметы · Продажа');
		expect(html).toContain('Продать · +280');
		expect(html).toContain('Акция компании &quot;Белетор&amp;Сыновья&quot;');
		// Порабощённый враг (enslavedOriginTeam: 1) не должен попадать в список наших перков и разблокировать Артефакты
		expect(html).not.toContain('Титан Врага');
		expect(html).toContain('Нужен: Артефакты');
	});
});
