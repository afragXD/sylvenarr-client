import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';

import { FiligreeDivider, FiligreePlaque } from '@/shared/ui/Filigree';
import { Reveal, StaggerGroup, StaggerItem } from '@/shared/ui/Reveal';

import { MECHANIC_STEPS, type MechanicStageKind } from '../../model/mechanics';
import { MechanicStageVisual } from './MechanicStageVisual';
import styles from './MechanicsSection.module.css';

export const MechanicsSection = () => {
	const [activeId, setActiveId] = useState<MechanicStageKind>(MECHANIC_STEPS[0].id);
	const activeStep = MECHANIC_STEPS.find((step) => step.id === activeId) ?? MECHANIC_STEPS[0];

	return (
		<section id="duel-laws" className={styles.section} aria-labelledby="mechanics-heading">
			<div className={styles.topDivider}>
				<FiligreeDivider />
			</div>

			<div className={styles.shell}>
				<Reveal className={styles.headerBlock} y={14}>
					<span className="sylvenarr-eyebrow">Правила арены за одну минуту</span>
					<h2 id="mechanics-heading" className={styles.chapterTitle}>
						Три закона тактического поединка
					</h2>
				</Reveal>

				<div className={styles.theaterGrid}>
					<StaggerGroup className={styles.stepsList} stagger={0.08}>
						<div role="tablist" aria-label="Этапы поединка" className={styles.stepsList}>
							{MECHANIC_STEPS.map((step) => {
								const active = step.id === activeStep.id;
								return (
									<StaggerItem key={step.id} y={14}>
										<button
											type="button"
											role="tab"
											aria-selected={active}
											onClick={() => setActiveId(step.id)}
											className={[styles.stepItem, active ? styles.stepItemActive : null]
												.filter(Boolean)
												.join(' ')}
										>
											{active ? (
												<motion.span
													layoutId="duel-law-active-bar"
													className={styles.activeBar}
													transition={{ type: 'spring', stiffness: 380, damping: 32 }}
													aria-hidden
												/>
											) : null}
											<span className={styles.stepRoman}>{step.numeral}</span>
											<div className={styles.stepCopy}>
												<span className={styles.stepPhase}>{step.phaseTag}</span>
												<strong className={styles.stepTitle}>{step.title}</strong>
												{active ? (
													<motion.div
														initial={{ opacity: 0, y: 4 }}
														animate={{ opacity: 1, y: 0 }}
														transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
														className={styles.stepBodyWrap}
													>
														<p className={styles.stepBody}>{step.body}</p>
														<div className={styles.highlightsRow}>
															{step.highlights.map((item) => (
																<span key={item} className={styles.highlightBadge}>
																	{item}
																</span>
															))}
														</div>
													</motion.div>
												) : null}
											</div>
										</button>
									</StaggerItem>
								);
							})}
						</div>
					</StaggerGroup>

					<FiligreePlaque className={styles.boardPlaque}>
						<AnimatePresence mode="wait">
							<motion.div
								key={activeStep.id}
								initial={{ opacity: 0, y: 10 }}
								animate={{ opacity: 1, y: 0 }}
								exit={{ opacity: 0, y: -8 }}
								transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
							>
								<MechanicStageVisual stage={activeStep.id} />
							</motion.div>
						</AnimatePresence>
					</FiligreePlaque>
				</div>
			</div>
		</section>
	);
};
