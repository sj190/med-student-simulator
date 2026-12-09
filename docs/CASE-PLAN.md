# Case plan (M7 case pools)

Which case goes on which floor, its main topics and its patient, so case authors don't collide.
A floor's pool is every case in `content/cases/<floor>/`. Targets: IM 60, Peds 40, the others 30;
launch goal 20 per floor. Topic ids come from `content/topic-index.csv` (first id = main diagnosis).

Rules kept here
- One main diagnosis per floor. The same disease on two floors only with a clearly different angle.
- Patient names are unique across the whole game (cases, placeholder patients, attendings).
- Status: `planned` → `written` → `reviewed` (independent `case-reviewer` pass done and its fixes made).
  Case files keep `"status": "draft"` until the designer has spot-checked them.

Skin tones used: `#ffdbac` `#f1c27d` `#e0ac69` `#c68642` `#a8723f` `#8d5524` `#5c3a21`.
Hair styles: short, long, bun, buzz.

## Internal Medicine (im)

| id | topics (main first) | angle | patient | status |
|---|---|---|---|---|
| im-dka-01 | diabetic-ketoacidosis | Stopped insulin while sick | Ms. Dana Whitfield, 24 F | reviewed |
| im-pe-01 | pulmonary-embolism | | Mr. Tomas Reyes, 58 M | reviewed |
| im-pancreatitis-01 | acute-pancreatitis | Gallstone pancreatitis + cholangitis | Mrs. Ruth Calloway, 76 F | reviewed |
| im-chf-01 | congestive-heart-failure, heart-failure-preserved-ejection-fraction, cardiogenic-shock | Decompensated HFrEF after salt/med lapse; diuresis, then GDMT | Mr. Harold Jensen, 71 M, #ffdbac, short #9a9a9a | reviewed |
| im-acs-01 | acute-coronary-syndrome, stable-angina, drug-eluting-stents | Inferior STEMI with RV involvement; PCI; post-MI drugs | Mr. Rajesh Kapoor, 56 M, #a8723f, short #141414 | reviewed |
| im-copd-01 | copd, cor-pulmonale, alpha-1-antitrypsin-deficiency | COPD exacerbation with hypercapnia; BiPAP; oxygen targets | Mrs. Doris Kowalczyk, 68 F, #f1c27d, short #e8e8e8 | reviewed |
| im-asthma-01 | asthma, allergic-bronchopulmonary-aspergillosis | Severe adult asthma attack; tiring patient with a normal PCO2 | Ms. Keisha Thompson, 27 F, #5c3a21, bun #141414 | reviewed |
| im-hiv-01 | hiv-infection, pneumocystis-pneumonia, toxoplasmosis | New HIV presenting with PCP; steroids, ART timing, prophylaxis | Mr. Andre Moreau, 34 M, #8d5524, buzz #141414 | reviewed |
| im-siadh-01 | syndrome-of-inappropriate-adh, hyponatremia, lung-cancer | SIADH from small cell lung cancer; safe correction rate | Mr. Walter Brennan, 66 M, #f1c27d, short #9a9a9a | reviewed |
| im-afib-01 | atrial-fibrillation, antithrombotic-drugs | AF with rapid ventricular response; rate control; stroke risk and anticoagulation | Mrs. Evelyn Marsh, 74 F, #ffdbac, bun #e8e8e8 | reviewed |
| im-as-01 | aortic-stenosis, hypertrophic-cardiomyopathy, bicuspid-aortic-valve | Exertional syncope from severe AS; valve replacement | Mr. Frank Delgado, 82 M, #e0ac69, short #e8e8e8 | reviewed |
| im-varices-01 | esophageal-varices, cirrhosis, upper-gastrointestinal-bleeding, spontaneous-bacterial-peritonitis | Variceal bleed in alcohol cirrhosis; octreotide, antibiotics, banding | Mr. Dale Hutchins, 52 M, #f1c27d, short #6b4a2f | reviewed |
| im-pyelo-01 | pyelonephritis, septic-shock, nephrolithiasis | Obstructing infected stone: urosepsis needs drainage | Mrs. Lucia Ferreira, 61 F, #e0ac69, long #2b1a10 | reviewed |
| im-aki-01 | acute-tubular-necrosis, prerenal-acute-kidney-injury, contrast-induced-nephropathy, acute-interstitial-nephritis | Hospital AKI: prerenal vs ATN (FeNa, casts) | Mr. Hiroshi Tanaka, 69 M, #f1c27d, short #9a9a9a | reviewed |
| im-myeloma-01 | multiple-myeloma, hypercalcemia-of-malignancy, primary-hyperparathyroidism | Back pain, high calcium, kidney injury, anemia | Mr. Clarence Booker, 67 M, #5c3a21, buzz #9a9a9a | reviewed |
| im-endocarditis-01 | infective-endocarditis, rheumatic-heart-disease | Right-sided endocarditis in a person who injects drugs; septic emboli | Ms. Brianna Sutter, 29 F, #ffdbac, long #d8b45a | reviewed |
| im-cap-01 | community-acquired-pneumonia, empyema, aspiration-pneumonia | CAP whose effusion becomes an empyema; chest tube | Mr. Emmanuel Adeyemi, 63 M, #5c3a21, short #141414 | reviewed |
| im-ida-01 | iron-deficiency-anemia, thalassemia, anemia-of-chronic-disease | Symptomatic anemia that leads to an occult right colon cancer | Mrs. Gloria Mendez, 72 F, #c68642, short #9a9a9a | planned |
| im-sle-01 | systemic-lupus-erythematosus, nephrotic-syndrome, antiphospholipid-syndrome | SLE flare with lupus nephritis | Ms. Mei Chen, 31 F, #f1c27d, long #141414 | reviewed |
| im-thyroid-storm-01 | graves-disease, hyperthyroidism, thyroid-nodule | Thyroid storm in Graves disease | Ms. Fatima Haddad, 38 F, #c68642, long #141414 | reviewed |

