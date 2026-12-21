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
| im-ida-01 | iron-deficiency-anemia, thalassemia, anemia-of-chronic-disease | Symptomatic anemia that leads to an occult right colon cancer | Mrs. Gloria Mendez, 72 F, #c68642, short #9a9a9a | reviewed |
| im-sle-01 | systemic-lupus-erythematosus, nephrotic-syndrome, antiphospholipid-syndrome | SLE flare with lupus nephritis | Ms. Mei Chen, 31 F, #f1c27d, long #141414 | reviewed |
| im-thyroid-storm-01 | graves-disease, hyperthyroidism, thyroid-nodule | Thyroid storm in Graves disease | Ms. Fatima Haddad, 38 F, #c68642, long #141414 | reviewed |
| im-ras-01 | renal-artery-stenosis, fibromuscular-dysplasia, primary-hyperaldosteronism | Resistant hypertension; creatinine jumps after starting an ACE inhibitor; renal artery imaging | Mr. Leroy Pendleton, 67 M, #8d5524, short #9a9a9a | reviewed |
| im-dvt-01 | deep-vein-thrombosis, heparin-induced-thrombocytopenia | Swollen leg on the ward; compression ultrasound; platelets fall on heparin day 6 | Mrs. Joan Pettigrew, 70 F, #ffdbac, short #e8e8e8 | reviewed |
| im-pancreatic-ca-01 | pancreatic-cancer, cholangiocarcinoma | Painless jaundice, weight loss and new diabetes; CT; CA 19-9 | Mr. Ignacio Becerra, 71 M, #e0ac69, short #9a9a9a | reviewed |
| im-pericarditis-01 | acute-pericarditis, acute-myocarditis, pericardial-effusion | Pleuritic chest pain eased by leaning forward; ECG vs STEMI; NSAID + colchicine | Mr. Ravi Menon, 33 M, #a8723f, short #141414 | reviewed |
| im-ckd-01 | chronic-kidney-disease, renal-osteodystrophy, hyperkalemia | Advanced CKD: high potassium, anemia, bone disease; when to start dialysis | Mrs. Loretta Gaines, 64 F, #5c3a21, short #9a9a9a | reviewed |
| im-crohn-01 | crohn-disease, ulcerative-colitis | Diarrhea, weight loss and a perianal fistula; Crohn vs UC; biologic therapy | Mr. Aaron Feldman, 23 M, #ffdbac, short #6b4a2f | reviewed |
| im-tb-01 | pulmonary-tuberculosis, histoplasmosis | Cough, night sweats, apical cavity; airborne isolation; four-drug therapy | Mr. Arnel Bautista, 45 M, #c68642, short #141414 | reviewed |
| im-psvt-01 | paroxysmal-supraventricular-tachycardia, wolff-parkinson-white-syndrome | Sudden regular narrow-complex tachycardia; vagal maneuvers; adenosine | Ms. Jenna Albright, 34 F, #ffdbac, long #a8461e | reviewed |
| im-di-01 | central-diabetes-insipidus, nephrogenic-diabetes-insipidus, primary-polydipsia | New polyuria and thirst; water deprivation test; desmopressin response | Mr. Yusuf Demir, 39 M, #e0ac69, short #141414 | reviewed |
| im-b12-01 | vitamin-b12-deficiency, folate-deficiency | Macrocytic anemia with numb feet; pernicious anemia; B12 replacement | Mrs. Moira Gallagher, 62 F, #ffdbac, bun #c9b28a | reviewed |
| im-hodgkin-01 | hodgkin-lymphoma, follicular-lymphoma | Painless neck nodes, night sweats and itch after drinking; excisional biopsy; Reed-Sternberg cells; ABVD late effects | Mr. Erik Lindqvist, 26 M, #ffdbac, short #d8b45a | reviewed |
| im-cll-01 | chronic-lymphocytic-leukemia, chronic-myeloid-leukemia | Lymphocytosis on a routine count in an older adult; smudge cells; flow cytometry; watch and wait | Mr. Hiroshi Nakamura, 71 M, #f1c27d, short #9a9a9a | reviewed |
| im-hemochromatosis-01 | hereditary-hemochromatosis, wilson-disease | Fatigue, joint pain and high ferritin; transferrin saturation; HFE testing; phlebotomy | Mr. Declan Achterberg, 52 M, #ffdbac, short #6b4a2f | reviewed |
| im-adrenal-01 | adrenal-insufficiency, cushing-syndrome | Weight loss, salt craving and darker skin; low sodium, high potassium; cosyntropin test; adrenal crisis | Ms. Thandiwe Mbeki, 38 F, #5c3a21, long #141414 | reviewed |
| im-ra-01 | rheumatoid-arthritis, osteoarthritis | Morning stiffness in both hands; anti-CCP; methotrexate first; TB screening before biologics | Mrs. Lucia Castellano, 47 F, #e0ac69, long #2b1a10 | reviewed |
| im-sarcoid-01 | sarcoidosis, hypercalcemia-of-malignancy | Dry cough, bilateral hilar nodes and red shins; noncaseating granulomas; high calcium | Ms. Priya Iyer, 33 F, #c68642, long #141414 | reviewed |
| im-hepb-01 | hepatitis-b, hepatitis-c | New hepatitis B with a positive surface antigen; serology patterns; when to treat; vaccinate contacts | Mr. Nikos Petrakis, 41 M, #e0ac69, short #141414 | reviewed |
| im-cdiff-01 | clostridioides-difficile-infection, irritable-bowel-syndrome | Watery diarrhea after antibiotics in a hospitalized patient; toxin testing; oral vancomycin or fidaxomicin | Mrs. Gloria Saldana, 68 F, #c68642, bun #9a9a9a | reviewed |
| im-hyperpara-01 | primary-hyperparathyroidism, familial-hypocalciuric-hypercalcemia | High calcium on routine labs; PTH; kidney stones and bones; parathyroidectomy criteria | Mrs. Adaeze Oyelaran, 58 F, #8d5524, short #141414 | reviewed |
| im-ipf-01 | idiopathic-pulmonary-fibrosis, hypersensitivity-pneumonitis, asbestosis | Slow breathlessness and dry crackles in an older man; clubbing; HRCT usual interstitial pneumonia; antifibrotics | Mr. Walter Szymanski, 71 M, #ffdbac, short #9a9a9a | reviewed |
| im-ards-01 | acute-respiratory-distress-syndrome, post-extubation-respiratory-insufficiency | Sepsis that turns into worsening hypoxemia on the ventilator; Berlin criteria; low tidal volume and proning | Ms. Renata Quaresma, 46 F, #e0ac69, long #3b2a1a | reviewed |
| im-aml-01 | acute-myeloid-leukemia, tumor-lysis-syndrome | Fatigue, bruising and gum swelling; blasts with Auer rods; APL emergency and tumor lysis | Mr. Arjun Bhattacharya, 52 M, #c68642, short #141414 | reviewed |
| im-bronchiectasis-01 | bronchiectasis, common-variable-immunodeficiency, aspergilloma | Years of daily sputum and repeated pneumonias; CT signet rings; airway clearance; check immunoglobulins | Mrs. Ingrid Haugland, 59 F, #ffdbac, bun #d8b45a | reviewed |
| im-amebic-01 | amebic-liver-abscess, malaria | Fever and right upper quadrant pain months after travel; liver abscess; serology and metronidazole | Mr. Tomas Petrosyan, 38 M, #f1c27d, short #3b2a1a | reviewed |
| im-scleroderma-01 | systemic-sclerosis, raynaud-phenomenon, sjogren-syndrome | Color changes in the fingers, tight skin and heartburn; antibodies; scleroderma renal crisis | Ms. Funmilayo Oduya, 44 F, #8d5524, bun #141414 | reviewed |
| im-gpa-01 | granulomatosis-with-polyangiitis, cryoglobulinemia | Bloody nasal crusts, cough and blood in the urine; c-ANCA; rapidly progressive glomerulonephritis | Mr. Henrik Eskildsen, 55 M, #ffdbac, short #b5651d | reviewed |
| im-pv-01 | polycythemia-vera, renal-cell-carcinoma | Itching after hot showers, headaches and a high hematocrit; JAK2; phlebotomy and aspirin; secondary causes | Mr. Kenji Nakamura-Reyes, 63 M, #f1c27d, short #555555 | reviewed |
| im-hae-01 | hereditary-angioedema, ace-inhibitor-cough, acute-urticaria | Repeated swelling of the face and belly without hives; low C4; C1 inhibitor; avoid ACE inhibitors | Ms. Leticia Castellanos, 29 F, #e0ac69, long #3b2a1a | reviewed |
| im-psoriasis-01 | psoriasis | Thick silvery plaques on elbows and scalp with pitted nails; severity and joint screening; topical to biologic steps | Mr. Gareth Whitcombe, 47 M, #ffdbac, short #6b4a2f | reviewed |
| im-paget-01 | paget-disease-of-bone | Isolated high alkaline phosphatase, a bowed shin and growing hat size; bisphosphonate | Mr. Desmond Fairweather, 74 M, #ffdbac, short #e8e8e8 | reviewed |
| im-influenza-01 | influenza | Sudden fever and aches in flu season in a high-risk adult; test, oseltamivir timing, secondary bacterial pneumonia | Mrs. Hana Iwasaki, 68 F, #f1c27d, bun #9a9a9a | reviewed |
| im-cocci-01 | coccidioidomycosis, blastomycosis | Cough, fever and tender red shin nodules after a desert trip; serology; when to treat with fluconazole | Mr. Pavel Zelenko, 41 M, #ffdbac, short #3b2a1a | reviewed |
| im-alcohol-liver-01 | alcohol-related-liver-disease, scurvy | Jaundice and fever after heavy drinking; Maddrey score; steroids; poor diet with gum bleeding and corkscrew hairs | Mr. Liam Halloran, 49 M, #ffdbac, short #b5651d | reviewed |
| im-subclavian-01 | subclavian-artery-stenosis, vasospastic-angina | Arm pain and dizziness when using the left arm; unequal arm pressures; subclavian steal | Mrs. Dorothy Brightwater, 66 F, #ffdbac, bun #e8e8e8 | reviewed |
| im-salmonella-01 | nontyphoidal-salmonella-enteritis, cryptosporidiosis | Fever and bloody diarrhea after a backyard poultry visit; who needs antibiotics; bacteremia risk | Mr. Obinna Achebe, 35 M, #5c3a21, short #141414 | reviewed |
| im-toxic-adenoma-01 | toxic-adenoma, amiodarone-induced-thyrotoxicosis | Weight loss and palpitations with a single hot nodule; uptake scan; radioiodine or surgery | Mrs. Rosa Rinaldi, 61 F, #f1c27d, bun #6b4a2f | reviewed |
| im-incidentaloma-01 | adrenal-adenoma, apparent-mineralocorticoid-excess | Adrenal mass found on CT for kidney stones; workup for hormone excess and cancer features | Mr. Stefan Ostrowski, 57 M, #ffdbac, short #9a9a9a | reviewed |
| im-pemphigoid-01 | bullous-pemphigoid | Itchy tense blisters on the thighs of an older adult; biopsy with immunofluorescence; topical steroids | Mr. Albert Tremblay, 82 M, #ffdbac, short #e8e8e8 | reviewed |
| im-glaucoma-01 | acute-angle-closure-glaucoma, age-related-macular-degeneration | Sudden painful red eye with halos and vomiting; mid-dilated pupil; lower pressure and laser iridotomy | Mrs. Yetunde Adeyemi-Clarke, 63 F, #8d5524, bun #555555 | reviewed |
| im-vipoma-01 | vipoma | Weeks of large-volume watery diarrhea, low potassium and no stomach acid; VIP level; octreotide | Mr. Marko Vukovic, 52 M, #ffdbac, short #3b2a1a | reviewed |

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
| surg-bladder-ca-01 | bladder-cancer, renal-cell-carcinoma | Painless gross hematuria in a smoker; CT urogram; cystoscopy | Mr. Vernon Tate, 69 M, #ffdbac, short #9a9a9a | blocked |
| surg-anal-fissure-01 | anal-fissure, hemorrhoids | Tearing pain with bright red blood; posterior midline fissure; conservative care first | Ms. Renata Oliveira, 28 F, #e0ac69, long #2b1a10 | reviewed |
| surg-transplant-01 | kidney-transplant-rejection, calcineurin-inhibitors | Rising creatinine months after a kidney transplant; rejection vs drug toxicity; biopsy | Mr. Lamar Coleman, 47 M, #5c3a21, buzz #141414 | reviewed |
| surg-spinal-stenosis-01 | lumbar-spinal-stenosis, aortoiliac-occlusive-disease | Leg pain on walking that eases on bending forward; neurogenic vs vascular claudication | Mr. Roland Becker, 73 M, #ffdbac, short #e8e8e8 | reviewed |
| surg-urethral-injury-01 | urethral-injury, bladder-rupture | Pelvic fracture with blood at the meatus; no catheter before a retrograde urethrogram | Mr. Austin Mercado, 27 M, #c68642, buzz #141414 | reviewed |
| surg-zenker-01 | zenker-diverticulum, achalasia | Dysphagia, regurgitating old food, bad breath; barium swallow before endoscopy | Mr. Bernard Lacroix, 78 M, #ffdbac, short #e8e8e8 | reviewed |
| surg-pituitary-01 | pituitary-adenoma, craniopharyngioma, hypopituitarism | Headaches and bitemporal field loss; hormone screen; transsphenoidal surgery | Ms. Ayesha Qureshi, 44 F, #a8723f, long #141414 | reviewed |
| surg-gsw-abdomen-01 | penetrating-abdominal-trauma, traumatic-diaphragmatic-rupture | Gunshot wound to the abdomen; unstable means laparotomy; diaphragm injury | Mr. Marquis Bellamy, 22 M, #8d5524, buzz #141414 | reviewed |
| surg-scaphoid-01 | scaphoid-fracture, distal-radius-fracture | Fall on an outstretched hand; snuffbox tenderness with a normal X-ray; thumb spica | Ms. Chiara Bellini, 20 F, #ffdbac, long #6b4a2f | reviewed |
| surg-rhabdo-01 | rhabdomyolysis, hip-fracture | Found on the floor the morning after a fall; hip fracture, high CK, kidney protection | Mrs. Pearl Jefferson, 81 F, #8d5524, bun #e8e8e8 | reviewed |
| surg-larynx-01 | laryngeal-cancer, head-and-neck-squamous-cell-carcinoma, tobacco-use-disorder, suppurative-parotitis, branchial-cleft-cyst, nasopharyngeal-carcinoma | Months of hoarseness and a firm neck node in a smoker; laryngoscopy and biopsy; HPV vs tobacco head and neck cancer | Mr. Desmond Brannigan, 64 M, #e0ac69, short #9a9a9a | reviewed |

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
| ob-cervical-ca-01 | cervical-cancer, cervical-cancer-screening | Postcoital bleeding; screening history; colposcopy | Ms. Valeria Castillo, 39 F, #c68642, long #2b1a10 | reviewed |
| ob-vaginitis-01 | bacterial-vaginosis, trichomoniasis, vulvovaginal-candidiasis | Vaginal discharge in pregnancy | Ms. Kayla Reed, 23 F, #e0ac69, long #6b4a2f | reviewed |
| ob-syphilis-01 | syphilis | Positive prenatal syphilis screen; penicillin allergy; congenital syphilis | Ms. Destiny Howard, 20 F, #8d5524, bun #141414 | reviewed |
| ob-herpes-01 | genital-herpes, chancroid, neonatal-herpes-simplex | Painful vulvar ulcers at 30 weeks; PCR; suppression from 36 weeks; cesarean if lesions in labor | Ms. Alexis Serrano, 24 F, #c68642, long #2b1a10 | reviewed |
| ob-breast-cyst-01 | breast-cyst, breast-mass-evaluation | Tender lump that changes with the cycle; ultrasound; aspiration and when to biopsy | Ms. Mariam Tadesse, 42 F, #8d5524, long #141414 | reviewed |
| ob-prolapse-01 | pelvic-organ-prolapse, stress-urinary-incontinence | Vaginal bulge and leaking with coughing; pelvic floor exercises, pessary or surgery | Mrs. Guadalupe Ortega, 68 F, #c68642, short #9a9a9a | reviewed |
| ob-perimenopause-01 | perimenopause, genitourinary-syndrome-of-menopause, primary-ovarian-insufficiency | Hot flashes and irregular periods at 49; hormone therapy benefits and risks | Mrs. Colleen Shaw, 49 F, #ffdbac, short #b5651d | reviewed |
| ob-endometriosis-01 | endometriosis, primary-dysmenorrhea, adenomyosis | Cyclic pelvic pain and painful sex despite NSAIDs; hormonal therapy; laparoscopy | Ms. Priya Venkatesan, 29 F, #a8723f, long #141414 | reviewed |
| ob-ais-01 | androgen-insensitivity-syndrome, primary-amenorrhea | No periods at 17 with normal breasts and no uterus; karyotype; gonadectomy timing | Naomi Fairbanks, 17 F, #e0ac69, long #6b4a2f | reviewed |
| ob-prolactin-01 | hyperprolactinemia, functional-hypothalamic-amenorrhea, secondary-amenorrhea | Missed periods and milky nipple discharge; pregnancy test, TSH, prolactin; cabergoline | Ms. Elena Popescu, 31 F, #ffdbac, long #2b1a10 | reviewed |
| ob-twins-01 | twin-gestation, twin-twin-transfusion-syndrome, polyhydramnios | Monochorionic twins at 20 weeks; fluid and growth mismatch; laser referral | Mrs. Halima Abdi, 30 F, #5c3a21, bun #141414 | reviewed |
| ob-thyroid-preg-01 | hyperthyroidism-in-pregnancy, fetal-goiter | Graves disease in early pregnancy; PTU then methimazole; fetal monitoring | Mrs. Soo-jin Yoon, 32 F, #f1c27d, long #141414 | reviewed |
| ob-uterine-rupture-01 | uterine-rupture, amniotic-fluid-embolism | Labor after a prior cesarean; sudden fetal bradycardia and loss of station; emergency laparotomy | Mrs. Kimberly Vaughn, 36 F, #a8723f, long #2b1a10 | reviewed |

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
| psych-cocaine-01 | cocaine-intoxication, beta-blockers | Agitated, hot and tachycardic after cocaine; benzodiazepines first; chest pain care | Mr. Dominic Ferraro, 33 M, #f1c27d, short #141414 | reviewed |
| psych-tca-01 | tricyclic-antidepressant-toxicity, anticholinergic-toxicity | Overdose of an older antidepressant; wide QRS; sodium bicarbonate; safety plan | Mrs. Renee Dubois, 52 F, #ffdbac, short #6b4a2f | reviewed |
| psych-phobia-01 | specific-phobia, vasovagal-syncope | Fainting at the sight of needles delays his care; exposure therapy | Mr. Kenneth Ofori, 35 M, #5c3a21, short #141414 | reviewed |
| psych-delusional-01 | delusional-disorder, paranoid-personality-disorder, schizotypal-personality-disorder | Fixed belief that a neighbor tampers with her water; otherwise functioning well | Mrs. Esther Blum, 63 F, #ffdbac, short #9a9a9a | reviewed |
| psych-rbd-01 | rem-sleep-behavior-disorder, sleepwalking, nightmare-disorder | Acting out dreams and hitting his wife in sleep; sleep study; link to Parkinson disease | Mr. Ramon Esquivel, 66 M, #e0ac69, short #9a9a9a | reviewed |
| psych-inhalant-01 | inhalant-intoxication, cannabis-intoxication | Teen with a rash around the mouth, slurred speech and paint on his hands | Cody Harrington, 15 M, #ffdbac, short #b5651d | reviewed |
| psych-aspd-01 | antisocial-personality-disorder, conduct-disorder, malingering | Court-ordered evaluation; childhood conduct problems; lying without remorse | Mr. Shane Corbett, 29 M, #ffdbac, buzz #6b4a2f | reviewed |
| psych-valproate-01 | valproate-adverse-effects, carbamazepine-toxicity | Bipolar disorder on valproate: confusion with high ammonia; liver tests; pregnancy planning | Ms. Daniela Acosta, 28 F, #c68642, long #141414 | reviewed |
| psych-autism-01 | autism-spectrum-disorder, fragile-x-syndrome | Toddler with no words and repetitive play; parent worried; screening and genetic testing | Lucas Mwangi, 2 M, #5c3a21, short #141414 | reviewed |
| psych-postpartum-01 | postpartum-depression, postpartum-blues | Low mood six weeks after delivery; blues vs depression; screening; SSRI while breastfeeding | Mrs. Jia Lim, 30 F, #f1c27d, long #141414 | reviewed |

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
| neuro-vertigo-01 | benign-paroxysmal-positional-vertigo, labyrinthitis, meniere-disease | Positional vertigo; Dix-Hallpike and Epley; HINTS for a stroke mimic (replaces blocked meningitis toward 20) | Mrs. Ingrid Sundberg, 66 F, #ffdbac, bun #d9d9d9 | reviewed |
| neuro-narcolepsy-01 | narcolepsy, sleep-paralysis | Falling asleep in class; knees buckle when laughing; sleep study; modafinil | Mr. Julian Moss, 20 M, #8d5524, short #141414 | reviewed |
| neuro-meningioma-01 | meningioma, brain-metastases, glioblastoma | Months of headache and a first seizure; dural-based mass; surgery vs watching | Mrs. Nadia Karimi, 58 F, #e0ac69, bun #2b1a10 | reviewed |
| neuro-focal-seizure-01 | focal-seizure, neurocysticercosis | New focal seizure in a recent immigrant; cystic brain lesions; albendazole and an antiseizure drug | Mr. Efrain Quispe, 26 M, #a8723f, short #141414 | reviewed |
| neuro-et-01 | essential-tremor, wilson-disease | Shaky hands when writing, better with alcohol; family history; propranolol; Wilson in the young | Mr. Neil Corrigan, 46 M, #ffdbac, short #6b4a2f | reviewed |
| neuro-myotonic-01 | myotonic-dystrophy, duchenne-muscular-dystrophy | Grip that won't let go, cataracts, early balding; repeat expansion; heart conduction | Mr. Colin Vance, 38 M, #ffdbac, short #d8b45a | reviewed |
| neuro-peroneal-01 | peroneal-mononeuropathy, sciatic-nerve-injury | Foot drop after rapid weight loss and leg crossing; peroneal nerve vs L5 root | Ms. Leilani Kahale, 34 F, #a8723f, long #141414 | reviewed |
| neuro-syrinx-01 | syringomyelia, spinal-cord-lesion-localization | Cape-like loss of pain and temperature; painless burns on the hands; MRI | Mr. Andres Lucero, 31 M, #c68642, short #2b1a10 | reviewed |
| neuro-acoustic-01 | vestibular-schwannoma, neurofibromatosis-type-2 | One-sided hearing loss and tinnitus; MRI; tumors on both sides mean NF2 | Mrs. Gwen Talbot, 55 F, #ffdbac, short #c9b28a | reviewed |
| neuro-dpn-01 | diabetic-neuropathy, charcot-marie-tooth-disease | Burning feet in long-standing diabetes; foot exam; nerve pain drugs; autonomic signs | Mr. Mohan Raghavan, 64 M, #8d5524, short #9a9a9a | reviewed |
| neuro-cord-01 | malignant-spinal-cord-compression, spinal-epidural-abscess | Back pain and new leg weakness in prostate cancer; dexamethasone and urgent MRI | Mr. Lionel Fontaine, 71 M, #5c3a21, short #9a9a9a | reviewed |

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
| peds-lyme-01 | lyme-disease, rickettsial-infection | Expanding rash after a summer camping trip; treat without testing; later stages | Owen Whitlock, 9 M, #ffdbac, short #a8461e | reviewed |
| peds-cgd-01 | chronic-granulomatous-disease, leukocyte-adhesion-deficiency | Repeated staph abscesses and a fungal pneumonia; neutrophil oxidative burst test | Yosef Mizrahi, 4 M, #e0ac69, short #2b1a10 | reviewed |
| peds-vsd-01 | ventricular-septal-defect, atrial-septal-defect, patent-ductus-arteriosus | Loud murmur, fast breathing and poor feeding; heart failure care; closure | Amara Diallo, 2 months (age 0), F, #5c3a21, short #141414 | reviewed |
| peds-spherocytosis-01 | hereditary-spherocytosis, g6pd-deficiency, parvovirus-b19-infection | Jaundice and a big spleen with a family history; aplastic crisis after a virus | Arjun Mehta, 6 M, #a8723f, short #141414 | reviewed |
| peds-turner-01 | turner-syndrome, coarctation-of-the-aorta, constitutional-growth-delay | Short stature at 12 with no signs of puberty; karyotype; heart and kidney checks | Clara Engel, 12 F, #ffdbac, long #6b4a2f | reviewed |
| peds-vwd-01 | von-willebrand-disease, hemophilia, heavy-menstrual-bleeding | Heavy first periods and long nosebleeds; vWF studies; desmopressin | Ruby Kaplan, 14 F, #ffdbac, long #d8b45a | reviewed |
| peds-osteosarcoma-01 | osteosarcoma, ewing-sarcoma, osteochondroma | Night knee pain and swelling in a teen; sunburst X-ray; biopsy at a cancer center | Xavier Thibodeaux, 15 M, #8d5524, short #141414 | reviewed |
| peds-pertussis-01 | pertussis, vaccination-in-pregnancy | Coughing fits and apnea in a young infant; azithromycin; treating contacts; maternal Tdap | Rosa Villanueva, 6 weeks (age 0), F, #c68642, short #141414 | reviewed |
| peds-cmv-01 | congenital-cytomegalovirus, rubella, hearing-loss-in-children | Small head and a failed newborn hearing screen; brain calcifications; valganciclovir | Kaito Fujimoto, 5 days (age 0), M, #f1c27d, short #141414 | reviewed |
| peds-aom-01 | acute-otitis-media, otitis-externa | Fever and ear tugging in a toddler; bulging drum; amoxicillin or watchful waiting | Nora Begay, 1 F, #c68642, short #141414 | reviewed |
| peds-wilms-01 | wilms-tumor, neuroblastoma | Toddler with a smooth flank mass found at bath time; does not cross the midline; hematuria and hypertension; staging and nephrectomy | Amara Okonkwo, 3 F, #5c3a21, puffs #141414 | reviewed |
| peds-febrile-seizure-01 | febrile-seizure, roseola-infantum | First generalized seizure during a fever in a well-appearing toddler; simple vs complex; no routine EEG or imaging; recurrence counseling | Mateo Valdivia, 18 mo M, #c68642, short #2b1a10 | reviewed |
| peds-hirschsprung-01 | hirschsprung-disease, cystic-fibrosis | Newborn with no meconium by 48 hours and a distended belly; squirt sign; rectal suction biopsy; enterocolitis | Baby Lindgren, 3 d M, #f1c27d, short #e8c07a | reviewed |
| peds-dmd-01 | duchenne-muscular-dystrophy | Boy who climbs up his legs to stand and has big calves; CK; dystrophin genetic testing; steroids and cardiac follow-up | Ethan Abernathy, 5 M, #f1c27d, short #8b5a2b | reviewed |
| peds-tof-01 | tetralogy-of-fallot, transposition-of-great-arteries | Infant with cyanotic spells during crying, relieved by knee-chest position; boot-shaped heart; surgical repair | Noah Delacroix, 4 mo M, #a8723f, short #141414 | reviewed |
| peds-hsp-01 | iga-vasculitis, intussusception | Palpable purpura on the legs and buttocks with joint and belly pain after a cold; kidney follow-up | Lerato Mbatha, 6 F, #5c3a21, braids #141414 | reviewed |
| peds-lead-01 | lead-poisoning, iron-deficiency-anemia | Toddler in an old rented house with pica; screening level; microcytic anemia with basophilic stippling; chelation thresholds | Jayden Yazzie, 2 M, #a8723f, short #141414 | reviewed |
| peds-jaundice-01 | physiologic-neonatal-jaundice | Day-3 jaundice in a breastfed newborn; bilirubin nomogram; phototherapy thresholds; when it is not physiologic | Baby girl Kaur, 3 d F, #c68642, short #141414 | reviewed |
| peds-measles-01 | measles, vitamin-a-deficiency | Unvaccinated child with cough, coryza, conjunctivitis and a spreading rash; Koplik spots; isolation, vitamin A and public health | Ivan Szabo, 4 M, #f1c27d, short #c8a165 | reviewed |
| peds-jia-01 | juvenile-idiopathic-arthritis, septic-arthritis | Morning-stiff swollen knee for 2 months in a young girl; ANA and uveitis screening; NSAIDs and joint injection | Hana Ishikawa, 4 F, #f1c27d, bob #141414 | reviewed |
| peds-pku-01 | phenylketonuria | Positive newborn screen; diet for life; maternal PKU in pregnancy | Baby boy Bergstrom, 7 d M, #f1c27d, short #e8c07a | planned |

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
| fm-wellvisit-01 | colorectal-cancer-screening, adult-immunizations | Health maintenance visit at 50; a positive stool test | Mr. Hector Navarro, 50 M, #c68642, short #9a9a9a | reviewed |
| fm-zoster-01 | postherpetic-neuralgia, varicella | Shingles rash; antivirals; vaccine; nerve pain after | Mrs. Dorothy Fields, 73 F, #ffdbac, short #e8e8e8 | reviewed |
| fm-osa-01 | obstructive-sleep-apnea, obesity-hypoventilation-syndrome | Loud snoring, daytime sleepiness, resistant blood pressure; sleep study; CPAP | Mr. Roberto Salazar, 52 M, #c68642, short #555555 | reviewed |
| fm-latent-tb-01 | latent-tuberculosis, isoniazid-toxicity | Positive TB test at a work screening; exclude active disease; treatment choice | Ms. Lan Pham, 37 F, #f1c27d, bun #141414 | reviewed |
| fm-ibs-01 | irritable-bowel-syndrome, celiac-disease | Cramping eased by a bowel movement, changing stool habits; red flags; celiac serology | Ms. Megan Caldwell, 26 F, #ffdbac, long #b5651d | reviewed |
| fm-pmr-01 | polymyalgia-rheumatica, giant-cell-arteritis | Morning shoulder and hip stiffness; ESR; low-dose prednisone; warning signs of GCA | Mrs. Constance Beaumont, 74 F, #ffdbac, bun #e8e8e8 | reviewed |
| fm-contact-derm-01 | allergic-contact-dermatitis, atopic-dermatitis | Itchy streaks of blisters after yard work; nickel rash; patch testing | Mr. Wade Buchanan, 40 M, #ffdbac, short #a8461e | reviewed |
| fm-hep-a-01 | hepatitis-a, hepatitis-b | Jaundice after travel; reading hepatitis serologies; vaccinating close contacts | Mr. Farid Nasser, 30 M, #c68642, short #141414 | reviewed |
| fm-tinea-versicolor-01 | tinea-versicolor, pityriasis-rosea, tinea-corporis | Light patches after a humid summer; KOH prep; topical antifungal; rash lookalikes | Mr. Malcolm Toure, 24 M, #8d5524, buzz #141414 | reviewed |
| fm-plantar-01 | plantar-fasciitis, achilles-tendinopathy | Heel pain worst on the first steps of the morning; stretching; when to image | Ms. Gina Marchetti, 45 F, #f1c27d, long #2b1a10 | reviewed |
| fm-hpylori-01 | helicobacter-pylori-infection, functional-dyspepsia, gastroesophageal-reflux-disease | Upper abdominal burning; alarm features; test-and-treat; confirming cure | Mr. Bilal Chaudhry, 36 M, #a8723f, short #141414 | reviewed |
| fm-mono-01 | infectious-mononucleosis, peritonsillar-abscess | Sore throat and fatigue in a college student; heterophile test; rash after amoxicillin; no contact sports | Mr. Caleb Sorensen, 19 M, #ffdbac, short #d8b45a | reviewed |

