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

export const STATUS_META = {
  pending: { label: 'Pending Verification', badgeClass: 'badge-pending' },
  approved: { label: 'Approved', badgeClass: 'badge-approved' },
  rejected: { label: 'Rejected', badgeClass: 'badge-rejected' },
  suspended: { label: 'Suspended', badgeClass: 'badge-suspended' },
  deactivated: { label: 'Deactivated', badgeClass: 'badge-deactivated' },
};

export function formatDate(value, withTime = false) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}
