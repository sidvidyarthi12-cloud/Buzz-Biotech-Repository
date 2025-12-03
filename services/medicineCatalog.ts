

import { MedicineCatalogItem, DosageCandidate, ScanResult } from '../types';
// FIX: `functions` is not exported from './firebase', but from '../firebaseConfig'.
import { functions } from '../firebaseConfig';

const RECENTS_KEY = 'medtodo_recents';
const MAX_RECENTS = 10;
export const enableOnlineCatalog = false; // Feature flag for future use

// Top 250 most common medications embedded directly
const COMMON_MEDICINES: MedicineCatalogItem[] = [
  { id: "acetaminophen", name: "Acetaminophen", synonyms: ["Tylenol", "Paracetamol"], tier: "root", rank: 1 },
  { id: "ibuprofen", name: "Ibuprofen", synonyms: ["Advil", "Motrin"], tier: "root", rank: 1 },
  { id: "aspirin", name: "Aspirin", synonyms: ["Bayer"], tier: "root", rank: 1 },
  { id: "naproxen", name: "Naproxen", synonyms: ["Aleve"], tier: "root", rank: 1 },
  { id: "omeprazole", name: "Omeprazole", synonyms: ["Prilosec"], tier: "root", rank: 1 },
  { id: "lisinopril", name: "Lisinopril", synonyms: ["Prinivil", "Zestril"], tier: "root", rank: 1 },
  { id: "metformin", name: "Metformin", synonyms: ["Glucophage"], tier: "root", rank: 1 },
  { id: "amlodipine", name: "Amlodipine", synonyms: ["Norvasc"], tier: "root", rank: 1 },
  { id: "atorvastatin", name: "Atorvastatin", synonyms: ["Lipitor"], tier: "root", rank: 1 },
  { id: "levothyroxine", name: "Levothyroxine", synonyms: ["Synthroid"], tier: "root", rank: 1 },
  { id: "metoprolol", name: "Metoprolol", synonyms: ["Lopressor", "Toprol"], tier: "root", rank: 1 },
  { id: "simvastatin", name: "Simvastatin", synonyms: ["Zocor"], tier: "root", rank: 1 },
  { id: "losartan", name: "Losartan", synonyms: ["Cozaar"], tier: "root", rank: 1 },
  { id: "gabapentin", name: "Gabapentin", synonyms: ["Neurontin"], tier: "root", rank: 1 },
  { id: "hydrochlorothiazide", name: "Hydrochlorothiazide", synonyms: ["HCTZ"], tier: "root", rank: 1 },
  { id: "sertraline", name: "Sertraline", synonyms: ["Zoloft"], tier: "root", rank: 1 },
  { id: "albuterol", name: "Albuterol", synonyms: ["Proventil", "Ventolin"], tier: "root", rank: 1 },
  { id: "furosemide", name: "Furosemide", synonyms: ["Lasix"], tier: "root", rank: 1 },
  { id: "pantoprazole", name: "Pantoprazole", synonyms: ["Protonix"], tier: "root", rank: 1 },
  { id: "escitalopram", name: "Escitalopram", synonyms: ["Lexapro"], tier: "root", rank: 1 },
  { id: "montelukast", name: "Montelukast", synonyms: ["Singulair"], tier: "root", rank: 1 },
  { id: "rosuvastatin", name: "Rosuvastatin", synonyms: ["Crestor"], tier: "root", rank: 1 },
  { id: "clopidogrel", name: "Clopidogrel", synonyms: ["Plavix"], tier: "root", rank: 1 },
  { id: "prednisone", name: "Prednisone", synonyms: [], tier: "root", rank: 1 },
  { id: "duloxetine", name: "Duloxetine", synonyms: ["Cymbalta"], tier: "root", rank: 1 },
  { id: "warfarin", name: "Warfarin", synonyms: ["Coumadin"], tier: "root", rank: 1 },
  { id: "carvedilol", name: "Carvedilol", synonyms: ["Coreg"], tier: "root", rank: 1 },
  { id: "tramadol", name: "Tramadol", synonyms: ["Ultram"], tier: "root", rank: 1 },
  { id: "amoxicillin", name: "Amoxicillin", synonyms: [], tier: "root", rank: 1 },
  { id: "pravastatin", name: "Pravastatin", synonyms: ["Pravachol"], tier: "root", rank: 1 },
  { id: "alprazolam", name: "Alprazolam", synonyms: ["Xanax"], tier: "root", rank: 1 },
  { id: "trazodone", name: "Trazodone", synonyms: ["Desyrel"], tier: "root", rank: 1 },
  { id: "meloxicam", name: "Meloxicam", synonyms: ["Mobic"], tier: "root", rank: 1 },
  { id: "potassium", name: "Potassium Chloride", synonyms: ["K-Dur"], tier: "root", rank: 1 },
  { id: "bupropion", name: "Bupropion", synonyms: ["Wellbutrin"], tier: "root", rank: 1 },
  { id: "cyclobenzaprine", name: "Cyclobenzaprine", synonyms: ["Flexeril"], tier: "root", rank: 1 },
  { id: "vitamin-d", name: "Vitamin D", synonyms: [], tier: "root", rank: 1 },
  { id: "glipizide", name: "Glipizide", synonyms: ["Glucotrol"], tier: "root", rank: 1 },
  { id: "clonazepam", name: "Clonazepam", synonyms: ["Klonopin"], tier: "root", rank: 1 },
  { id: "fluoxetine", name: "Fluoxetine", synonyms: ["Prozac"], tier: "root", rank: 1 },
  { id: "venlafaxine", name: "Venlafaxine", synonyms: ["Effexor"], tier: "root", rank: 1 },
  { id: "ranitidine", name: "Ranitidine", synonyms: ["Zantac"], tier: "root", rank: 1 },
  { id: "citalopram", name: "Citalopram", synonyms: ["Celexa"], tier: "root", rank: 1 },
  { id: "atenolol", name: "Atenolol", synonyms: ["Tenormin"], tier: "root", rank: 1 },
  { id: "fluticasone", name: "Fluticasone", synonyms: ["Flonase"], tier: "root", rank: 1 },
  { id: "methylprednisolone", name: "Methylprednisolone", synonyms: ["Medrol"], tier: "root", rank: 1 },
  { id: "insulin-glargine", name: "Insulin Glargine", synonyms: ["Lantus"], tier: "root", rank: 1 },
  { id: "quetiapine", name: "Quetiapine", synonyms: ["Seroquel"], tier: "root", rank: 1 },
  { id: "azithromycin", name: "Azithromycin", synonyms: ["Z-Pack"], tier: "root", rank: 1 },
  { id: "oxycodone", name: "Oxycodone", synonyms: ["OxyContin"], tier: "root", rank: 1 },
  { id: "hydrocodone", name: "Hydrocodone", synonyms: ["Vicodin"], tier: "root", rank: 1 },
  { id: "spironolactone", name: "Spironolactone", synonyms: ["Aldactone"], tier: "root", rank: 1 },
  { id: "allopurinol", name: "Allopurinol", synonyms: ["Zyloprim"], tier: "root", rank: 1 },
  { id: "loratadine", name: "Loratadine", synonyms: ["Claritin"], tier: "root", rank: 1 },
  { id: "cephalexin", name: "Cephalexin", synonyms: ["Keflex"], tier: "root", rank: 1 },
  { id: "clonidine", name: "Clonidine", synonyms: ["Catapres"], tier: "root", rank: 1 },
  { id: "diazepam", name: "Diazepam", synonyms: ["Valium"], tier: "root", rank: 1 },
  { id: "finasteride", name: "Finasteride", synonyms: ["Propecia", "Proscar"], tier: "root", rank: 1 },
  { id: "celecoxib", name: "Celecoxib", synonyms: ["Celebrex"], tier: "root", rank: 1 },
  { id: "mirtazapine", name: "Mirtazapine", synonyms: ["Remeron"], tier: "root", rank: 1 },
  { id: "esomeprazole", name: "Esomeprazole", synonyms: ["Nexium"], tier: "root", rank: 1 },
  { id: "buspirone", name: "Buspirone", synonyms: ["Buspar"], tier: "root", rank: 1 },
  { id: "cetirizine", name: "Cetirizine", synonyms: ["Zyrtec"], tier: "root", rank: 1 },
  { id: "paroxetine", name: "Paroxetine", synonyms: ["Paxil"], tier: "root", rank: 1 },
  { id: "diltiazem", name: "Diltiazem", synonyms: ["Cardizem"], tier: "root", rank: 1 },
  { id: "ondansetron", name: "Ondansetron", synonyms: ["Zofran"], tier: "root", rank: 1 },
  { id: "lamotrigine", name: "Lamotrigine", synonyms: ["Lamictal"], tier: "root", rank: 1 },
  { id: "zolpidem", name: "Zolpidem", synonyms: ["Ambien"], tier: "root", rank: 1 },
  { id: "triamcinolone", name: "Triamcinolone", synonyms: [], tier: "root", rank: 1 },
  { id: "tamsulosin", name: "Tamsulosin", synonyms: ["Flomax"], tier: "root", rank: 1 },
  { id: "benazepril", name: "Benazepril", synonyms: ["Lotensin"], tier: "root", rank: 1 },
  { id: "aripiprazole", name: "Aripiprazole", synonyms: ["Abilify"], tier: "root", rank: 1 },
  { id: "fexofenadine", name: "Fexofenadine", synonyms: ["Allegra"], tier: "root", rank: 1 },
  { id: "amitriptyline", name: "Amitriptyline", synonyms: ["Elavil"], tier: "root", rank: 1 },
  { id: "liothyronine", name: "Liothyronine", synonyms: ["Cytomel"], tier: "root", rank: 1 },
  { id: "doxycycline", name: "Doxycycline", synonyms: [], tier: "root", rank: 1 },
  { id: "glimepiride", name: "Glimepiride", synonyms: ["Amaryl"], tier: "root", rank: 1 },
  { id: "digoxin", name: "Digoxin", synonyms: ["Lanoxin"], tier: "root", rank: 1 },
  { id: "donepezil", name: "Donepezil", synonyms: ["Aricept"], tier: "root", rank: 1 },
  { id: "ciprofloxacin", name: "Ciprofloxacin", synonyms: ["Cipro"], tier: "root", rank: 1 },
  { id: "nifedipine", name: "Nifedipine", synonyms: ["Procardia"], tier: "root", rank: 1 },
  { id: "valsartan", name: "Valsartan", synonyms: ["Diovan"], tier: "root", rank: 1 },
  { id: "propranolol", name: "Propranolol", synonyms: ["Inderal"], tier: "root", rank: 1 },
  { id: "topiramate", name: "Topiramate", synonyms: ["Topamax"], tier: "root", rank: 1 },
  { id: "levetiracetam", name: "Levetiracetam", synonyms: ["Keppra"], tier: "root", rank: 1 },
  { id: "promethazine", name: "Promethazine", synonyms: ["Phenergan"], tier: "root", rank: 1 },
  { id: "metronidazole", name: "Metronidazole", synonyms: ["Flagyl"], tier: "root", rank: 1 },
  { id: "sildenafil", name: "Sildenafil", synonyms: ["Viagra"], tier: "root", rank: 1 },
  { id: "sumatriptan", name: "Sumatriptan", synonyms: ["Imitrex"], tier: "root", rank: 1 },
  { id: "temazepam", name: "Temazepam", synonyms: ["Restoril"], tier: "root", rank: 1 },
  { id: "hydroxyzine", name: "Hydroxyzine", synonyms: ["Atarax", "Vistaril"], tier: "root", rank: 1 },
  { id: "folic-acid", name: "Folic Acid", synonyms: [], tier: "root", rank: 1 },
  { id: "ezetimibe", name: "Ezetimibe", synonyms: ["Zetia"], tier: "root", rank: 1 },
  { id: "methocarbamol", name: "Methocarbamol", synonyms: ["Robaxin"], tier: "root", rank: 1 },
  { id: "isosorbide", name: "Isosorbide Mononitrate", synonyms: ["Imdur"], tier: "root", rank: 1 },
  { id: "baclofen", name: "Baclofen", synonyms: [], tier: "root", rank: 1 },
  { id: "latanoprost", name: "Latanoprost", synonyms: ["Xalatan"], tier: "root", rank: 1 },
  { id: "memantine", name: "Memantine", synonyms: ["Namenda"], tier: "root", rank: 1 },
  { id: "nitrofurantoin", name: "Nitrofurantoin", synonyms: ["Macrobid"], tier: "root", rank: 1 },
  { id: "famotidine", name: "Famotidine", synonyms: ["Pepcid"], tier: "root", rank: 1 },
  { id: "dicyclomine", name: "Dicyclomine", synonyms: ["Bentyl"], tier: "root", rank: 1 },
  { id: "risperidone", name: "Risperidone", synonyms: ["Risperdal"], tier: "root", rank: 1 },
  { id: "phenytoin", name: "Phenytoin", synonyms: ["Dilantin"], tier: "root", rank: 1 },
  { id: "morphine", name: "Morphine", synonyms: [], tier: "root", rank: 1 },
  { id: "codeine", name: "Codeine", synonyms: [], tier: "root", rank: 1 },
  { id: "insulin-aspart", name: "Insulin Aspart", synonyms: ["NovoLog"], tier: "root", rank: 1 },
  { id: "insulin-lispro", name: "Insulin Lispro", synonyms: ["Humalog"], tier: "root", rank: 1 },
  { id: "methotrexate", name: "Methotrexate", synonyms: [], tier: "root", rank: 1 },
  { id: "gemfibrozil", name: "Gemfibrozil", synonyms: ["Lopid"], tier: "root", rank: 1 },
  { id: "rivaroxaban", name: "Rivaroxaban", synonyms: ["Xarelto"], tier: "root", rank: 1 },
  { id: "apixaban", name: "Apixaban", synonyms: ["Eliquis"], tier: "root", rank: 1 },
  { id: "colchicine", name: "Colchicine", synonyms: [], tier: "root", rank: 1 },
  { id: "dexamethasone", name: "Dexamethasone", synonyms: [], tier: "root", rank: 1 },
  { id: "hydralazine", name: "Hydralazine", synonyms: [], tier: "root", rank: 1 },
  { id: "nitroglycerin", name: "Nitroglycerin", synonyms: [], tier: "root", rank: 1 },
  { id: "levofloxacin", name: "Levofloxacin", synonyms: ["Levaquin"], tier: "root", rank: 1 },
  { id: "methylphenidate", name: "Methylphenidate", synonyms: ["Ritalin"], tier: "root", rank: 1 },
  { id: "amphetamine", name: "Amphetamine", synonyms: ["Adderall"], tier: "root", rank: 1 },
  { id: "sulfamethoxazole", name: "Sulfamethoxazole-Trimethoprim", synonyms: ["Bactrim"], tier: "root", rank: 1 },
  { id: "doxazosin", name: "Doxazosin", synonyms: ["Cardura"], tier: "root", rank: 1 },
  { id: "ketoconazole", name: "Ketoconazole", synonyms: [], tier: "root", rank: 1 },
  { id: "hydrocortisone", name: "Hydrocortisone", synonyms: [], tier: "root", rank: 1 },
  { id: "epinephrine", name: "Epinephrine", synonyms: ["EpiPen"], tier: "root", rank: 1 },
  { id: "testosterone", name: "Testosterone", synonyms: [], tier: "root", rank: 1 },
  { id: "estradiol", name: "Estradiol", synonyms: [], tier: "root", rank: 1 },
  { id: "progesterone", name: "Progesterone", synonyms: [], tier: "root", rank: 1 },
  { id: "calcium", name: "Calcium Carbonate", synonyms: ["Tums"], tier: "root", rank: 1 },
  { id: "magnesium", name: "Magnesium", synonyms: [], tier: "root", rank: 1 },
  { id: "iron", name: "Iron Supplement", synonyms: [], tier: "root", rank: 1 },
  { id: "multivitamin", name: "Multivitamin", synonyms: [], tier: "root", rank: 1 },
  { id: "vitamin-b12", name: "Vitamin B12", synonyms: [], tier: "root", rank: 1 },
  { id: "vitamin-c", name: "Vitamin C", synonyms: [], tier: "root", rank: 1 },
  { id: "fish-oil", name: "Fish Oil", synonyms: ["Omega-3"], tier: "root", rank: 1 },
  { id: "melatonin", name: "Melatonin", synonyms: [], tier: "root", rank: 1 },
  { id: "diphenhydramine", name: "Diphenhydramine", synonyms: ["Benadryl"], tier: "root", rank: 1 },
  { id: "dextromethorphan", name: "Dextromethorphan", synonyms: [], tier: "root", rank: 1 },
  { id: "guaifenesin", name: "Guaifenesin", synonyms: ["Mucinex"], tier: "root", rank: 1 },
  { id: "pseudoephedrine", name: "Pseudoephedrine", synonyms: ["Sudafed"], tier: "root", rank: 1 },
  { id: "loperamide", name: "Loperamide", synonyms: ["Imodium"], tier: "root", rank: 1 },
  { id: "docusate", name: "Docusate", synonyms: ["Colace"], tier: "root", rank: 1 },
  { id: "polyethylene-glycol", name: "Polyethylene Glycol", synonyms: ["MiraLAX"], tier: "root", rank: 1 },
  { id: "bisacodyl", name: "Bisacodyl", synonyms: ["Dulcolax"], tier: "root", rank: 1 },
  { id: "senna", name: "Senna", synonyms: ["Senokot"], tier: "root", rank: 1 },
  { id: "lansoprazole", name: "Lansoprazole", synonyms: ["Prevacid"], tier: "root", rank: 1 },
  { id: "rabeprazole", name: "Rabeprazole", synonyms: ["Aciphex"], tier: "root", rank: 1 },
  { id: "sucralfate", name: "Sucralfate", synonyms: ["Carafate"], tier: "root", rank: 1 },
  { id: "misoprostol", name: "Misoprostol", synonyms: ["Cytotec"], tier: "root", rank: 1 },
  { id: "mesalamine", name: "Mesalamine", synonyms: ["Asacol"], tier: "root", rank: 1 },
  { id: "enalapril", name: "Enalapril", synonyms: ["Vasotec"], tier: "root", rank: 1 },
  { id: "ramipril", name: "Ramipril", synonyms: ["Altace"], tier: "root", rank: 1 },
  { id: "quinapril", name: "Quinapril", synonyms: ["Accupril"], tier: "root", rank: 1 },
  { id: "irbesartan", name: "Irbesartan", synonyms: ["Avapro"], tier: "root", rank: 1 },
  { id: "olmesartan", name: "Olmesartan", synonyms: ["Benicar"], tier: "root", rank: 1 },
  { id: "telmisartan", name: "Telmisartan", synonyms: ["Micardis"], tier: "root", rank: 1 },
  { id: "bisoprolol", name: "Bisoprolol", synonyms: ["Zebeta"], tier: "root", rank: 1 },
  { id: "labetalol", name: "Labetalol", synonyms: [], tier: "root", rank: 1 },
  { id: "nebivolol", name: "Nebivolol", synonyms: ["Bystolic"], tier: "root", rank: 1 },
  { id: "verapamil", name: "Verapamil", synonyms: ["Calan"], tier: "root", rank: 1 },
  { id: "felodipine", name: "Felodipine", synonyms: ["Plendil"], tier: "root", rank: 1 },
  { id: "chlorthalidone", name: "Chlorthalidone", synonyms: [], tier: "root", rank: 1 },
  { id: "triamterene", name: "Triamterene-HCTZ", synonyms: ["Dyazide"], tier: "root", rank: 1 },
  { id: "fenofibrate", name: "Fenofibrate", synonyms: ["Tricor"], tier: "root", rank: 1 },
  { id: "lovastatin", name: "Lovastatin", synonyms: ["Mevacor"], tier: "root", rank: 1 },
  { id: "fluvastatin", name: "Fluvastatin", synonyms: ["Lescol"], tier: "root", rank: 1 },
  { id: "pitavastatin", name: "Pitavastatin", synonyms: ["Livalo"], tier: "root", rank: 1 },
  { id: "alirocumab", name: "Alirocumab", synonyms: ["Praluent"], tier: "root", rank: 1 },
  { id: "evolocumab", name: "Evolocumab", synonyms: ["Repatha"], tier: "root", rank: 1 },
  { id: "pioglitazone", name: "Pioglitazone", synonyms: ["Actos"], tier: "root", rank: 1 },
  { id: "sitagliptin", name: "Sitagliptin", synonyms: ["Januvia"], tier: "root", rank: 1 },
  { id: "saxagliptin", name: "Saxagliptin", synonyms: ["Onglyza"], tier: "root", rank: 1 },
  { id: "linagliptin", name: "Linagliptin", synonyms: ["Tradjenta"], tier: "root", rank: 1 },
  { id: "empagliflozin", name: "Empagliflozin", synonyms: ["Jardiance"], tier: "root", rank: 1 },
  { id: "canagliflozin", name: "Canagliflozin", synonyms: ["Invokana"], tier: "root", rank: 1 },
  { id: "dapagliflozin", name: "Dapagliflozin", synonyms: ["Farxiga"], tier: "root", rank: 1 },
  { id: "liraglutide", name: "Liraglutide", synonyms: ["Victoza"], tier: "root", rank: 1 },
  { id: "semaglutide", name: "Semaglutide", synonyms: ["Ozempic", "Wegovy"], tier: "root", rank: 1 },
  { id: "dulaglutide", name: "Dulaglutide", synonyms: ["Trulicity"], tier: "root", rank: 1 },
  { id: "exenatide", name: "Exenatide", synonyms: ["Byetta"], tier: "root", rank: 1 },
  { id: "glyburide", name: "Glyburide", synonyms: ["DiaBeta"], tier: "root", rank: 1 },
  { id: "glipizide-metformin", name: "Glipizide-Metformin", synonyms: ["Metaglip"], tier: "root", rank: 1 },
  { id: "acarbose", name: "Acarbose", synonyms: ["Precose"], tier: "root", rank: 1 },
  { id: "repaglinide", name: "Repaglinide", synonyms: ["Prandin"], tier: "root", rank: 1 },
  { id: "nateglinide", name: "Nateglinide", synonyms: ["Starlix"], tier: "root", rank: 1 },
  { id: "chlorpropamide", name: "Chlorpropamide", synonyms: ["Diabinese"], tier: "root", rank: 1 },
  { id: "tolbutamide", name: "Tolbutamide", synonyms: [], tier: "root", rank: 1 },
  { id: "insulin-detemir", name: "Insulin Detemir", synonyms: ["Levemir"], tier: "root", rank: 1 },
  { id: "insulin-degludec", name: "Insulin Degludec", synonyms: ["Tresiba"], tier: "root", rank: 1 },
  { id: "insulin-nph", name: "Insulin NPH", synonyms: ["Humulin N"], tier: "root", rank: 1 },
  { id: "insulin-regular", name: "Insulin Regular", synonyms: ["Humulin R"], tier: "root", rank: 1 },
  { id: "budesonide", name: "Budesonide", synonyms: ["Pulmicort"], tier: "root", rank: 1 },
  { id: "mometasone", name: "Mometasone", synonyms: ["Nasonex"], tier: "root", rank: 1 },
  { id: "beclomethasone", name: "Beclomethasone", synonyms: ["Qvar"], tier: "root", rank: 1 },
  { id: "formoterol", name: "Formoterol", synonyms: ["Foradil"], tier: "root", rank: 1 },
  { id: "salmeterol", name: "Salmeterol", synonyms: ["Serevent"], tier: "root", rank: 1 },
  { id: "tiotropium", name: "Tiotropium", synonyms: ["Spiriva"], tier: "root", rank: 1 },
  { id: "ipratropium", name: "Ipratropium", synonyms: ["Atrovent"], tier: "root", rank: 1 },
  { id: "theophylline", name: "Theophylline", synonyms: [], tier: "root", rank: 1 },
  { id: "benzonatate", name: "Benzonatate", synonyms: ["Tessalon"], tier: "root", rank: 1 },
  { id: "prednisone-pack", name: "Prednisone Dose Pack", synonyms: [], tier: "root", rank: 1 },
  { id: "methylprednisolone-pack", name: "Methylprednisolone Dose Pack", synonyms: ["Medrol Dose Pack"], tier: "root", rank: 1 },
  { id: "penicillin", name: "Penicillin", synonyms: [], tier: "root", rank: 1 },
  { id: "amoxicillin-clavulanate", name: "Amoxicillin-Clavulanate", synonyms: ["Augmentin"], tier: "root", rank: 1 },
  { id: "clindamycin", name: "Clindamycin", synonyms: ["Cleocin"], tier: "root", rank: 1 },
  { id: "clarithromycin", name: "Clarithromycin", synonyms: ["Biaxin"], tier: "root", rank: 1 },
  { id: "erythromycin", name: "Erythromycin", synonyms: [], tier: "root", rank: 1 },
  { id: "tetracycline", name: "Tetracycline", synonyms: [], tier: "root", rank: 1 },
  { id: "minocycline", name: "Minocycline", synonyms: ["Minocin"], tier: "root", rank: 1 },
  { id: "moxifloxacin", name: "Moxifloxacin", synonyms: ["Avelox"], tier: "root", rank: 1 },
  { id: "vancomycin", name: "Vancomycin", synonyms: [], tier: "root", rank: 1 },
  { id: "linezolid", name: "Linezolid", synonyms: ["Zyvox"], tier: "root", rank: 1 },
  { id: "fluconazole", name: "Fluconazole", synonyms: ["Diflucan"], tier: "root", rank: 1 },
  { id: "terbinafine", name: "Terbinafine", synonyms: ["Lamisil"], tier: "root", rank: 1 },
  { id: "nystatin", name: "Nystatin", synonyms: [], tier: "root", rank: 1 },
  { id: "clotrimazole", name: "Clotrimazole", synonyms: ["Lotrimin"], tier: "root", rank: 1 },
  { id: "miconazole", name: "Miconazole", synonyms: ["Monistat"], tier: "root", rank: 1 },
  { id: "acyclovir", name: "Acyclovir", synonyms: ["Zovirax"], tier: "root", rank: 1 },
  { id: "valacyclovir", name: "Valacyclovir", synonyms: ["Valtrex"], tier: "root", rank: 1 },
  { id: "oseltamivir", name: "Oseltamivir", synonyms: ["Tamiflu"], tier: "root", rank: 1 },
  
  // Additional 100 brand names and common medicines
  { id: "tylenol", name: "Tylenol", synonyms: ["Acetaminophen"], tier: "brand", rank: 1 },
  { id: "advil", name: "Advil", synonyms: ["Ibuprofen"], tier: "brand", rank: 1 },
  { id: "motrin", name: "Motrin", synonyms: ["Ibuprofen"], tier: "brand", rank: 1 },
  { id: "aleve", name: "Aleve", synonyms: ["Naproxen"], tier: "brand", rank: 1 },
  { id: "bayer", name: "Bayer", synonyms: ["Aspirin"], tier: "brand", rank: 1 },
  { id: "prilosec", name: "Prilosec", synonyms: ["Omeprazole"], tier: "brand", rank: 1 },
  { id: "zantac", name: "Zantac", synonyms: ["Ranitidine"], tier: "brand", rank: 1 },
  { id: "pepcid", name: "Pepcid", synonyms: ["Famotidine"], tier: "brand", rank: 1 },
  { id: "nexium", name: "Nexium", synonyms: ["Esomeprazole"], tier: "brand", rank: 1 },
  { id: "protonix", name: "Protonix", synonyms: ["Pantoprazole"], tier: "brand", rank: 1 },
  { id: "prevacid", name: "Prevacid", synonyms: ["Lansoprazole"], tier: "brand", rank: 1 },
  { id: "lipitor", name: "Lipitor", synonyms: ["Atorvastatin"], tier: "brand", rank: 1 },
  { id: "crestor", name: "Crestor", synonyms: ["Rosuvastatin"], tier: "brand", rank: 1 },
  { id: "zocor", name: "Zocor", synonyms: ["Simvastatin"], tier: "brand", rank: 1 },
  { id: "pravachol", name: "Pravachol", synonyms: ["Pravastatin"], tier: "brand", rank: 1 },
  { id: "norvasc", name: "Norvasc", synonyms: ["Amlodipine"], tier: "brand", rank: 1 },
  { id: "glucophage", name: "Glucophage", synonyms: ["Metformin"], tier: "brand", rank: 1 },
  { id: "synthroid", name: "Synthroid", synonyms: ["Levothyroxine"], tier: "brand", rank: 1 },
  { id: "xanax", name: "Xanax", synonyms: ["Alprazolam"], tier: "brand", rank: 1 },
  { id: "valium", name: "Valium", synonyms: ["Diazepam"], tier: "brand", rank: 1 },
  { id: "ativan", name: "Ativan", synonyms: ["Lorazepam"], tier: "brand", rank: 1 },
  { id: "klonopin", name: "Klonopin", synonyms: ["Clonazepam"], tier: "brand", rank: 1 },
  { id: "ambien", name: "Ambien", synonyms: ["Zolpidem"], tier: "brand", rank: 1 },
  { id: "lunesta", name: "Lunesta", synonyms: ["Eszopiclone"], tier: "brand", rank: 1 },
  { id: "restoril", name: "Restoril", synonyms: ["Temazepam"], tier: "brand", rank: 1 },
  { id: "prozac", name: "Prozac", synonyms: ["Fluoxetine"], tier: "brand", rank: 1 },
  { id: "zoloft", name: "Zoloft", synonyms: ["Sertraline"], tier: "brand", rank: 1 },
  { id: "lexapro", name: "Lexapro", synonyms: ["Escitalopram"], tier: "brand", rank: 1 },
  { id: "celexa", name: "Celexa", synonyms: ["Citalopram"], tier: "brand", rank: 1 },
  { id: "paxil", name: "Paxil", synonyms: ["Paroxetine"], tier: "brand", rank: 1 },
  { id: "cymbalta", name: "Cymbalta", synonyms: ["Duloxetine"], tier: "brand", rank: 1 },
  { id: "effexor", name: "Effexor", synonyms: ["Venlafaxine"], tier: "brand", rank: 1 },
  { id: "wellbutrin", name: "Wellbutrin", synonyms: ["Bupropion"], tier: "brand", rank: 1 },
  { id: "elavil", name: "Elavil", synonyms: ["Amitriptyline"], tier: "brand", rank: 1 },
  { id: "remeron", name: "Remeron", synonyms: ["Mirtazapine"], tier: "brand", rank: 1 },
  { id: "desyrel", name: "Desyrel", synonyms: ["Trazodone"], tier: "brand", rank: 1 },
  { id: "abilify", name: "Abilify", synonyms: ["Aripiprazole"], tier: "brand", rank: 1 },
  { id: "seroquel", name: "Seroquel", synonyms: ["Quetiapine"], tier: "brand", rank: 1 },
  { id: "risperdal", name: "Risperdal", synonyms: ["Risperidone"], tier: "brand", rank: 1 },
  { id: "zyprexa", name: "Zyprexa", synonyms: ["Olanzapine"], tier: "brand", rank: 1 },
  { id: "adderall", name: "Adderall", synonyms: ["Amphetamine"], tier: "brand", rank: 1 },
  { id: "ritalin", name: "Ritalin", synonyms: ["Methylphenidate"], tier: "brand", rank: 1 },
  { id: "vyvanse", name: "Vyvanse", synonyms: ["Lisdexamfetamine"], tier: "brand", rank: 1 },
  { id: "concerta", name: "Concerta", synonyms: ["Methylphenidate"], tier: "brand", rank: 1 },
  { id: "strattera", name: "Strattera", synonyms: ["Atomoxetine"], tier: "brand", rank: 1 },
  { id: "neurontin", name: "Neurontin", synonyms: ["Gabapentin"], tier: "brand", rank: 1 },
  { id: "lyrica", name: "Lyrica", synonyms: ["Pregabalin"], tier: "brand", rank: 1 },
  { id: "topamax", name: "Topamax", synonyms: ["Topiramate"], tier: "brand", rank: 1 },
  { id: "lamictal", name: "Lamictal", synonyms: ["Lamotrigine"], tier: "brand", rank: 1 },
  { id: "keppra", name: "Keppra", synonyms: ["Levetiracetam"], tier: "brand", rank: 1 },
  { id: "dilantin", name: "Dilantin", synonyms: ["Phenytoin"], tier: "brand", rank: 1 },
  { id: "tegretol", name: "Tegretol", synonyms: ["Carbamazepine"], tier: "brand", rank: 1 },
  { id: "depakote", name: "Depakote", synonyms: ["Divalproex"], tier: "brand", rank: 1 },
  { id: "vicodin", name: "Vicodin", synonyms: ["Hydrocodone"], tier: "brand", rank: 1 },
  { id: "percocet", name: "Percocet", synonyms: ["Oxycodone"], tier: "brand", rank: 1 },
  { id: "oxycontin", name: "OxyContin", synonyms: ["Oxycodone"], tier: "brand", rank: 1 },
  { id: "ultram", name: "Ultram", synonyms: ["Tramadol"], tier: "brand", rank: 1 },
  { id: "celebrex", name: "Celebrex", synonyms: ["Celecoxib"], tier: "brand", rank: 1 },
  { id: "mobic", name: "Mobic", synonyms: ["Meloxicam"], tier: "brand", rank: 1 },
  { id: "voltaren", name: "Voltaren", synonyms: ["Diclofenac"], tier: "brand", rank: 1 },
  { id: "flexeril", name: "Flexeril", synonyms: ["Cyclobenzaprine"], tier: "brand", rank: 1 },
  { id: "robaxin", name: "Robaxin", synonyms: ["Methocarbamol"], tier: "brand", rank: 1 },
  { id: "soma", name: "Soma", synonyms: ["Carisoprodol"], tier: "brand", rank: 1 },
  { id: "zanaflex", name: "Zanaflex", synonyms: ["Tizanidine"], tier: "brand", rank: 1 },
  { id: "lasix", name: "Lasix", synonyms: ["Furosemide"], tier: "brand", rank: 1 },
  { id: "aldactone", name: "Aldactone", synonyms: ["Spironolactone"], tier: "brand", rank: 1 },
  { id: "lopressor", name: "Lopressor", synonyms: ["Metoprolol"], tier: "brand", rank: 1 },
  { id: "toprol", name: "Toprol", synonyms: ["Metoprolol"], tier: "brand", rank: 1 },
  { id: "coreg", name: "Coreg", synonyms: ["Carvedilol"], tier: "brand", rank: 1 },
  { id: "inderal", name: "Inderal", synonyms: ["Propranolol"], tier: "brand", rank: 1 },
  { id: "tenormin", name: "Tenormin", synonyms: ["Atenolol"], tier: "brand", rank: 1 },
  { id: "cozaar", name: "Cozaar", synonyms: ["Losartan"], tier: "brand", rank: 1 },
  { id: "diovan", name: "Diovan", synonyms: ["Valsartan"], tier: "brand", rank: 1 },
  { id: "benicar", name: "Benicar", synonyms: ["Olmesartan"], tier: "brand", rank: 1 },
  { id: "plavix", name: "Plavix", synonyms: ["Clopidogrel"], tier: "brand", rank: 1 },
  { id: "coumadin", name: "Coumadin", synonyms: ["Warfarin"], tier: "brand", rank: 1 },
  { id: "eliquis", name: "Eliquis", synonyms: ["Apixaban"], tier: "brand", rank: 1 },
  { id: "xarelto", name: "Xarelto", synonyms: ["Rivaroxaban"], tier: "brand", rank: 1 },
  { id: "singulair", name: "Singulair", synonyms: ["Montelukast"], tier: "brand", rank: 1 },
  { id: "ventolin", name: "Ventolin", synonyms: ["Albuterol"], tier: "brand", rank: 1 },
  { id: "proventil", name: "Proventil", synonyms: ["Albuterol"], tier: "brand", rank: 1 },
  { id: "spiriva", name: "Spiriva", synonyms: ["Tiotropium"], tier: "brand", rank: 1 },
  { id: "symbicort", name: "Symbicort", synonyms: ["Budesonide-Formoterol"], tier: "brand", rank: 1 },
  { id: "advair", name: "Advair", synonyms: ["Fluticasone-Salmeterol"], tier: "brand", rank: 1 },
  { id: "lantus", name: "Lantus", synonyms: ["Insulin Glargine"], tier: "brand", rank: 1 },
  { id: "humalog", name: "Humalog", synonyms: ["Insulin Lispro"], tier: "brand", rank: 1 },
  { id: "novolog", name: "NovoLog", synonyms: ["Insulin Aspart"], tier: "brand", rank: 1 },
  { id: "levemir", name: "Levemir", synonyms: ["Insulin Detemir"], tier: "brand", rank: 1 },
  { id: "tresiba", name: "Tresiba", synonyms: ["Insulin Degludec"], tier: "brand", rank: 1 },
  { id: "januvia", name: "Januvia", synonyms: ["Sitagliptin"], tier: "brand", rank: 1 },
  { id: "jardiance", name: "Jardiance", synonyms: ["Empagliflozin"], tier: "brand", rank: 1 },
  { id: "ozempic", name: "Ozempic", synonyms: ["Semaglutide"], tier: "brand", rank: 1 },
  { id: "wegovy", name: "Wegovy", synonyms: ["Semaglutide"], tier: "brand", rank: 1 },
  { id: "victoza", name: "Victoza", synonyms: ["Liraglutide"], tier: "brand", rank: 1 },
  { id: "trulicity", name: "Trulicity", synonyms: ["Dulaglutide"], tier: "brand", rank: 1 }
];