## Surgery (surgery)

| id | topics (main first) | angle | patient | status |
|---|---|---|---|---|
| surg-appendicitis-01 | acute-appendicitis | Classic appendicitis in a young adult; CT; appendectomy | Mr. Diego Alvarez, 19 M, #c68642, short #141414 | reviewed |
| surg-sbo-01 | small-bowel-obstruction, inguinal-hernia | Adhesive SBO; decompression; signs of strangulation | Mrs. Patricia Dunn, 64 F, #ffdbac, short #7a3b22 | reviewed |
| surg-cholecystitis-01 | acute-cholecystitis, biliary-colic | Acute calculous cholecystitis; ultrasound/HIDA; early cholecystectomy | Mrs. Yolanda Price, 46 F, #8d5524, long #141414 | reviewed |
| surg-aaa-01 | abdominal-aortic-aneurysm, hemorrhagic-shock | Ruptured AAA; permissive hypotension; screening | Mr. Earl Simmons, 74 M, #ffdbac, buzz #e8e8e8 | reviewed |
| surg-perf-ulcer-01 | perforated-peptic-ulcer | NSAID ulcer perforation; free air; H. pylori | Mr. Nikolai Petrov, 58 M, #ffdbac, short #9a9a9a | reviewed |
| surg-tension-ptx-01 | tension-pneumothorax, hemothorax, rib-fracture | Car crash: primary survey, needle decompression, chest tube | Mr. Tyrone Jackson, 24 M, #5c3a21, buzz #141414 | reviewed |
| surg-tamponade-01 | cardiac-tamponade, blunt-cardiac-injury | Stab wound to the chest; Beck triad; FAST | Mr. Javier Montoya, 31 M, #c68642, short #141414 | reviewed |
| surg-splenic-injury-01 | blunt-splenic-injury, hypovolemic-shock, asplenia | Bike crash; FAST; splenectomy; post-splenectomy vaccines | Mr. Connor Walsh, 17 M, #ffdbac, short #a8461e | reviewed |
| surg-breast-cancer-01 | breast-cancer, intraductal-papilloma | Breast mass work-up: imaging, core biopsy, receptors | Mrs. Denise Carter, 52 F, #8d5524, short #141414 | reviewed |
| surg-crc-01 | colorectal-cancer | Obstructing left-sided colon cancer; CEA; screening | Mr. Arthur Kim, 66 M, #f1c27d, short #555555 | reviewed |
| surg-diverticulitis-01 | diverticular-disease | Diverticulitis with abscess; drainage; colonoscopy later | Mrs. Barbara Nowak, 69 F, #ffdbac, short #c9b28a | reviewed |
| surg-volvulus-01 | sigmoid-volvulus | Elderly nursing-home patient; endoscopic detorsion | Mr. Edwin Pryor, 83 M, #e0ac69, short #e8e8e8 | reviewed |
| surg-mesenteric-01 | acute-mesenteric-ischemia, atrial-fibrillation | Pain out of proportion in AF; lactate; CT angiography | Mrs. Irene Vasquez, 77 F, #e0ac69, bun #9a9a9a | reviewed |
| surg-limb-ischemia-01 | acute-limb-ischemia, compartment-syndrome, peripheral-artery-disease | Embolic limb ischemia; heparin; reperfusion compartment syndrome | Mr. Raymond Holt, 70 M, #f1c27d, short #9a9a9a | reviewed |
| surg-nec-fasc-01 | necrotizing-fasciitis, diabetic-foot-infection | Pain out of proportion; crepitus; urgent debridement | Mr. Curtis Bowman, 55 M, #8d5524, buzz #141414 | reviewed |
| surg-burns-01 | thermal-burns, carbon-monoxide-poisoning | House fire: airway, burn size, fluids, CO | Ms. Teresa Quintero, 42 F, #c68642, long #141414 | reviewed |
| surg-clabsi-01 | central-line-associated-bloodstream-infection | Post-op fever on day 5 with a central line; post-op fever by day | Mr. Gerald Fitzgerald, 62 M, #ffdbac, short #6b4a2f | reviewed |
| surg-septic-arthritis-01 | septic-arthritis, osteomyelitis | Hot swollen knee; arthrocentesis; washout | Mr. Omar Siddiqui, 45 M, #a8723f, short #141414 | reviewed |
| surg-bph-01 | benign-prostatic-hyperplasia, obstructive-uropathy, postoperative-urinary-retention | Acute urinary retention after a cold medicine; catheter; post-obstructive diuresis | Mr. Leonard Fisher, 76 M, #ffdbac, short #e8e8e8 | reviewed |
| surg-torsion-01 | testicular-torsion, testicular-germ-cell-tumor | Teen with sudden scrotal pain; straight to the OR | Jamal Wright, 15 M, #5c3a21, buzz #141414 | reviewed |

