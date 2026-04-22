// Seed data for conditions_map. Priority is global; first match wins.
// Lower priority → surfaces higher in the feed and earlier in the email digest.
export type ConditionSeed = {
  conditionPattern: string;
  therapeuticArea: string;
  priority: number;
};

export const CONDITIONS_MAP_SEED: readonly ConditionSeed[] = [
  { conditionPattern: "car-t", therapeuticArea: "cell_gene", priority: 1 },
  { conditionPattern: "car t", therapeuticArea: "cell_gene", priority: 1 },
  { conditionPattern: "cell therapy", therapeuticArea: "cell_gene", priority: 1 },
  { conditionPattern: "gene therapy", therapeuticArea: "cell_gene", priority: 1 },
  { conditionPattern: "aav", therapeuticArea: "cell_gene", priority: 1 },
  { conditionPattern: "crispr", therapeuticArea: "cell_gene", priority: 1 },

  { conditionPattern: "rare disease", therapeuticArea: "rare", priority: 2 },
  { conditionPattern: "orphan", therapeuticArea: "rare", priority: 2 },
  { conditionPattern: "ultra-rare", therapeuticArea: "rare", priority: 2 },
  { conditionPattern: "pompe", therapeuticArea: "rare", priority: 2 },
  { conditionPattern: "fabry", therapeuticArea: "rare", priority: 2 },
  { conditionPattern: "gaucher", therapeuticArea: "rare", priority: 2 },
  { conditionPattern: "duchenne", therapeuticArea: "rare", priority: 2 },
  { conditionPattern: "sma", therapeuticArea: "rare", priority: 2 },
  { conditionPattern: "huntington", therapeuticArea: "rare", priority: 2 },

  { conditionPattern: "breast", therapeuticArea: "oncology", priority: 3 },
  { conditionPattern: "lung", therapeuticArea: "oncology", priority: 3 },
  { conditionPattern: "prostate", therapeuticArea: "oncology", priority: 3 },
  { conditionPattern: "colorectal", therapeuticArea: "oncology", priority: 3 },
  { conditionPattern: "pancreatic", therapeuticArea: "oncology", priority: 3 },
  { conditionPattern: "melanoma", therapeuticArea: "oncology", priority: 3 },
  { conditionPattern: "leukemia", therapeuticArea: "oncology", priority: 3 },
  { conditionPattern: "lymphoma", therapeuticArea: "oncology", priority: 3 },
  { conditionPattern: "myeloma", therapeuticArea: "oncology", priority: 3 },
  { conditionPattern: "sarcoma", therapeuticArea: "oncology", priority: 3 },
  { conditionPattern: "glioma", therapeuticArea: "oncology", priority: 3 },
  { conditionPattern: "carcinoma", therapeuticArea: "oncology", priority: 3 },
  { conditionPattern: "tumor", therapeuticArea: "oncology", priority: 3 },
  { conditionPattern: "oncology", therapeuticArea: "oncology", priority: 3 },
  { conditionPattern: "cancer", therapeuticArea: "oncology", priority: 3 },
  { conditionPattern: "neoplasm", therapeuticArea: "oncology", priority: 3 },

  { conditionPattern: "mash", therapeuticArea: "metabolic", priority: 4 },
  { conditionPattern: "nash", therapeuticArea: "metabolic", priority: 4 },
  { conditionPattern: "obesity", therapeuticArea: "metabolic", priority: 4 },
  { conditionPattern: "glp-1", therapeuticArea: "metabolic", priority: 4 },
  { conditionPattern: "type 2 diabetes", therapeuticArea: "metabolic", priority: 4 },
  { conditionPattern: "metabolic", therapeuticArea: "metabolic", priority: 4 },

  { conditionPattern: "alzheimer", therapeuticArea: "neuro_psych", priority: 5 },
  { conditionPattern: "parkinson", therapeuticArea: "neuro_psych", priority: 5 },
  { conditionPattern: "als", therapeuticArea: "neuro_psych", priority: 5 },
  { conditionPattern: "multiple sclerosis", therapeuticArea: "neuro_psych", priority: 5 },
  { conditionPattern: "epilepsy", therapeuticArea: "neuro_psych", priority: 5 },
  { conditionPattern: "schizophrenia", therapeuticArea: "neuro_psych", priority: 5 },
  { conditionPattern: "depression", therapeuticArea: "neuro_psych", priority: 5 },
  { conditionPattern: "bipolar", therapeuticArea: "neuro_psych", priority: 5 },
  { conditionPattern: "psychiatric", therapeuticArea: "neuro_psych", priority: 5 },
  { conditionPattern: "neuro", therapeuticArea: "neuro_psych", priority: 5 },

  { conditionPattern: "lupus", therapeuticArea: "immuno", priority: 6 },
  { conditionPattern: "crohn", therapeuticArea: "immuno", priority: 6 },
  { conditionPattern: "ulcerative colitis", therapeuticArea: "immuno", priority: 6 },
  { conditionPattern: "rheumatoid", therapeuticArea: "immuno", priority: 6 },
  { conditionPattern: "psoriasis", therapeuticArea: "immuno", priority: 6 },
  { conditionPattern: "atopic dermatitis", therapeuticArea: "immuno", priority: 6 },
  { conditionPattern: "immunology", therapeuticArea: "immuno", priority: 6 },

  { conditionPattern: "heart failure", therapeuticArea: "cardio", priority: 7 },
  { conditionPattern: "atrial fibrillation", therapeuticArea: "cardio", priority: 7 },
  { conditionPattern: "hypertension", therapeuticArea: "cardio", priority: 7 },
  { conditionPattern: "cardio", therapeuticArea: "cardio", priority: 7 },

  { conditionPattern: "ckd", therapeuticArea: "nephro", priority: 8 },
  { conditionPattern: "kidney", therapeuticArea: "nephro", priority: 8 },
  { conditionPattern: "renal", therapeuticArea: "nephro", priority: 8 },
  { conditionPattern: "nephro", therapeuticArea: "nephro", priority: 8 },

  { conditionPattern: "endocrine", therapeuticArea: "endo", priority: 9 },
  { conditionPattern: "thyroid", therapeuticArea: "endo", priority: 9 },
  { conditionPattern: "adrenal", therapeuticArea: "endo", priority: 9 },

  { conditionPattern: "ophthalm", therapeuticArea: "ophtho", priority: 10 },
  { conditionPattern: "retina", therapeuticArea: "ophtho", priority: 10 },
  { conditionPattern: "macular", therapeuticArea: "ophtho", priority: 10 },
  { conditionPattern: "geographic atrophy", therapeuticArea: "ophtho", priority: 10 },

  { conditionPattern: "dermatitis", therapeuticArea: "derm", priority: 11 },
  { conditionPattern: "dermatology", therapeuticArea: "derm", priority: 11 },
  { conditionPattern: "skin", therapeuticArea: "derm", priority: 11 },

  { conditionPattern: "infection", therapeuticArea: "infectious", priority: 12 },
  { conditionPattern: "viral", therapeuticArea: "infectious", priority: 12 },
  { conditionPattern: "bacterial", therapeuticArea: "infectious", priority: 12 },
  { conditionPattern: "hiv", therapeuticArea: "infectious", priority: 12 },
  { conditionPattern: "hepatitis", therapeuticArea: "infectious", priority: 12 },
];

export const DEFAULT_TA = "other";
export const DEFAULT_TA_PRIORITY = 99;

// Ordered list of therapeutic areas by priority (for UI and digest sort).
export const THERAPEUTIC_AREAS: Array<{ id: string; label: string; priority: number }> = [
  { id: "cell_gene", label: "Cell & Gene", priority: 1 },
  { id: "rare", label: "Rare Disease", priority: 2 },
  { id: "oncology", label: "Oncology", priority: 3 },
  { id: "metabolic", label: "Metabolic", priority: 4 },
  { id: "neuro_psych", label: "Neuro / Psych", priority: 5 },
  { id: "immuno", label: "Immunology", priority: 6 },
  { id: "cardio", label: "Cardiovascular", priority: 7 },
  { id: "nephro", label: "Nephrology", priority: 8 },
  { id: "endo", label: "Endocrine", priority: 9 },
  { id: "ophtho", label: "Ophthalmology", priority: 10 },
  { id: "derm", label: "Dermatology", priority: 11 },
  { id: "infectious", label: "Infectious Disease", priority: 12 },
  { id: "other", label: "Other", priority: 99 },
];