let medicineCatalog: MedicineCatalogItem[] | null = null;

async function getMedicineCatalog(): Promise<MedicineCatalogItem[]> {
  if (medicineCatalog) {
    return medicineCatalog;
  }
  medicineCatalog = COMMON_MEDICINES;
  console.log(`✅ Medicine catalog loaded: ${medicineCatalog.length} medicines`);
  return medicineCatalog;
}

export function getRecents(): MedicineCatalogItem[] {
    try {
        const recents = localStorage.getItem(RECENTS_KEY);
        return recents ? JSON.parse(recents) : [];
    } catch (e) {
        console.error("Failed to parse recents from localStorage", e);
        return [];
    }
}

// FIX: Update function signature to accept any MedicineCatalogItem and internally set the tier to 'recent' for type safety when storing.
export function addRecent(item: MedicineCatalogItem) {
    if(!item || !item.id || item.id.startsWith('custom-')) return;
    const itemToStore: MedicineCatalogItem = { ...item, tier: 'recent' };
    const recents = getRecents();
    const updatedRecents = [itemToStore, ...recents.filter(r => r.id !== item.id)].slice(0, MAX_RECENTS);
    localStorage.setItem(RECENTS_KEY, JSON.stringify(updatedRecents));
}

// Levenshtein distance function for fuzzy matching
function levenshtein(s: string, t: string): number {
  if (!s.length) return t.length;
  if (!t.length) return s.length;
  const arr = [];
  for (let i = 0; i <= t.length; i++) {
    arr[i] = [i];
    for (let j = 1; j <= s.length; j++) {
      arr[i][j] =
        i === 0
          ? j
          : Math.min(
              arr[i - 1][j] + 1,
              arr[i][j - 1] + 1,
              arr[i - 1][j - 1] + (s[j - 1] === t[i - 1] ? 0 : 1)
            );
    }
  }
  return arr[t.length][s.length];
}