## Emergency Department (em)

| id | topics (main first) | angle | patient | status |
|---|---|---|---|---|
| em-opioid-od-01 | opioid-overdose | Found unresponsive with slow breathing; naloxone dosing; re-sedation; harm reduction at discharge | Mr. Kevin Straub, 31 M, #ffdbac, short #6b4a2f | reviewed |
| em-dissection-01 | aortic-dissection, hypertensive-emergency | Tearing chest pain, unequal arm pressures; imaging; beta blocker first; type A vs B | Mr. Otis Granger, 62 M, #8d5524, short #9a9a9a | reviewed |
| em-organophosphate-01 | organophosphate-poisoning, autonomic-drugs | Farm worker with wheeze, sweating and small pupils; decontaminate, atropine, pralidoxime | Mr. Ramon Ibarra, 44 M, #c68642, short #141414 | reviewed |
| em-apap-01 | acetaminophen-toxicity, suicide-risk-assessment | Overdose with few symptoms; timed level; N-acetylcysteine; safety evaluation | Ms. Chloe Winslow, 19 F, #f1c27d, long #a8461e | reviewed |
| em-co-01 | carbon-monoxide-poisoning | Whole household with headaches in winter; normal pulse oximetry; co-oximetry; oxygen, hyperbaric indications | Mrs. Helga Strand, 48 F, #ffdbac, bob #d8b45a | reviewed |
| em-salicylate-01 | salicylate-toxicity, acid-base-disorders | Tinnitus and fast breathing; mixed acid-base picture; alkalinization; dialysis; danger of intubation | Mr. Curtis Yancey, 67 M, #5c3a21, bald #9a9a9a | reviewed |
| em-drowning-01 | drowning, frostbite | Child pulled from a cold lake; oxygenation first; rewarming; who can go home | Theo Lockhart, 6 M, #ffdbac, short #c9a24a | reviewed |
| em-knee-dislocation-01 | knee-dislocation, posterior-hip-dislocation | Football tackle, knee that "popped back"; vascular exam and ankle-brachial index; popliteal artery injury | Mr. Isaiah Monroe, 22 M, #5c3a21, locs #141414 | reviewed |
| em-toxic-alcohol-01 | ethylene-glycol-toxicity, methanol-toxicity, acute-alcohol-intoxication | Looks drunk, but the anion and osmolal gaps are high; fomepizole; dialysis | Mr. Dwayne Pickett, 53 M, #f1c27d, short #6b4a2f | reviewed |
| em-fight-bite-01 | human-bite-wound, animal-bite-wound | Cut over a knuckle after a punch; joint involvement; leave open, washout, antibiotics; bite prophylaxis | Mr. Luca Ferrante, 27 M, #e0ac69, curly #2b1a10 | reviewed |