## OB/GYN (obgyn)

| id | topics (main first) | angle | patient | status |
|---|---|---|---|---|
| ob-ectopic-01 | ectopic-pregnancy, pregnancy-diagnosis | hCG + transvaginal ultrasound; methotrexate vs surgery | Ms. Ashley Brooks, 26 F, #ffdbac, long #6b4a2f | reviewed |
| ob-preeclampsia-01 | preeclampsia | Severe features at 34 weeks; magnesium; BP control; eclamptic seizure; delivery | Mrs. Nia Robinson, 33 F, #5c3a21, bun #141414 | reviewed |
| ob-pph-01 | postpartum-hemorrhage | Uterine atony after long labor; uterotonics and their contraindications | Mrs. Carmen Solis, 30 F, #c68642, long #141414 | reviewed |
| ob-abruption-01 | placental-abruption, placenta-previa | Painful third-trimester bleeding with cocaine use; DIC | Ms. Tanya Greene, 24 F, #8d5524, long #141414 | reviewed |
| ob-pid-01 | pelvic-inflammatory-disease, gonorrhea, chlamydia | PID with tubo-ovarian abscess; admission criteria | Ms. Jasmine Torres, 21 F, #c68642, long #2b1a10 | reviewed |
| ob-endometrial-01 | endometrial-cancer | Postmenopausal bleeding; stripe thickness; endometrial biopsy | Mrs. Linda Hargrove, 63 F, #ffdbac, short #d8b45a | reviewed |
| ob-torsion-01 | ovarian-torsion, mature-cystic-teratoma | Sudden one-sided pain; Doppler; laparoscopic detorsion | Ms. Sophie Laurent, 19 F, #ffdbac, long #d8b45a | reviewed |
| ob-pcos-01 | polycystic-ovary-syndrome, infertility | Irregular periods, hirsutism; metabolic screening; letrozole | Ms. Anjali Rao, 25 F, #a8723f, long #141414 | reviewed |
| ob-gdm-01 | gestational-diabetes-mellitus, neonatal-hypoglycemia | Screening, insulin, macrosomia, shoulder dystocia | Mrs. Maria Gutierrez, 35 F, #c68642, bun #141414 | reviewed |
| ob-rh-01 | rh-alloimmunization, prenatal-care | Rh-negative mother; anti-D timing; antibody screen; fetal anemia | Mrs. Ingrid Larsen, 29 F, #ffdbac, long #d8b45a | reviewed |
| ob-endometritis-01 | postpartum-endometritis, septic-pelvic-thrombophlebitis | Fever after cesarean; clindamycin + gentamicin | Mrs. Shanice Harper, 27 F, #5c3a21, short #141414 | reviewed |
| ob-preterm-labor-01 | preterm-labor, preterm-premature-rupture-of-membranes, group-b-streptococcus-in-pregnancy | 31 weeks: steroids, magnesium, tocolysis, GBS | Mrs. Lina Nguyen, 28 F, #f1c27d, long #141414 | reviewed |
| ob-labor-arrest-01 | labor-protraction-and-arrest, fetal-heart-rate-tracing, normal-labor | Active-phase arrest; decelerations; cesarean | Mrs. Rachel Goldberg, 34 F, #ffdbac, long #6b4a2f | reviewed |
| ob-molar-01 | hydatidiform-mole, gestational-trophoblastic-neoplasia, hyperemesis-gravidarum | Very high hCG; suction D&C; hCG follow-up | Ms. Abena Mensah, 22 F, #5c3a21, bun #141414 | reviewed |
| ob-sab-01 | spontaneous-abortion | First-trimester bleeding: types and management | Ms. Hana Kobayashi, 33 F, #f1c27d, long #141414 | reviewed |
| ob-ovarian-ca-01 | ovarian-cancer | Bloating, ascites, complex adnexal mass; BRCA | Mrs. Judith Abrams, 61 F, #f1c27d, short #9a9a9a | reviewed |
| ob-fibroids-01 | uterine-leiomyoma | Heavy periods, anemia, enlarged irregular uterus | Ms. Ebony Mitchell, 41 F, #5c3a21, long #141414 | reviewed |
| ob-cervical-ca-01 | cervical-cancer, cervical-cancer-screening | Postcoital bleeding; screening history; colposcopy | Ms. Valeria Castillo, 39 F, #c68642, long #2b1a10 | planned |
| ob-vaginitis-01 | bacterial-vaginosis, trichomoniasis, vulvovaginal-candidiasis | Vaginal discharge in pregnancy | Ms. Kayla Reed, 23 F, #e0ac69, long #6b4a2f | reviewed |
| ob-syphilis-01 | syphilis | Positive prenatal syphilis screen; penicillin allergy; congenital syphilis | Ms. Destiny Howard, 20 F, #8d5524, bun #141414 | reviewed |

