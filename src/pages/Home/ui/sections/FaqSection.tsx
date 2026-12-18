import { Accordion } from '@mantine/core';
import { useUnit } from 'effector-react';
import { Swords } from 'lucide-react';

import { $player, $sessionChecked } from '@/entities/player';
import { getSceneUrl } from '@/shared/lib/staticUrl';
import { RuneGateIcon } from '@/shared/ui/BrandMark';
import { FiligreeDivider, FiligreePlaque } from '@/shared/ui/Filigree';
import { MarkdownBody } from '@/shared/ui/MarkdownBody';
import { OrnateLink } from '@/shared/ui/OrnateButton';

import { FAQ_ITEMS } from '../../model/faq';
import styles from './FaqSection.module.css';

export const FaqSection = () => {
	const player = useUnit($player);
	const sessionChecked = useUnit($sessionChecked);

	return (
		<>
			<section className={styles.faqSection} id="faq" aria-labelledby="faq-heading">
				<div className={styles.shell}>
					<FiligreeDivider />

					<div className={styles.faqGrid}>
						<div className={styles.introCol}>
							<span className="sylvenarr-eyebrow">Перед первым боем</span>
							<h2 id="faq-heading" className={styles.title}>
								Понятные ответы на главные вопросы
							</h2>
							<p className={styles.lead}>
								Всё, что стоит знать новичку о правилах поединка, игре с друзьями, снаряжении и
								сохранении прогресса.
							</p>

							<div className={styles.keyFacts}>
								<div className={styles.factItem}>
									<strong>Бесплатно и честно</strong>
									<span>Оба игрока выходят на арену в равных условиях без платных усилителей.</span>
								</div>
								<div className={styles.factItem}>
									<strong>Прямо в браузере</strong>
									<span>
										Откройте ссылку на компьютере или телефоне — скачивать ничего не нужно.
									</span>
								</div>
								<div className={styles.factItem}>
									<strong>Дуэли с друзьями по коду</strong>
									<span>Создайте комнату за пару секунд и отправьте сопернику короткий код.</span>
								</div>
							</div>
						</div>

						<FiligreePlaque className={styles.accordionPlaque}>
							<Accordion variant="default" radius="xs" chevronPosition="right">
								{FAQ_ITEMS.map((item) => (
									<Accordion.Item
										key={item.question}
										value={item.question}
										className={styles.faqItem}
									>
										<Accordion.Control className={styles.faqControl}>
											{item.question}
										</Accordion.Control>
										<Accordion.Panel>
											<MarkdownBody className={styles.faqAnswer}>{item.answer}</MarkdownBody>
										</Accordion.Panel>
									</Accordion.Item>
								))}
							</Accordion>
						</FiligreePlaque>
					</div>
				</div>
			</section>

			<section className={styles.finalePortal} aria-label="Приглашение в игру">
				<div className={styles.portalBackdrop} aria-hidden>
					<img
						src={getSceneUrl('larian-colosseum.webp')}
						alt=""
						className={styles.portalImg}
						loading="lazy"
						draggable={false}
					/>
					<div className={styles.portalShade} />
				</div>

				<div className={styles.portalInner}>
					<span className={styles.portalCrest} aria-hidden>
						<RuneGateIcon size={46} />
					</span>
					<span className="sylvenarr-eyebrow">Врата арены открыты</span>
					<h2 className={styles.portalTitle}>Соберите свой первый отряд сегодня</h2>
					<p className={styles.portalText}>
						{player
							? 'Создайте комнату поединка, выберите любимых героев или пригласите соперника по коду.'
							: 'Войдите через Яндекс или по логину за пять секунд — двадцать семь героев и живые соперники уже ждут вашего хода.'}
					</p>
					{sessionChecked ? (
						<div className={styles.portalActions}>
							<OrnateLink to={player ? '/lobby' : '/sign-in'} variant="crimson" size="lg">
								<Swords size={18} aria-hidden />
								<span>{player ? 'Перейти в зал боёв' : 'Начать игру бесплатно'}</span>
							</OrnateLink>
							<OrnateLink to="/heroes" variant="outline" size="lg">
								Книга всех героев
							</OrnateLink>
						</div>
					) : null}
				</div>
			</section>
		</>
	);
};
