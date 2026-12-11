import { STATUS_META } from '../utils/constants.js';

export function StatusBadge({ status }) {
  const meta = STATUS_META[status] || {
    label: status || 'Unknown',
    badgeClass: 'badge-deactivated',
  };

  return <span className={`badge ${meta.badgeClass}`}>{meta.label}</span>;
}