## Psychiatry (psych)

| id | topics (main first) | angle | patient | status |
|---|---|---|---|---|
| psych-mdd-01 | major-depressive-disorder, suicide-risk-assessment | Severe depression with suicidal ideation after a job loss | Mr. Gregory Lawson, 48 M, #ffdbac, short #6b4a2f | reviewed |
| psych-schizophrenia-01 | schizophrenia, brief-psychotic-disorder, antipsychotics | First-episode psychosis; medical work-up; antipsychotic choice | Mr. Kwame Asante, 22 M, #5c3a21, buzz #141414 | reviewed |
| psych-mania-01 | bipolar-disorder | Acute mania; mood stabilizers | Ms. Chloe Bennett, 26 F, #ffdbac, long #a8461e | reviewed |
| psych-etoh-withdrawal-01 | alcohol-withdrawal, alcohol-use-disorder | Post-op day 2 tremor that turns into delirium tremens | Mr. Patrick Doyle, 54 M, #ffdbac, short #b5651d | reviewed |
| psych-nms-01 | neuroleptic-malignant-syndrome, serotonin-syndrome | Rigidity and fever after haloperidol | Mr. Darnell Hayes, 38 M, #8d5524, buzz #141414 | reviewed |
| psych-anorexia-01 | anorexia-nervosa, refeeding-syndrome | Teen with bradycardia; admission; refeeding | Emily Sato, 17 F, #f1c27d, long #141414 | reviewed |
| psych-delirium-01 | delirium | Older adult after surgery; fluctuating attention; causes | Mrs. Agnes Murphy, 84 F, #ffdbac, bun #e8e8e8 | reviewed |
| psych-lithium-01 | lithium-toxicity | Tremor and ataxia after a new thiazide and NSAID | Mrs. Sandra Okafor, 57 F, #5c3a21, short #141414 | reviewed |
| psych-panic-01 | panic-disorder | ED chest pain with normal work-up; SSRI + CBT | Ms. Laura Jimenez, 29 F, #c68642, long #2b1a10 | reviewed |
| psych-ocd-01 | obsessive-compulsive-disorder, obsessive-compulsive-personality-disorder | Contamination fears; cracked hands; ERP + SSRI | Mr. Benjamin Hartley, 24 M, #ffdbac, short #d8b45a | reviewed |
| psych-adhd-01 | attention-deficit-hyperactivity-disorder, oppositional-defiant-disorder | School-age child; two settings; stimulants | Noah Patel, 9 M, #a8723f, short #141414 | reviewed |
| psych-bulimia-01 | bulimia-nervosa | Purging with hypokalemia and alkalosis | Ms. Hannah Kessler, 20 F, #ffdbac, long #6b4a2f | reviewed |
| psych-conversion-01 | conversion-disorder, somatic-symptom-disorder, factitious-disorder | Sudden leg weakness with inconsistent exam | Ms. Yesenia Flores, 32 F, #c68642, long #141414 | reviewed |
| psych-oud-01 | opioid-use-disorder, opioid-withdrawal, opioid-overdose | Withdrawal on the ward; buprenorphine; naloxone | Mr. Kyle Brandt, 31 M, #ffdbac, buzz #6b4a2f | reviewed |
| psych-ptsd-01 | post-traumatic-stress-disorder, acute-stress-disorder | Symptoms months after an assault; trauma-focused therapy | Mr. Jerome Banks, 36 M, #8d5524, buzz #141414 | reviewed |
| psych-adjustment-01 | adjustment-disorder, normal-grief, persistent-depressive-disorder | Low mood after a divorce | Mrs. Ana Sousa, 45 F, #e0ac69, long #6b4a2f | reviewed |
| psych-bpd-01 | borderline-personality-disorder | Self-harm after a break-up; DBT | Ms. Madison Clarke, 23 F, #ffdbac, long #2b1a10 | reviewed |
| psych-gad-01 | generalized-anxiety-disorder, social-anxiety-disorder | Months of worry; SSRI/SNRI; buspirone | Mr. Wei Zhang, 41 M, #f1c27d, short #141414 | reviewed |
| psych-eps-01 | acute-dystonic-reaction, tardive-dyskinesia, antipsychotic-induced-parkinsonism | Dystonia after haloperidol; other movement side effects | Mr. Ricardo Santos, 27 M, #c68642, short #141414 | reviewed |
| psych-pcp-01 | phencyclidine-intoxication, methamphetamine-use-disorder | Agitation with vertical nystagmus | Mr. Travis Dalton, 25 M, #ffdbac, buzz #d8b45a | reviewed |