// Jaro-Winkler similarity function for fuzzy matching
function jaroWinkler(s1: string, s2: string): number {
    let m = 0;
    if (s1.length === 0 || s2.length === 0) return 0;
    if (s1 === s2) return 1;

    const range = Math.floor(Math.max(s1.length, s2.length) / 2) - 1;
    const s1Matches = new Array(s1.length).fill(false);
    const s2Matches = new Array(s2.length).fill(false);

    for (let i = 0; i < s1.length; i++) {
        const low = i >= range ? i - range : 0;
        const high = i + range < s2.length ? i + range : s2.length - 1;
        for (let j = low; j <= high; j++) {
            if (!s2Matches[j] && s1[i] === s2[j]) {
                s1Matches[i] = true;
                s2Matches[j] = true;
                m++;
                break;
            }
        }
    }

    if (m === 0) return 0;

    let k = 0, n_trans = 0;
    for (let i = 0; i < s1.length; i++) {
        if (s1Matches[i]) {
            let j = k;
            while (j < s2.length && !s2Matches[j]) j++;
            if (s1[i] !== s2[j]) n_trans++;
            k = j + 1;
        }
    }

    const jaro = (m / s1.length + m / s2.length + (m - Math.floor(n_trans / 2)) / m) / 3;
    let l = 0, p = 0.1;
    if (jaro > 0.7) {
        while (s1[l] === s2[l] && l < 4) l++;
        return jaro + l * p * (1 - jaro);
    }
    return jaro;
}

