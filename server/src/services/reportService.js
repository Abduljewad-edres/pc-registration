import ExcelJS from 'exceljs';
import { PCRegistration } from '../models/PCRegistration.js';
import { STATUS_LABELS } from '../utils/constants.js';

export function buildReportFilter({ department, status, dateFrom, dateTo }) {
  const filter = {};
  if (department && department !== 'all') {
    filter.department = department;
  }
  if (status && status !== 'all') {
    filter.registrationStatus = status;
  }
  if (dateFrom || dateTo) {
    filter.registeredAt = {};
    if (dateFrom) {
      filter.registeredAt.$gte = new Date(dateFrom);
    }
    if (dateTo) {
      const end = new Date(dateTo);
      end.setHours(23, 59, 59, 999);
      filter.registeredAt.$lte = end;
    }
  }
  return filter;
}

export async function generateReportData(query = {}) {
  const filter = buildReportFilter(query);

  const [records, statusAggregation, departmentAggregation, typeAggregation] = await Promise.all([
    PCRegistration.find(filter)
      .sort({ registeredAt: -1 })
      .populate('registeredBy', 'fullName universityId role')
      .populate('approvedBy', 'fullName universityId')
      .lean(),
    PCRegistration.aggregate([
      { $match: filter },
      { $group: { _id: '$registrationStatus', count: { $sum: 1 } } },
    ]),
    PCRegistration.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$department',
          total: { $sum: 1 },
          approved: {
            $sum: { $cond: [{ $eq: ['$registrationStatus', 'approved'] }, 1, 0] },
          },
          pending: {
            $sum: { $cond: [{ $eq: ['$registrationStatus', 'pending'] }, 1, 0] },
          },
          rejected: {
            $sum: { $cond: [{ $eq: ['$registrationStatus', 'rejected'] }, 1, 0] },
          },
          suspended: {
            $sum: { $cond: [{ $eq: ['$registrationStatus', 'suspended'] }, 1, 0] },
          },
          deactivated: {
            $sum: { $cond: [{ $eq: ['$registrationStatus', 'deactivated'] }, 1, 0] },
          },
        },
      },
      { $sort: { total: -1, _id: 1 } },
    ]),
    PCRegistration.aggregate([
      { $match: filter },
      { $group: { _id: '$computerType', count: { $sum: 1 } } },
    ]),
  ]);

  const statusCounts = {
    pending: 0,
    approved: 0,
    rejected: 0,
    suspended: 0,
    deactivated: 0,
  };
  for (const row of statusAggregation) {
    if (row._id in statusCounts) {
      statusCounts[row._id] = row.count;
    }
  }

  const typeCounts = { Laptop: 0, Desktop: 0 };
  for (const row of typeAggregation) {
    if (row._id in typeCounts) {
      typeCounts[row._id] = row.count;
    }
  }

  return {
    summary: {
      total: records.length,
      ...statusCounts,
      laptops: typeCounts.Laptop,
      desktops: typeCounts.Desktop,
    },
    departmentStats: departmentAggregation.map((d) => ({
      department: d._id,
      total: d.total,
      approved: d.approved,
      pending: d.pending,
      rejected: d.rejected,
      suspended: d.suspended,
      deactivated: d.deactivated,
    })),
    records,
  };
}

function escapeCsvCell(value) {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateCsvBuffer(records) {
  const headers = [
    'Registration ID',
    'Owner Full Name',
    'University ID',
    'Phone Number',
    'Department',
    'Computer Type',
    'Brand',
    'Model',
    'Serial Number',
    'Status',
    'Registered At',
    'Approved At',
    'Rejection / Status Reason',
  ];

  const rows = records.map((r) => [
    r.registrationId,
    r.fullName,
    r.universityId,
    r.phoneNumber,
    r.department,
    r.computerType,
    r.brand,
    r.model,
    r.serialNumber,
    STATUS_LABELS[r.registrationStatus] || r.registrationStatus,
    r.registeredAt ? new Date(r.registeredAt).toISOString() : '',
    r.approvedAt ? new Date(r.approvedAt).toISOString() : '',
    r.rejectionReason || r.statusReason || '',
  ]);

  const csvLines = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(','));
  // Add UTF-8 BOM for seamless Excel CSV import
  return Buffer.from(`\uFEFF${csvLines.join('\r\n')}`, 'utf8');
}