## Neurology (neuro)

| id | topics (main first) | angle | patient | status |
|---|---|---|---|---|
| neuro-stroke-01 | acute-ischemic-stroke | Left MCA stroke; thrombolysis window; thrombectomy | Mr. Vincent Russo, 68 M, #f1c27d, short #9a9a9a | reviewed |
| neuro-sah-01 | subarachnoid-hemorrhage | Thunderclap headache; CT then LP; nimodipine | Ms. Olivia Grant, 44 F, #ffdbac, long #6b4a2f | reviewed |
| neuro-wernicke-01 | wernicke-korsakoff-syndrome | Confusion, ataxia, eye findings; thiamine first | Mr. Stanley Mercer, 59 M, #ffdbac, short #9a9a9a | reviewed |
| neuro-ms-01 | multiple-sclerosis, optic-neuritis | Optic neuritis, later INO; MRI; steroids | Ms. Caitlin Moore, 28 F, #ffdbac, long #d8b45a | reviewed |
| neuro-mg-01 | myasthenia-gravis, lambert-eaton-myasthenic-syndrome | Ptosis and diplopia; myasthenic crisis; thymoma | Mrs. Adaeze Eze, 46 F, #5c3a21, bun #141414 | reviewed |
| neuro-gbs-01 | guillain-barre-syndrome | Ascending weakness after diarrhea; vital capacity; IVIG | Mr. Paulo Ribeiro, 35 M, #e0ac69, short #141414 | reviewed |
| neuro-status-01 | status-epilepticus, epilepsy | Seizure over 5 minutes: benzodiazepine, then second-line | Mr. Dmitri Volkov, 40 M, #ffdbac, buzz #6b4a2f | reviewed |
| neuro-sdh-01 | subdural-hematoma, epidural-hematoma | Older adult on warfarin after a fall; reversal | Mr. Albert Thornton, 82 M, #ffdbac, short #e8e8e8 | reviewed |
| neuro-meningitis-01 | bacterial-meningitis, viral-meningitis | Adult pneumococcal meningitis; antibiotics before imaging/LP | Ms. Danielle Foster, 19 F, #e0ac69, long #6b4a2f | blocked |
| neuro-parkinson-01 | parkinson-disease, lewy-body-dementia | Resting tremor; levodopa; drug-induced lookalike | Mr. Howard Klein, 70 M, #ffdbac, short #9a9a9a | reviewed |
| neuro-alzheimer-01 | alzheimer-disease, vascular-dementia | Memory loss; reversible causes; cholinesterase inhibitor | Mrs. Beatrice Holloway, 78 F, #ffdbac, bun #e8e8e8 | reviewed |
| neuro-nph-01 | normal-pressure-hydrocephalus | Gait, urine, memory; large-volume tap test | Mr. Ernesto Vega, 74 M, #e0ac69, short #e8e8e8 | reviewed |
| neuro-iih-01 | idiopathic-intracranial-hypertension, abducens-nerve-palsy | Headache, papilledema, CN VI palsy; acetazolamide | Ms. Tiffany Morgan, 27 F, #8d5524, long #141414 | reviewed |
| neuro-migraine-01 | migraine, cluster-headache | Migraine with aura; triptans; estrogen and aura | Ms. Leah Rosen, 30 F, #ffdbac, long #6b4a2f | reviewed |
| neuro-tia-01 | transient-ischemic-attack, amaurosis-fugax | Transient monocular loss + hand weakness; carotid work-up | Mr. Clifford Barnes, 72 M, #8d5524, short #9a9a9a | reviewed |
| neuro-bell-01 | bell-palsy | Whole-face weakness vs stroke; steroids; eye care | Mr. Takeshi Mori, 52 M, #f1c27d, short #141414 | reviewed |
| neuro-als-01 | amyotrophic-lateral-sclerosis, cervical-spondylotic-myelopathy | Upper + lower motor neuron signs; riluzole | Mr. Dennis Kowal, 61 M, #ffdbac, short #6b4a2f | reviewed |
| neuro-hse-01 | herpes-simplex-encephalitis | Fever, confusion, temporal lobe; acyclovir | Mrs. Folake Adebayo, 50 F, #5c3a21, bun #141414 | reviewed |
| neuro-ich-01 | intracerebral-hemorrhage, hypertensive-emergency | Hypertensive deep bleed; BP targets | Mr. Bao Tran, 63 M, #f1c27d, short #141414 | reviewed |
| neuro-huntington-01 | huntington-disease | Chorea and mood change; repeats, anticipation, testing | Mr. Simon Ashford, 42 M, #ffdbac, short #6b4a2f | reviewed |
| neuro-vertigo-01 | benign-paroxysmal-positional-vertigo, labyrinthitis, meniere-disease | Positional vertigo; Dix-Hallpike and Epley; HINTS for a stroke mimic (replaces blocked meningitis toward 20) | Mrs. Ingrid Lindqvist, 66 F, #ffdbac, bun #d9d9d9 | planned |

