// Static specialty picklist for the "Add Doctor" form's specialty field.
// This is UI configuration (dropdown choices), not hospital operational
// data — real department records (with real doctor/bed/occupancy counts)
// come from the backend via listHospitalDepartments() in api/hospital.js.
export const MEDICAL_SPECIALTIES = [
  'General Medicine',
  'Cardiology',
  'Orthopedics',
  'Dermatology',
  'Obstetrics & Gynecology',
  'Pediatrics',
  'Neurology',
  'Medical Oncology',
  'ENT',
  'Ophthalmology',
  'Psychiatry',
  'Gastroenterology',
  'Pulmonology',
  'Urology',
  'General Surgery',
  'Anesthesiology',
  'Radiology',
  'Emergency Medicine',
];
