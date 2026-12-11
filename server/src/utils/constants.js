export const HARAMAYA_DEPARTMENTS = [
  'Software Engineering',
  'Computer Science',
  'Information Technology',
  'Information Systems',
  'Information Science',
  'Electrical & Computer Engineering',
  'Civil Engineering',
  'Mechanical Engineering',
  'Agricultural Engineering',
  'Natural Resource & Environmental Engineering',
  'Medicine',
  'Nursing & Midwifery',
  'Pharmacy',
  'Public Health',
  'Veterinary Medicine',
  'Animal & Range Sciences',
  'Plant Sciences',
  'Agricultural Economics',
  'Accounting & Finance',
  'Management',
  'Economics',
  'Law',
  'Biology',
  'Chemistry',
  'Physics',
  'Mathematics',
  'Statistics',
  'English Language & Literature',
  'Administration & Support Staff',
];

export const COMPUTER_BRANDS = [
  'Dell',
  'HP',
  'Lenovo',
  'Apple',
  'Asus',
  'Acer',
  'MSI',
  'Toshiba',
  'Microsoft',
  'Samsung',
  'Huawei',
  'Other',
];

export const REGISTRATION_STATUSES = ['pending', 'approved', 'rejected', 'suspended', 'deactivated'];

export const STATUS_LABELS = {
  pending: 'Pending Verification',
  approved: 'Approved',
  rejected: 'Rejected',
  suspended: 'Suspended',
  deactivated: 'Deactivated',
};

export function normalizeUniversityId(value = '') {
  return String(value).trim().toUpperCase();
}

export function normalizeSerialNumber(value = '') {
  return String(value).trim().toUpperCase().replace(/\s+/g, '');
}