## Random encounters (events)

Cases met outside the wards (`content/events/` says where and how each one starts). They are not in any floor's pool.
Five questions each, so an encounter stays short.

| id | topics (main first) | angle | patient | status |
|---|---|---|---|---|
| ev-car-crash-01 | pulmonary-contusion, rib-fracture, blunt-cardiac-injury | Street: driver hit the steering wheel; primary survey, flail chest, then the ED | Mr. Victor Halvorsen, 47 M, #f1c27d, short #6b4a2f, shirt #4a6fa5, pants #3b4455 | reviewed |
| ev-cyclist-01 | traumatic-spinal-cord-injury, neurogenic-shock | Street: cyclist hit by a car door; spinal motion restriction; low pressure with a slow pulse and warm skin | Ms. Naomi Keller, 29 F, #8d5524, braids #141414, shirt #e9c46a, pants #2a313d | reviewed |
| ev-heat-stroke-01 | heat-stroke, heat-exhaustion | Campus: a student collapses on a hot run; cool first, transport second | Maya Sandoval, 24 F, #c68642, bun #2b1b10, shirt #e85d5d, pants #2a313d | reviewed |
| ev-anaphylaxis-01 | anaphylaxis | Lobby café: a student reacts to a pastry; IM epinephrine; repeat dose; biphasic reaction | Jordan Avery, 25 M, #e0ac69, short #4a2f1d, shirt #4a9a8c, pants #4a9a8c, coat short | reviewed |
| ev-ruptured-ectopic-01 | ectopic-pregnancy, hypovolemic-shock | Lobby gift shop: a visitor faints; hidden bleeding; FAST; surgery | Ms. Paige Donnelly, 28 F, #f1c27d, long #c9a24a, shirt #62b06f, pants #4a7fb0 | reviewed |
| ev-consult-transfusion-01 | transfusion-reactions | Curbside from the Surgery student: fever and dark urine during a transfusion | Mrs. Bernice Tolliver, 66 F, #8d5524, short #9a9a9a | reviewed |
| ev-consult-refusal-01 | patient-autonomy, advance-directives | Curbside from the OB/GYN student: a pregnant patient with capacity refuses blood | Mrs. Ruthanne Colby, 34 F, #ffdbac, bun #6b4a2f | reviewed |
| ev-consult-screening-01 | predictive-values, number-needed-to-treat | Curbside from the Family Medicine student: a positive screening test in a low-risk patient; what it means, how to say it | Mr. Alan Whitmore, 58 M, #ffdbac, short #9a9a9a, glasses round | reviewed |