## Pediatrics (peds)

| id | topics (main first) | angle | patient | status |
|---|---|---|---|---|
| peds-dka-01 | diabetic-ketoacidosis, type-1-diabetes-mellitus | New-onset type 1 diabetes in DKA; cerebral edema | Mateo Silva, 10 M, #c68642, short #141414 | reviewed |
| peds-bronchiolitis-01 | bronchiolitis | RSV bronchiolitis; supportive care; prevention | Ava Morales, 4 months (age 0), F, #c68642, short #2b1a10 | reviewed |
| peds-kawasaki-01 | kawasaki-disease | Five days of fever; IVIG + aspirin; echo | Kenji Watanabe, 3 M, #f1c27d, short #141414 | reviewed |
| peds-pyloric-01 | pyloric-stenosis | Projectile vomiting; hypochloremic alkalosis; fix fluids first | Elijah Brown, 5 weeks (age 0), M, #8d5524, buzz #141414 | reviewed |
| peds-intussusception-01 | intussusception, meckel-diverticulum | Episodic crying, bloody stool; enema reduction | Lily Hamid, 9 months (age 0), F, #a8723f, short #141414 | reviewed |
| peds-sickle-01 | sickle-cell-disease, acute-chest-syndrome, asplenia | Fever and chest pain in a child with sickle cell | Malik Johnson, 7 M, #5c3a21, buzz #141414 | reviewed |
| peds-itp-01 | immune-thrombocytopenia, acute-lymphoblastic-leukemia | Petechiae after a virus; when to treat | Sofia Marino, 4 F, #f1c27d, long #6b4a2f | reviewed |
| peds-neonatal-fever-01 | neonatal-sepsis, bacterial-meningitis, group-b-streptococcus-in-pregnancy | Febrile 3-week-old: full work-up and empiric antibiotics | Isaac Levi, 3 weeks (age 0), M, #ffdbac, short #6b4a2f | reviewed |
| peds-hus-01 | hemolytic-uremic-syndrome, thrombotic-thrombocytopenic-purpura | Bloody diarrhea, then kidney injury; no antibiotics | Ella Schmidt, 3 F, #ffdbac, long #d8b45a | reviewed |
| peds-cf-01 | cystic-fibrosis | Recurrent chest infections and poor growth; sweat chloride | Liam O'Brien, 2 M, #ffdbac, short #a8461e | reviewed |
| peds-asthma-01 | asthma | School-age asthma attack; steroids; controller therapy | Zara Ahmed, 8 F, #a8723f, long #141414 | reviewed |
| peds-croup-01 | croup, epiglottitis | Barky cough and stridor; dexamethasone, nebulized epinephrine | Oliver Novak, 2 M, #ffdbac, short #d8b45a | reviewed |
| peds-volvulus-01 | malrotation-with-midgut-volvulus | Newborn with bilious vomiting; upper GI series; surgery | Amir Rahimi, 6 days (age 0), M, #e0ac69, short #141414 | reviewed |
| peds-scfe-01 | slipped-capital-femoral-epiphysis, transient-synovitis | Obese preteen with knee pain; no weight bearing; pinning | Dante Rivers, 12 M, #8d5524, buzz #141414 | reviewed |
| peds-all-01 | acute-lymphoblastic-leukemia, tumor-lysis-syndrome | Pallor, bruising, bone pain; blasts; tumor lysis | Maya Lindholm, 5 F, #ffdbac, long #a0522d | reviewed |
| peds-nephrotic-01 | nephrotic-syndrome, poststreptococcal-glomerulonephritis | Puffy eyes and edema; minimal change; steroids | Ethan Cruz, 4 M, #c68642, short #141414 | reviewed |
| peds-cah-01 | congenital-adrenal-hyperplasia | Salt-wasting crisis in a 2-week-old boy | Gabriel Esposito, 2 weeks (age 0), M, #f1c27d, short #6b4a2f | reviewed |
| peds-fb-aspiration-01 | foreign-body-aspiration | Toddler with sudden cough and one-sided wheeze; bronchoscopy | Henry Lam, 2 M, #f1c27d, short #141414 | reviewed |
| peds-nat-01 | child-physical-abuse, child-abuse-reporting | Infant fracture with a story that doesn't fit; skeletal survey; reporting | Jayden Miller, 7 months (age 0), M, #ffdbac, short #6b4a2f | reviewed |
| peds-biliary-atresia-01 | biliary-atresia, physiologic-neonatal-jaundice | Jaundice past 2 weeks with pale stools; direct bilirubin | Aaliyah Davis, 5 weeks (age 0), F, #5c3a21, short #141414 | reviewed |