// Helper to check if debug mode is enabled
const IS_DEBUG_ENABLED = () => sessionStorage.getItem('medtodo_debug') === 'true';

export async function search(query: string): Promise<MedicineCatalogItem[]> {
    const catalog = await getMedicineCatalog();
    const q_lc = query.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().replace(/\s+/g, ' ');
    
    if (q_lc.length < 2) return [];

    const tierOrder: { [key: string]: number } = { root: 0, brand: 1, variant: 2 };

    const sortFn = (a: MedicineCatalogItem, b: MedicineCatalogItem) => {
        const tierA = tierOrder[a.tier || 'variant'] ?? 99;
        const tierB = tierOrder[b.tier || 'variant'] ?? 99;
        if (tierA !== tierB) return tierA - tierB;

        const rankA = a.rank ?? 999;
        const rankB = b.rank ?? 999;
        if (rankA !== rankB) return rankA - rankB;

        return a.name.localeCompare(b.name);
    };

    const matchedIds = new Set<string>();
    const prefixNameMatches: MedicineCatalogItem[] = [];
    const prefixSynonymMatches: MedicineCatalogItem[] = [];
    const substringMatches: MedicineCatalogItem[] = [];
    const fuzzyMatches: MedicineCatalogItem[] = [];

    const q_regex_boundary = new RegExp(`\\b${q_lc.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')}`);

    for (const item of catalog) {
        if (matchedIds.has(item.id)) continue;

        const name_lc = item.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        const name_words = name_lc.split(' ');

        // 1. Prefix-name
        if (name_words.some(w => w.startsWith(q_lc))) {
            prefixNameMatches.push(IS_DEBUG_ENABLED() ? { ...item, debug_matchType: 'prefix-name' } : item);
            matchedIds.add(item.id);
            continue;
        }

        // 2. Prefix-synonym
        const synonyms = (item.synonyms || []);
        if (synonyms.some(s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(' ').some(w => w.startsWith(q_lc)))) {
            prefixSynonymMatches.push(IS_DEBUG_ENABLED() ? { ...item, debug_matchType: 'prefix-synonym' } : item);
            matchedIds.add(item.id);
            continue;
        }

        // 3. Substring (name) - Lower priority
        if (q_regex_boundary.test(name_lc)) {
             substringMatches.push(IS_DEBUG_ENABLED() ? { ...item, debug_matchType: 'substring-name' } : item);
             matchedIds.add(item.id);
             continue;
        }

        // 4. Fuzzy (strict)
        const levenshteinDist = levenshtein(name_lc, q_lc);
        if (q_lc.length <= 4) {
            if (levenshteinDist <= 1) {
                fuzzyMatches.push(IS_DEBUG_ENABLED() ? { ...item, debug_matchType: 'fuzzy-lev', debug_score: levenshteinDist } : item);
                matchedIds.add(item.id);
                continue;
            }
        } else { // length >= 5
            const jwScore = jaroWinkler(name_lc, q_lc);
            if (q_lc.length <= 7) { // 5-7
                if (levenshteinDist <= 1) {
                    fuzzyMatches.push(IS_DEBUG_ENABLED() ? { ...item, debug_matchType: 'fuzzy-lev', debug_score: levenshteinDist } : item);
                    matchedIds.add(item.id);
                    continue;
                }
                if (jwScore >= 0.90) {
                    fuzzyMatches.push(IS_DEBUG_ENABLED() ? { ...item, debug_matchType: 'fuzzy-jw', debug_score: jwScore } : item);
                    matchedIds.add(item.id);
                    continue;
                }
            } else { // >= 8
                if (jwScore >= 0.92) {
                    fuzzyMatches.push(IS_DEBUG_ENABLED() ? { ...item, debug_matchType: 'fuzzy-jw', debug_score: jwScore } : item);
                    matchedIds.add(item.id);
                    continue;
                }
            }
        }
    }

    // Sort each bucket and combine
    const results = [
        ...prefixNameMatches.sort(sortFn),
        ...prefixSynonymMatches.sort(sortFn),
        ...substringMatches.sort(sortFn),
        ...fuzzyMatches.sort(sortFn)
    ];

    return results;
}


