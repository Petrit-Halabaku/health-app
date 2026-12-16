export const API_CAUSE_MAPPING = {
  'all_cause': 'All Causes',
  'natural_cause': 'Natural Causes',
  'septicemia': 'Septicemia',
  'malignant_neoplasms': 'Malignant Neoplasms',
  'diabetes_mellitus': 'Diabetes Mellitus',
  'alzheimer_disease': "Alzheimer's Disease",
  'influenza_and_pneumonia': 'Influenza and Pneumonia',
  'chronic_lower_respiratory': 'Chronic Lower Respiratory',
  'other_diseases_of_respiratory': 'Other Respiratory Diseases',
  'nephritis_nephrotic_syndrom': 'Nephritis',
  'symptoms_signs_and_abnormal': 'Abnormal Symptoms and Signs',
  'diseases_of_heart': 'Heart Diseases',
  'cerebrovascular_diseases': 'Cerebrovascular Diseases',
  'accidents_unintentional': 'Accidents (Unintentional)',
  'motor_vehicle_accidents': 'Motor Vehicle Accidents',
  'intentional_self_harm_suicide': 'Intentional Self-harm (Suicide)',
  'assault_homicide': 'Assault (Homicide)',
  'drug_overdose': 'Drug Overdose'
};

export const CAUSES_OF_DEATH = Object.values(API_CAUSE_MAPPING);

// CDC bxq8-mugm contains monthly counts for these six years.
export const AVAILABLE_YEARS = ['2014', '2015', '2016', '2017', '2018', '2019'];
export const PERIOD = `${AVAILABLE_YEARS[0]}–${AVAILABLE_YEARS[AVAILABLE_YEARS.length - 1]}`;
