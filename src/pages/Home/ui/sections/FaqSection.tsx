import { Accordion } from '@mantine/core';

import { MarkdownBody } from '@/shared/ui/MarkdownBody';
import { OrnateFrame } from '@/shared/ui/OrnateFrame';
import { Reveal, RevealItem } from '@/shared/ui/Reveal';
import { SectionHeading } from '@/shared/ui/SectionHeading';

import { FAQ_ITEMS } from '../../model/faq';
import classes from '../HomePage.module.css';

export const FaqSection = () => {
	return (
		<section className={classes.section} id="faq" aria-labelledby="faq-heading">
			<Reveal>
				<RevealItem index={0}>
					<SectionHeading title="Вопросы и ответы" id="faq-heading" align="center" />
				</RevealItem>
				<RevealItem index={1}>
					<OrnateFrame variant="panel">
						<Accordion variant="separated" radius={0} chevronPosition="right">
							{FAQ_ITEMS.map((item) => (
								<Accordion.Item
									key={item.question}
									value={item.question}
									className={classes.faqItem}
								>
									<Accordion.Control>{item.question}</Accordion.Control>
									<Accordion.Panel>
										<MarkdownBody className={classes.faqAnswer}>{item.answer}</MarkdownBody>
									</Accordion.Panel>
								</Accordion.Item>
							))}
						</Accordion>
					</OrnateFrame>
				</RevealItem>
			</Reveal>
		</section>
	);
};