// --- NEW SCANNER PIPELINE ---

interface AIResult {
    name_candidates: {
      label: string;
      type: 'brand' | 'generic' | 'variant';
      confidence: number;
    }[];
    dosage_candidates: DosageCandidate[];
}

interface OcrResult {
    text: string;
    normalizedText: string;
}

declare global {
  interface Window { TextDetector: any; }
}

async function preprocessImage(base64Image: string): Promise<string> {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const scale = Math.min(1024 / img.width, 1024 / img.height, 1);
            canvas.width = img.width * scale;
            canvas.height = img.height * scale;
            const ctx = canvas.getContext('2d');
            if (!ctx) return resolve(base64Image);
            ctx.filter = 'grayscale(1) contrast(150%)';
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/jpeg', 0.9).split(',')[1]);
        };
        img.onerror = () => resolve(base64Image);
        img.src = `data:image/jpeg;base64,${base64Image}`;
    });
}

function normalizeOcrText(text: string): string {
    return text.toLowerCase().replace(/\s+/g, ' ').trim();
}

async function performOcr(base64Image: string): Promise<OcrResult> {
    if (!('TextDetector' in window) || !window.TextDetector) {
        console.warn('On-device text recognition is not supported by this browser.');
        return { text: '', normalizedText: '' };
    }
    try {
        const processedBase64 = await preprocessImage(base64Image);
        const img = new Image();
        await new Promise((resolve, reject) => { 
            img.onload = resolve; 
            img.onerror = reject;
            img.src = `data:image/jpeg;base64,${processedBase64}`; 
        });
        const textDetector = new (window as any).TextDetector();
        const detectedTexts = await textDetector.detect(img);
        const rawText = detectedTexts.map((t: any) => t.rawValue).join('\n');
        return { text: rawText, normalizedText: normalizeOcrText(rawText) };
    } catch (error) {
        console.error("OCR failed:", error);
        return { text: '', normalizedText: '' };
    }
}

