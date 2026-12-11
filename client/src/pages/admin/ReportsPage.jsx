import { Download, FileSpreadsheet } from 'lucide-react';
import { useEffect, useState } from 'react';
import { LoadingSpinner } from '../../components/LoadingSpinner.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { useToast } from '../../hooks/useToast.js';
import { apiRequest, downloadReportFile } from '../../services/api.js';
import { HARAMAYA_DEPARTMENTS, formatDate } from '../../utils/constants.js';

export function ReportsPage() {
  const { showToast } = useToast();
  const [filters, setFilters] = useState({
    department: 'all',
    status: 'all',
    dateFrom: '',
    dateTo: '',
  });
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState('');

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (filters.department !== 'all') params.set('department', filters.department);
    if (filters.status !== 'all') params.set('status', filters.status);
    if (filters.dateFrom) params.set('dateFrom', filters.dateFrom);
    if (filters.dateTo) params.set('dateTo', filters.dateTo);

    apiRequest(`/admin/reports?${params.toString()}`)
      .then((res) => {
        if (active) setReport(res);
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
  }, [filters, showToast]);

  const handleExport = async (format) => {
    setExporting(format);
    try {
      const params = { format };
      if (filters.department !== 'all') params.department = filters.department;
      if (filters.status !== 'all') params.status = filters.status;
      if (filters.dateFrom) params.dateFrom = filters.dateFrom;
      if (filters.dateTo) params.dateTo = filters.dateTo;

      const stamp = new Date().toISOString().slice(0, 10);
      await downloadReportFile(params, `hu-pcreg-report-${stamp}.${format}`);
      showToast(`Exported ${format.toUpperCase()} report successfully.`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setExporting('');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Registration Reports &amp; Data Export</h1>
          <p className="page-desc">
            Filter university registration statistics and export official records to CSV or Excel (.xlsx).
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={Boolean(exporting)}
            onClick={() => handleExport('csv')}
          >
            <Download size={16} />
            {exporting === 'csv' ? 'Exporting CSV...' : 'Export CSV'}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={Boolean(exporting)}
            onClick={() => handleExport('xlsx')}
          >
            <FileSpreadsheet size={16} />
            {exporting === 'xlsx' ? 'Exporting Excel...' : 'Export Excel (.xlsx)'}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="form-grid">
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
            <label className="form-label">Registration Status</label>
            <select
              className="form-select"
              value={filters.status}
              onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
            >
              <option value="all">All Statuses</option>
              <option value="approved">Approved</option>
              <option value="pending">Pending Verification</option>
              <option value="rejected">Rejected</option>
              <option value="suspended">Suspended</option>
              <option value="deactivated">Deactivated</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Date From</label>
            <input
              type="date"
              className="form-input"
              value={filters.dateFrom}
              onChange={(e) => setFilters((p) => ({ ...p, dateFrom: e.target.value }))}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Date To</label>
            <input
              type="date"
              className="form-input"
              value={filters.dateTo}
              onChange={(e) => setFilters((p) => ({ ...p, dateTo: e.target.value }))}
            />
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Generating report summary..." />
      ) : report && (
        <>
          <div className="kpi-grid">
            <div className="kpi-card">
              <div>
                <div className="kpi-label">Matching Records</div>
                <div className="kpi-value">{report.summary.total}</div>
              </div>
            </div>
            <div className="kpi-card">
              <div>
                <div className="kpi-label">Approved</div>
                <div className="kpi-value">{report.summary.approved}</div>
              </div>
            </div>
            <div className="kpi-card">
              <div>
                <div className="kpi-label">Pending</div>
                <div className="kpi-value">{report.summary.pending}</div>
              </div>
            </div>
            <div className="kpi-card">
              <div>
                <div className="kpi-label">Laptops / Desktops</div>
                <div className="kpi-value" style={{ fontSize: 22 }}>
                  {report.summary.laptops} / {report.summary.desktops}
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <h2 className="card-title" style={{ marginBottom: 14 }}>Department Breakdown</h2>
            {report.departmentStats.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>No data for the selected filters.</p>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Department</th>
                      <th>Total</th>
                      <th>Approved</th>
                      <th>Pending</th>
                      <th>Rejected</th>
                      <th>Suspended</th>
                      <th>Deactivated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.departmentStats.map((d) => (
                      <tr key={d.department}>
                        <td style={{ fontWeight: 600 }}>{d.department}</td>
                        <td><strong>{d.total}</strong></td>
                        <td>{d.approved}</td>
                        <td>{d.pending}</td>
                        <td>{d.rejected}</td>
                        <td>{d.suspended}</td>
                        <td>{d.deactivated}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card">
            <h2 className="card-title" style={{ marginBottom: 14 }}>
              Filtered Records Preview ({report.records.length})
            </h2>
            {report.records.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>No matching registration records.</p>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Registration ID</th>
                      <th>Owner</th>
                      <th>University ID</th>
                      <th>Department</th>
                      <th>Device</th>
                      <th>Serial Number</th>
                      <th>Status</th>
                      <th>Registered Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.records.slice(0, 50).map((r) => (
                      <tr key={r._id}>
                        <td className="mono" style={{ fontWeight: 700, color: 'var(--hu-green)' }}>{r.registrationId}</td>
                        <td>{r.fullName}</td>
                        <td className="mono">{r.universityId}</td>
                        <td>{r.department}</td>
                        <td>{r.brand} {r.model} ({r.computerType})</td>
                        <td className="mono">{r.serialNumber}</td>
                        <td><StatusBadge status={r.registrationStatus} /></td>
                        <td>{formatDate(r.registeredAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
