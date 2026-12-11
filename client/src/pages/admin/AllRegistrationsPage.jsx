import { PlusCircle, Printer, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LoadingSpinner } from '../../components/LoadingSpinner.jsx';
import { OwnerPhotoAvatar } from '../../components/OwnerPhotoAvatar.jsx';
import { Pagination } from '../../components/Pagination.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { useToast } from '../../hooks/useToast.js';
import { apiRequest } from '../../services/api.js';
import { COMPUTER_BRANDS, HARAMAYA_DEPARTMENTS, formatDate } from '../../utils/constants.js';

export function AllRegistrationsPage() {
  const { showToast } = useToast();
  const [registrations, setRegistrations] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    search: '',
    status: 'all',
    department: 'all',
    brand: 'all',
    computerType: 'all',
    dateFrom: '',
    dateTo: '',
  });

  const buildQuery = useCallback(
    (page = 1) => {
      const params = new URLSearchParams({ page: String(page), limit: '10' });
      if (filters.search.trim()) params.set('search', filters.search.trim());
      if (filters.status !== 'all') params.set('status', filters.status);
      if (filters.department !== 'all') params.set('department', filters.department);
      if (filters.brand !== 'all') params.set('brand', filters.brand);
      if (filters.computerType !== 'all') params.set('computerType', filters.computerType);
      if (filters.dateFrom) params.set('dateFrom', filters.dateFrom);
      if (filters.dateTo) params.set('dateTo', filters.dateTo);
      return params.toString();
    },
    [filters]
  );

  const fetchRecords = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const res = await apiRequest(`/admin/registrations?${buildQuery(page)}`);
        setRegistrations(res.registrations || []);
        setPagination(res.pagination);
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        setLoading(false);
      }
    },
    [buildQuery, showToast]
  );

  useEffect(() => {
    let active = true;
    apiRequest(`/admin/registrations?${buildQuery(1)}`)
      .then((res) => {
        if (active) {
          setRegistrations(res.registrations || []);
          setPagination(res.pagination);
        }
      })
      .catch((err) => {
        if (active) showToast(err.message, 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [buildQuery, showToast]);

  const clearFilters = () => {
    setFilters({
      search: '',
      status: 'all',
      department: 'all',
      brand: 'all',
      computerType: 'all',
      dateFrom: '',
      dateTo: '',
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">All PC Registrations</h1>
          <p className="page-desc">Filter, inspect, edit, and manage all personal computer records.</p>
        </div>
        <Link to="/admin/register-pc" className="btn btn-primary">
          <PlusCircle size={16} /> Register PC for User
        </Link>
      </div>

      <div className="card">
        <div className="form-grid" style={{ marginBottom: 16 }}>
          <div className="form-group full" style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: 36 }}
              placeholder="Search Registration ID, University ID, Owner Name, Serial Number, Model..."
              value={filters.search}
              onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={filters.status}
              onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending Verification</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="suspended">Suspended</option>
              <option value="deactivated">Deactivated</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Department</label>
            <select
              className="form-select"
              value={filters.department}
              onChange={(e) => setFilters((p) => ({ ...p, department: e.target.value }))}
            >
              <option value="all">All Departments</option>
              {HARAMAYA_DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Computer Type</label>
            <select
              className="form-select"
              value={filters.computerType}
              onChange={(e) => setFilters((p) => ({ ...p, computerType: e.target.value }))}
            >
              <option value="all">All Types</option>
              <option value="Laptop">Laptop</option>
              <option value="Desktop">Desktop</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Brand</label>
            <select
              className="form-select"
              value={filters.brand}
              onChange={(e) => setFilters((p) => ({ ...p, brand: e.target.value }))}
            >
              <option value="all">All Brands</option>
              {COMPUTER_BRANDS.filter((b) => b !== 'Other').map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Registered From</label>
            <input
              type="date"
              className="form-input"
              value={filters.dateFrom}
              onChange={(e) => setFilters((p) => ({ ...p, dateFrom: e.target.value }))}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Registered To</label>
            <input
              type="date"
              className="form-input"
              value={filters.dateTo}
              onChange={(e) => setFilters((p) => ({ ...p, dateTo: e.target.value }))}
            />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={clearFilters}>
            Reset Filters
          </button>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading registrations..." />
        ) : registrations.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--text-muted)' }}>
            No registration records match the selected criteria.
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Registration ID</th>
                    <th>Owner</th>
                    <th>Department</th>
                    <th>Computer</th>
                    <th>Serial Number</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {registrations.map((reg) => (
                    <tr key={reg._id}>
                      <td className="mono" style={{ fontWeight: 700, color: 'var(--hu-green)' }}>
                        {reg.registrationId}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <OwnerPhotoAvatar photo={reg.ownerPhoto} name={reg.fullName} size={36} />
                          <div>
                            <div style={{ fontWeight: 600 }}>{reg.fullName}</div>
                            <div className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>{reg.universityId}</div>
                          </div>
                        </div>
                      </td>
                      <td>{reg.department}</td>
                      <td>
                        <div>{reg.brand} {reg.model}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{reg.computerType}</div>
                      </td>
                      <td className="mono">{reg.serialNumber}</td>
                      <td>{formatDate(reg.registeredAt)}</td>
                      <td><StatusBadge status={reg.registrationStatus} /></td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <Link to={`/admin/registrations/${reg._id}`} className="btn btn-secondary btn-sm">
                            Manage
                          </Link>
                          {reg.registrationStatus === 'approved' && (
                            <Link to={`/admin/registrations/${reg._id}/certificate`} className="btn btn-primary btn-sm">
                              <Printer size={14} />
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              onPageChange={fetchRecords}
            />
          </>
        )}
      </div>
    </div>
  );
}