async function extractInfoWithAI(base64Image: string, ocrText: string): Promise<AIResult> {
    try {
        console.log('🔵 Calling Cloud Function scanMedicineImage...');
        const scanMedicineImageFn = functions.httpsCallable('scanMedicineImage');
        const result = await scanMedicineImageFn({ base64Image, ocrText });
        console.log('✅ AI Result from Cloud Function:', result.data);
        return result.data as AIResult;
    } catch (error) {
        console.error("❌ Cloud Function 'scanMedicineImage' call failed:", error);
        console.error("Error details:", JSON.stringify(error, null, 2));
        // Return a default structure on error to prevent client crashes
        return { name_candidates: [], dosage_candidates: [] };
    }
}


function sortFinalNameCandidates(a: MedicineCatalogItem, b: MedicineCatalogItem): number {
    const confidenceA = a.confidence ?? 0;
    const confidenceB = b.confidence ?? 0;
    if (confidenceA !== confidenceB) return confidenceB - confidenceA;

    const tierOrder: { [key: string]: number } = { root: 0, brand: 1, variant: 2, recent: 3 };
    const tierA = tierOrder[a.tier || 'variant'] ?? 99;
    const tierB = tierOrder[b.tier || 'variant'] ?? 99;
    if (tierA !== tierB) return tierA - tierB;
    return (a.rank ?? 999) - (b.rank ?? 999);
}