export async function generateExcelBuffer({ records, summary, departmentStats }) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'HU-PCReg';
  workbook.created = new Date();

  const recordsSheet = workbook.addWorksheet('PC Registrations');
  recordsSheet.columns = [
    { header: 'Registration ID', key: 'registrationId', width: 22 },
    { header: 'Owner Full Name', key: 'fullName', width: 24 },
    { header: 'University ID', key: 'universityId', width: 20 },
    { header: 'Phone Number', key: 'phoneNumber', width: 18 },
    { header: 'Department', key: 'department', width: 28 },
    { header: 'Computer Type', key: 'computerType', width: 15 },
    { header: 'Brand', key: 'brand', width: 14 },
    { header: 'Model', key: 'model', width: 24 },
    { header: 'Serial Number', key: 'serialNumber', width: 20 },
    { header: 'Status', key: 'status', width: 20 },
    { header: 'Registered Date', key: 'registeredAt', width: 22 },
    { header: 'Approved Date', key: 'approvedAt', width: 22 },
  ];

  const headerRow = recordsSheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0F5132' },
  };
  headerRow.alignment = { vertical: 'middle', horizontal: 'left' };
  headerRow.height = 24;

  for (const r of records) {
    recordsSheet.addRow({
      registrationId: r.registrationId,
      fullName: r.fullName,
      universityId: r.universityId,
      phoneNumber: r.phoneNumber,
      department: r.department,
      computerType: r.computerType,
      brand: r.brand,
      model: r.model,
      serialNumber: r.serialNumber,
      status: STATUS_LABELS[r.registrationStatus] || r.registrationStatus,
      registeredAt: r.registeredAt ? new Date(r.registeredAt).toISOString().slice(0, 19).replace('T', ' ') : '',
      approvedAt: r.approvedAt ? new Date(r.approvedAt).toISOString().slice(0, 19).replace('T', ' ') : '',
    });
  }

  const summarySheet = workbook.addWorksheet('Department Summary');
  summarySheet.addRow(['HU-PCReg — Haramaya University Personal Computer Registration Report']);
  summarySheet.getRow(1).font = { bold: true, size: 13, color: { argb: 'FF0F5132' } };
  summarySheet.addRow([`Generated At: ${new Date().toISOString()}`]);
  summarySheet.addRow([]);
  summarySheet.addRow(['Overall Summary', 'Count']);
  summarySheet.getRow(4).font = { bold: true };
  summarySheet.addRow(['Total Registered Computers', summary.total]);
  summarySheet.addRow(['Approved', summary.approved]);
  summarySheet.addRow(['Pending Verification', summary.pending]);
  summarySheet.addRow(['Rejected', summary.rejected]);
  summarySheet.addRow(['Suspended', summary.suspended]);
  summarySheet.addRow(['Deactivated', summary.deactivated]);
  summarySheet.addRow([]);
  summarySheet.addRow(['Department', 'Total', 'Approved', 'Pending', 'Rejected', 'Suspended', 'Deactivated']);
  const deptHeaderRow = summarySheet.lastRow;
  deptHeaderRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  deptHeaderRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0F5132' },
  };

  for (const dept of departmentStats) {
    summarySheet.addRow([
      dept.department,
      dept.total,
      dept.approved,
      dept.pending,
      dept.rejected,
      dept.suspended,
      dept.deactivated,
    ]);
  }
  summarySheet.columns = [
    { width: 34 },
    { width: 12 },
    { width: 12 },
    { width: 12 },
    { width: 12 },
    { width: 12 },
    { width: 14 },
  ];

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