## Family Medicine (fm)

| id | topics (main first) | angle | patient | status |
|---|---|---|---|---|
| fm-htn-01 | essential-hypertension | New hypertension: confirm, work-up, first drug | Mr. Derrick Lowe, 49 M, #5c3a21, buzz #141414 | reviewed |
| fm-hld-01 | hyperlipidemia | Risk estimate; statin choice and intensity; muscle symptoms | Mrs. Karen Lindsey, 58 F, #ffdbac, short #d8b45a | reviewed |
| fm-t2dm-01 | type-2-diabetes-mellitus, diabetic-nephropathy | New type 2 diabetes; first drugs; screening for complications | Mr. Arturo Ramirez, 54 M, #c68642, short #141414 | reviewed |
| fm-oa-01 | osteoarthritis, rheumatoid-arthritis | Knee osteoarthritis vs inflammatory arthritis; stepwise treatment | Mrs. Phyllis Graham, 67 F, #ffdbac, short #e8e8e8 | reviewed |
| fm-lbp-01 | lumbar-disc-herniation, acute-low-back-pain, cauda-equina-syndrome | Sciatica; red flags; when to image | Mr. Brandon Ellis, 38 M, #ffdbac, short #6b4a2f | reviewed |
| fm-urethritis-01 | chlamydia, gonorrhea | Urethritis in a young man; testing; partner treatment | Mr. Jordan Pierce, 22 M, #8d5524, buzz #141414 | reviewed |
| fm-tobacco-01 | tobacco-use-disorder, lung-cancer | Wants to quit; pharmacotherapy; lung cancer screening | Mrs. Debra Sullivan, 59 F, #ffdbac, short #6b4a2f | reviewed |
| fm-carpal-tunnel-01 | carpal-tunnel-syndrome, cubital-tunnel-syndrome | Night numbness; exam signs; splint; associated conditions | Ms. Rhonda Wallace, 47 F, #8d5524, long #141414 | reviewed |
| fm-osteoporosis-01 | osteoporosis | DEXA, fracture risk, bisphosphonates | Mrs. Haruko Ishida, 71 F, #f1c27d, bun #e8e8e8 | reviewed |
| fm-cystitis-01 | urinary-tract-infection | Uncomplicated cystitis; drug choice; when to culture | Ms. Natalie Duval, 31 F, #e0ac69, long #6b4a2f | reviewed |
| fm-sinusitis-01 | acute-bacterial-sinusitis, upper-respiratory-tract-infection, acute-bronchitis | When antibiotics help and when they don't | Mr. Craig Hansen, 44 M, #ffdbac, short #6b4a2f | reviewed |
| fm-ankle-01 | ankle-sprain, stress-fracture | Inversion injury; Ottawa rules | Ms. Tamika Freeman, 19 F, #5c3a21, bun #141414 | reviewed |
| fm-shoulder-01 | rotator-cuff-tear | Painful arc; strength testing; imaging | Mr. Gary Pruitt, 61 M, #ffdbac, short #9a9a9a | reviewed |
| fm-acne-01 | acne-vulgaris | Stepwise acne treatment; isotretinoin safety | Bianca Lopez, 16 F, #e0ac69, long #6b4a2f | reviewed |
| fm-skin-lesion-01 | melanoma, seborrheic-keratosis, basal-cell-carcinoma | Changing mole; ABCDE; excisional biopsy | Mr. Douglas Moreland, 65 M, #ffdbac, short #b5651d | reviewed |
| fm-obesity-01 | obesity, metabolic-syndrome, nonalcoholic-fatty-liver-disease | Weight-related risks; lifestyle, medication, surgery | Mrs. Latoya Edwards, 44 F, #8d5524, long #141414 | reviewed |
| fm-hypothyroid-01 | hashimoto-thyroiditis | Fatigue and weight gain; TSH; levothyroxine dosing | Mrs. Svetlana Ivanova, 52 F, #ffdbac, short #d8b45a | reviewed |
| fm-gout-01 | gout, calcium-pyrophosphate-deposition-disease | Acute podagra; joint fluid; flare treatment; urate lowering later | Mr. Sione Tuilagi, 48 M, #a8723f, short #141414 | reviewed |
| fm-wellvisit-01 | colorectal-cancer-screening, adult-immunizations | Health maintenance visit at 50; a positive stool test | Mr. Hector Navarro, 50 M, #c68642, short #9a9a9a | planned |
| fm-zoster-01 | postherpetic-neuralgia, varicella | Shingles rash; antivirals; vaccine; nerve pain after | Mrs. Dorothy Fields, 73 F, #ffdbac, short #e8e8e8 | reviewed |