export async function processScannedInfo(base64Image: string, setProgress: (msg: string) => void): Promise<ScanResult> {
    console.log('🔷 Starting scan process...');
    setProgress('Reading text from label...');
    const ocrResult = await performOcr(base64Image);
    
    console.log('📄 OCR Result:', ocrResult);
    
    if (!ocrResult.text.trim()) {
        console.log('⚠️ No OCR text found');
        setProgress('No text found. Analyzing image directly...');
    } else {
        console.log('✅ OCR found text:', ocrResult.text.substring(0, 100));
        setProgress('Text found. Identifying medicine name...');
    }
    
    const aiResult = await extractInfoWithAI(base64Image, ocrResult.text);
    
    console.log('🤖 AI Result before processing:', aiResult);
    console.log('  - Name candidates:', aiResult.name_candidates?.length || 0);
    console.log('  - Dosage candidates:', aiResult.dosage_candidates?.length || 0);
    
    const finalNameCandidates: MedicineCatalogItem[] = [];
    const addedNames = new Set<string>();

    // Process AI name candidates and enrich them with local catalog data
    for (const aiCand of aiResult.name_candidates) {
        const name = aiCand.label;
        if (addedNames.has(name.toLowerCase())) continue;

        const searchResults = await search(name);
        const bestMatch = searchResults[0];

        // Use a Jaro-Winkler score to ensure the local match is very close to the AI's finding
        if (bestMatch && jaroWinkler(bestMatch.name.toLowerCase(), name.toLowerCase()) > 0.9) {
            // Found a good match, enrich it with AI confidence
            finalNameCandidates.push({
                ...bestMatch,
                confidence: aiCand.confidence,
            });
            addedNames.add(bestMatch.name.toLowerCase());
        } else {
            // No good match found, treat it as a custom entry suggested by the AI
            finalNameCandidates.push({
                id: `custom-ai-${name}`,
                name: `Use "${name}"`,
                synonyms: [],
                isCustomEntry: true,
                originalQuery: name,
                confidence: aiCand.confidence,
                tier: 'recent'
            });
            addedNames.add(name.toLowerCase());
        }
    }

    // Fallback if AI finds no names but OCR finds some text
    if (finalNameCandidates.length === 0 && ocrResult.normalizedText) {
        const ocrWords = ocrResult.normalizedText.split(' ').filter(w => w.length > 3).sort((a,b) => b.length - a.length);
        if (ocrWords.length > 0) {
            const bestGuess = ocrWords[0];
            finalNameCandidates.push({
                id: 'custom-ocr-guess', name: `Use "${bestGuess}"`,
                synonyms: [], isCustomEntry: true, originalQuery: bestGuess, tier: 'recent'
            });
        }
    }
    
    const finalDosageCandidates = aiResult.dosage_candidates
        .sort((a,b) => b.confidence - a.confidence)
        .slice(0, 5);
        
    return {
        nameCandidates: finalNameCandidates.sort(sortFinalNameCandidates).slice(0, 5),
        dosageCandidates: finalDosageCandidates,
    };
}