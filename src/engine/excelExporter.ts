import ExcelJS from 'exceljs';
import * as XLSX from 'xlsx';
import {
  AuditCategory,
  AuditConfig,
  AuditIssue,
  AuditReport,
  SeverityGroup,
} from '../types/bhyt';
import { CATEGORY_LABELS } from './auditEngine';

const REPORT_COLUMNS = [
  { header: 'STT', key: 'STT', width: 7 },
  { header: 'MUC_DO', key: 'MUC_DO', width: 22 },
  { header: 'HO_TEN', key: 'HO_TEN', width: 28 },
  { header: 'NGAY_RA', key: 'NGAY_RA', width: 34 },
  { header: 'NGUON_DU_LIEU', key: 'NGUON_DU_LIEU', width: 22 },
  { header: 'MA_LK', key: 'MA_LK', width: 18 },
  { header: 'MA_BN', key: 'MA_BN', width: 15 },
  { header: 'MA_KHOA', key: 'MA_KHOA', width: 14 },
  { header: 'MA_GIUONG', key: 'MA_GIUONG', width: 14 },
  { header: 'LOAI_LOI', key: 'LOAI_LOI', width: 30 },
  { header: 'NOI_DUNG_LOI', key: 'NOI_DUNG_LOI', width: 48 },
  { header: 'TRUNG_NHUNG_GI', key: 'TRUNG_NHUNG_GI', width: 38 },
  { header: 'CHO_NAO', key: 'CHO_NAO', width: 42 },
  { header: 'TEN_DICH_VU', key: 'TEN_DICH_VU', width: 34 },
  { header: 'MA_DICH_VU', key: 'MA_DICH_VU', width: 16 },
  { header: 'MA_MAY', key: 'MA_MAY', width: 16 },
  { header: 'MA_MAY_3176', key: 'MA_MAY_3176', width: 16 },
  { header: 'MA_BAC_SI', key: 'MA_BAC_SI', width: 16 },
  { header: 'NGUOI_THUC_HIEN', key: 'NGUOI_THUC_HIEN', width: 22 },
  { header: 'TEN_VAT_TU', key: 'TEN_VAT_TU', width: 24 },
  { header: 'NGAY_VAO', key: 'NGAY_VAO', width: 20 },
  { header: 'NGAY_YL', key: 'NGAY_YL', width: 20 },
  { header: 'NGAY_TH_YL', key: 'NGAY_TH_YL', width: 20 },
  { header: 'NGAY_KQ', key: 'NGAY_KQ', width: 20 },
  { header: 'GIA_TRI_THUC_TE', key: 'GIA_TRI_THUC_TE', width: 36 },
  { header: 'DIEU_KIEN_KIEM_TRA', key: 'DIEU_KIEN_KIEM_TRA', width: 34 },
  { header: 'DONG_XML1', key: 'DONG_XML1', width: 14 },
  { header: 'DONG_XML2', key: 'DONG_XML2', width: 14 },
  { header: 'DONG_XML3', key: 'DONG_XML3', width: 16 },
];

const LOAI_LOI_COL_IDX = REPORT_COLUMNS.findIndex((c) => c.key === 'LOAI_LOI');
const MUC_DO_COL_IDX = REPORT_COLUMNS.findIndex((c) => c.key === 'MUC_DO');

function getSeverityStyle(severity: SeverityGroup): {
  fill: string;
  fontColor: string;
} {
  switch (severity) {
    case 'NHOM_1_LOI':
      return { fill: 'FFFEE2E2', fontColor: 'FF991B1B' };
    case 'NHOM_2_CANH_BAO':
      return { fill: 'FFFEF3C7', fontColor: 'FF92400E' };
    case 'NHOM_3_THIEU_DU_LIEU':
      return { fill: 'FFF1F5F9', fontColor: 'FF334155' };
    case 'NHOM_4_HOP_LE':
      return { fill: 'FFDCFCE7', fontColor: 'FF166534' };
  }
}

function populateIssueSheet(
  workbook: ExcelJS.Workbook,
  sheetName: string,
  title: string,
  issues: AuditIssue[]
): void {
  const ws = workbook.addWorksheet(sheetName, {
    views: [{ state: 'frozen', ySplit: 4 }],
  });

  // Title Row
  ws.mergeCells(1, 1, 1, REPORT_COLUMNS.length);
  const titleCell = ws.getCell(1, 1);
  titleCell.value = title;
  titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF0F172A' } };
  titleCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFEFF6FF' },
  };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left' };
  ws.getRow(1).height = 28;

  // Subtitle Row
  ws.mergeCells(2, 1, 2, REPORT_COLUMNS.length);
  const subCell = ws.getCell(2, 1);
  subCell.value = `Tổng số bản ghi trong sheet: ${issues.length.toLocaleString('vi-VN')} | Xuất lúc: ${new Date().toLocaleString('vi-VN')}`;
  subCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF475569' } };
  ws.getRow(2).height = 20;

  ws.getRow(3).height = 8;

  // Header Row (Row 4)
  const headerRow = ws.getRow(4);
  headerRow.height = 26;
  REPORT_COLUMNS.forEach((col, index) => {
    const cell = headerRow.getCell(index + 1);
    cell.value = col.header;
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1D4ED8' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    };
  });

  // Enable AutoFilter on Row 4
  ws.autoFilter = {
    from: { row: 4, column: 1 },
    to: { row: 4 + Math.max(issues.length, 1), column: REPORT_COLUMNS.length },
  };

  // Track max lengths for column auto-fit
  const maxColWidths = REPORT_COLUMNS.map((c) => c.width);

  issues.forEach((iss, idx) => {
    const rowIdx = 5 + idx;
    const row = ws.getRow(rowIdx);
    const sevStyle = getSeverityStyle(iss.severity);

    const groupDetailSuffix =
      iss.groupMembers && iss.groupMembers.length > 0
        ? ` [Nhóm gồm ${iss.groupMembers.length} dòng: ${iss.groupMembers
            .map((m) => {
              const srcLoc =
                m.NGUON_DU_LIEU === 'XML2'
                  ? `XML2:${m.DONG_XML2 || '-'}`
                  : `XML3:${m.DONG_XML3}`;
              const raPart = m.NGAY_RA ? ` - NGAY_RA:${m.NGAY_RA}` : '';
              const itemPart = m.TEN_DICH_VU ? ` - ${m.TEN_DICH_VU}` : '';
              return `${m.HO_TEN} (${m.MA_LK} - ${srcLoc}${itemPart}${raPart})`;
            })
            .join('; ')}]`
        : '';

    const values: (string | number)[] = [
      idx + 1,
      iss.MUC_DO,
      iss.HO_TEN,
      iss.NGAY_RA,
      iss.NGUON_DU_LIEU || 'XML3 (DVKT)',
      iss.MA_LK,
      iss.MA_BN,
      iss.MA_KHOA,
      iss.MA_GIUONG,
      iss.LOAI_LOI,
      `${iss.NOI_DUNG_LOI}${groupDetailSuffix}`,
      iss.TRUNG_NHUNG_GI || '-',
      iss.CHO_NAO || '-',
      iss.TEN_DICH_VU,
      iss.MA_DICH_VU,
      iss.MA_MAY,
      iss.MA_MAY_3176,
      iss.MA_BAC_SI,
      iss.NGUOI_THUC_HIEN,
      iss.TEN_VAT_TU,
      iss.NGAY_VAO,
      iss.NGAY_YL,
      iss.NGAY_TH_YL,
      iss.NGAY_KQ,
      iss.GIA_TRI_THUC_TE,
      iss.DIEU_KIEN_KIEM_TRA,
      iss.DONG_XML1,
      iss.DONG_XML2 || '-',
      iss.DONG_XML3,
    ];

    values.forEach((val, colIdx) => {
      const cell = row.getCell(colIdx + 1);
      cell.value = val;
      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
      cell.alignment = {
        vertical: 'top',
        horizontal: colIdx === 0 ? 'center' : 'left',
        wrapText: true,
      };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      };

      // Highlight severity cell and error type cell
      if (colIdx === MUC_DO_COL_IDX || colIdx === LOAI_LOI_COL_IDX) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: sevStyle.fill },
        };
        cell.font = {
          name: 'Calibri',
          size: 10,
          bold: colIdx === MUC_DO_COL_IDX,
          color: { argb: sevStyle.fontColor },
        };
      }

      const len = String(val).length;
      if (len + 3 > maxColWidths[colIdx]) {
        maxColWidths[colIdx] = Math.min(len + 3, 60);
      }
    });
  });

  // Apply adjusted column widths
  REPORT_COLUMNS.forEach((col, i) => {
    ws.getColumn(i + 1).width = maxColWidths[i];
  });
}

export async function exportAuditReportToExcel(
  report: AuditReport,
  config: AuditConfig,
  xml1FileName?: string,
  xml3FileName?: string,
  xml2FileName?: string
): Promise<void> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Hệ Thống Kiểm Tra Dữ Liệu XML BHYT';
  wb.created = new Date();

  // Sheet 1: TONG_HOP
  const summaryWs = wb.addWorksheet('TONG_HOP', {
    views: [{ state: 'frozen', ySplit: 4 }],
  });
  summaryWs.mergeCells('A1:D1');
  const sTitle = summaryWs.getCell('A1');
  sTitle.value = 'BÁO CÁO TỔNG HỢP KIỂM TRA DỮ LIỆU XML1, XML2 & XML3 BHYT';
  sTitle.font = { name: 'Calibri', size: 15, bold: true, color: { argb: 'FF1E3A8A' } };
  sTitle.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFEFF6FF' },
  };
  summaryWs.getRow(1).height = 30;

  summaryWs.mergeCells('A2:D2');
  summaryWs.getCell('A2').value = `XML1: ${xml1FileName || '-'} | XML2: ${xml2FileName || 'Không tải'} | XML3: ${xml3FileName || '-'} | Kiểm tra lúc: ${report.summary.auditedAt}`;
  summaryWs.getCell('A2').font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF475569' } };

  const headers = ['STT', 'CHỈ TIÊU THỐNG KÊ', 'SỐ LƯỢNG', 'GHI CHÚ NGHIỆP VỤ'];
  const sHeaderRow = summaryWs.getRow(4);
  sHeaderRow.height = 24;
  headers.forEach((h, idx) => {
    const c = sHeaderRow.getCell(idx + 1);
    c.value = h;
    c.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4ED8' } };
    c.alignment = { vertical: 'middle', horizontal: idx === 0 || idx === 2 ? 'center' : 'left' };
  });

  const summaryRows: Array<[number, string, number, string, string?]> = [
    [1, 'Tổng số người bệnh (MA_BN / MA_LK duy nhất XML1)', report.summary.totalPatients, 'Đếm theo hồ sơ XML1'],
    [2, 'Tổng số dòng XML1', report.summary.totalXml1Rows, 'Không tính dòng tiêu đề'],
    [3, 'Tổng số dòng XML2 (Thuốc)', report.summary.totalXml2Rows, 'Đối chiếu trùng y lệnh (MA_BAC_SI + NGAY_YL) với XML1/XML3'],
    [4, 'Tổng số dòng XML3 (Lượt dịch vụ)', report.summary.totalXml3Rows, 'Giữ nguyên từng dòng dịch vụ để truy xuất'],
    [5, 'Tổng số lượt lỗi xác định (Nhóm 1)', report.summary.totalConfirmedErrors, `Trên ${report.summary.uniqueConfirmedErrorRecords.toLocaleString('vi-VN')} bản ghi duy nhất`, 'FFFEE2E2'],
    [6, 'Tổng số lượt cảnh báo (Nhóm 2)', report.summary.totalWarnings, `Trên ${report.summary.uniqueWarningRecords.toLocaleString('vi-VN')} bản ghi duy nhất`, 'FFFEF3C7'],
    [7, 'Tổng số lượt thiếu dữ liệu / sai định dạng (Nhóm 3)', report.summary.totalMissingData, `Trên ${report.summary.uniqueMissingDataRecords.toLocaleString('vi-VN')} bản ghi duy nhất`, 'FFF1F5F9'],
    [8, 'Tổng số dòng dịch vụ XML3 hợp lệ hoàn toàn (Nhóm 4)', report.summary.totalValidRecords, 'Không vi phạm lỗi, cảnh báo hay thiếu dữ liệu', 'FFDCFCE7'],
    [9, 'Chi tiết: Lỗi mã máy (LOI_MA_MAY)', report.summary.categoryCounts.LOI_MA_MAY, `Số dịch vụ trong danh mục cấu hình: ${config.machineRules.length}`],
    [10, 'Chi tiết: Lỗi trình tự thời gian (LOI_THOI_GIAN)', report.summary.categoryCounts.LOI_THOI_GIAN, 'Kiểm tra đủ 10 cặp thời gian'],
    [11, 'Chi tiết: Nghi ngờ trùng y lệnh (TRUNG_Y_LENH)', report.summary.categoryCounts.TRUNG_Y_LENH, 'Cùng MA_BAC_SI + NGAY_YL trên XML2 (Thuốc) và/hoặc XML3 (DVKT) cho >= 2 bệnh nhân'],
    [12, 'Chi tiết: Trùng thời điểm thực hiện (TRUNG_THOI_DIEM)', report.summary.categoryCounts.TRUNG_THOI_DIEM, 'Cùng NGUOI_THUC_HIEN + NGAY_TH_YL cho >= 2 bệnh nhân (trừ Giường)'],
    [13, 'Chi tiết: Nghi ngờ trùng giường (TRUNG_GIUONG)', report.summary.categoryCounts.TRUNG_GIUONG, 'Cùng MA_KHOA + MA_GIUONG có giao nhau thời gian nằm viện'],
    [14, `Chi tiết: Giờ rời giường nội khoa đến lúc ra viện vượt quá ${config.maxResultToDischargeHours} giờ`, report.summary.categoryCounts.VUOT_4_GIO, 'Chỉ so sánh NGAY_KQ dịch vụ "Giường nội khoa" ngày xuất viện với NGAY_RA'],
    [15, 'Chi tiết: Thiếu dữ liệu / Lỗi TEN_VAT_TU (Găng tay, Khẩu trang)', report.summary.categoryCounts.THIEU_DU_LIEU, 'Thiếu trường bắt buộc, sai định dạng hoặc TEN_VAT_TU chứa Găng tay/Khẩu trang'],
    [16, 'Chi tiết: Bất thường liên kết XML1 - XML2/XML3', report.summary.categoryCounts.BAT_THUONG_LIEN_KET, 'Thiếu MA_LK hoặc XML1 trùng MA_LK'],
    [17, 'Chi tiết: Các trường hợp cần xác minh', report.summary.categoryCounts.CAN_XAC_MINH, 'Khác biệt MA_KHOA, bàn giao giường, trùng MA_LK'],
  ];

  summaryRows.forEach((item, idx) => {
    const r = summaryWs.getRow(5 + idx);
    item.slice(0, 4).forEach((val, cIdx) => {
      const cell = r.getCell(cIdx + 1);
      cell.value = val;
      cell.font = { name: 'Calibri', size: 11, bold: cIdx === 2 };
      cell.alignment = {
        vertical: 'middle',
        horizontal: cIdx === 0 || cIdx === 2 ? 'center' : 'left',
      };
      if (item[4] && (cIdx === 1 || cIdx === 2)) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: item[4] } };
      }
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      };
    });
  });

  summaryWs.getColumn(1).width = 8;
  summaryWs.getColumn(2).width = 48;
  summaryWs.getColumn(3).width = 16;
  summaryWs.getColumn(4).width = 56;
  summaryWs.autoFilter = { from: 'A4', to: `D${4 + summaryRows.length}` };

  // Sheet 2: TAT_CA_LOI
  populateIssueSheet(
    wb,
    'TAT_CA_LOI',
    'TẤT CẢ LỖI, CẢNH BÁO VÀ TRƯỜNG HỢP THIẾU DỮ LIỆU',
    report.issues
  );

  // Sheets 3..10
  const sheetOrder: Array<{ sheet: string; category: AuditCategory }> = [
    { sheet: 'LOI_MA_MAY', category: 'LOI_MA_MAY' },
    { sheet: 'LOI_THOI_GIAN', category: 'LOI_THOI_GIAN' },
    { sheet: 'TRUNG_Y_LENH', category: 'TRUNG_Y_LENH' },
    { sheet: 'TRUNG_THOI_DIEM', category: 'TRUNG_THOI_DIEM' },
    { sheet: 'TRUNG_GIUONG', category: 'TRUNG_GIUONG' },
    { sheet: 'VUOT_4_GIO', category: 'VUOT_4_GIO' },
    { sheet: 'THIEU_DU_LIEU', category: 'THIEU_DU_LIEU' },
    { sheet: 'CAN_XAC_MINH', category: 'CAN_XAC_MINH' },
  ];

  for (const item of sheetOrder) {
    const filtered = report.issues.filter((iss) =>
      item.category === 'CAN_XAC_MINH'
        ? iss.category === 'CAN_XAC_MINH' || iss.category === 'BAT_THUONG_LIEN_KET'
        : iss.category === item.category
    );
    populateIssueSheet(
      wb,
      item.sheet,
      `CHI TIẾT: ${CATEGORY_LABELS[item.category].toUpperCase()}`,
      filtered
    );
  }

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const dateTag = new Date().toISOString().slice(0, 10);
  anchor.href = url;
  anchor.download = `Bao_Cao_Kiem_Tra_XML_BHYT_${dateTag}.xlsx`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

/**
 * Generates synthetic sample Excel files (XML1_Mau.xlsx and XML3_Mau.xlsx)
 * purely for template verification without real patient data.
 */
export function downloadSampleTemplateFiles(): void {
  const xml1Data = [
    {
      MA_LK: 'LK_MAU_001',
      HO_TEN: 'NGUYỄN VĂN MẪU A',
      MA_BN: 'BN_001',
      MA_KHOA: 'K01',
      NGAY_VAO: '01/11/2026 08:00:00',
      NGAY_RA: '05/11/2026 14:00:00',
      NGAY_VAO_NOI_TRU: '01/11/2026 08:30:00',
      MA_CSKCB: '79001',
    },
    {
      MA_LK: 'LK_MAU_002',
      HO_TEN: 'TRẦN THỊ MẪU B',
      MA_BN: 'BN_002',
      MA_KHOA: 'K01',
      NGAY_VAO: '03/11/2026 09:00:00',
      NGAY_RA: '06/11/2026 10:00:00',
      NGAY_VAO_NOI_TRU: '03/11/2026 09:15:00',
      MA_CSKCB: '79001',
    },
  ];

  const xml3Data = [
    {
      MA_LK: 'LK_MAU_001',
      STT: 1,
      TEN_DICH_VU: 'Siêu âm ổ bụng',
      MA_DICH_VU: 'SA001',
      MA_KHOA: 'K01',
      MA_GIUONG: '',
      NGAY_YL: '05/11/2026 08:00:00',
      NGAY_TH_YL: '05/11/2026 08:15:00',
      NGAY_KQ: '05/11/2026 08:45:00',
      MA_MAY: '',
      MA_MAY_3176: 'SA-01',
      MA_BAC_SI: 'BS001',
      NGUOI_THUC_HIEN: 'KTV001',
      TEN_VAT_TU: '',
    },
    {
      MA_LK: 'LK_MAU_001',
      STT: 2,
      TEN_DICH_VU: 'Tiền giường bệnh thường',
      MA_DICH_VU: 'G001',
      MA_KHOA: 'K01',
      MA_GIUONG: 'G01',
      NGAY_YL: '01/11/2026 08:30:00',
      NGAY_TH_YL: '01/11/2026 08:35:00',
      NGAY_KQ: '05/11/2026 09:00:00',
      MA_MAY: '',
      MA_MAY_3176: '',
      MA_BAC_SI: 'BS001',
      NGUOI_THUC_HIEN: 'DD001',
      TEN_VAT_TU: '',
    },
    {
      MA_LK: 'LK_MAU_002',
      STT: 1,
      TEN_DICH_VU: 'Tiền giường bệnh thường',
      MA_DICH_VU: 'G001',
      MA_KHOA: 'K01',
      MA_GIUONG: 'G01',
      NGAY_YL: '03/11/2026 09:20:00',
      NGAY_TH_YL: '03/11/2026 09:25:00',
      NGAY_KQ: '06/11/2026 09:00:00',
      MA_MAY: '',
      MA_MAY_3176: '',
      MA_BAC_SI: 'BS002',
      NGUOI_THUC_HIEN: 'DD002',
      TEN_VAT_TU: 'Găng tay phẫu thuật',
    },
  ];

  const xml2Data = [
    {
      MA_LK: 'LK_MAU_001',
      STT: 1,
      MA_THUOC: 'TH001',
      TEN_THUOC: 'Paracetamol 500mg',
      MA_KHOA: 'K01',
      MA_BAC_SI: 'BS001',
      NGAY_YL: '05/11/2026 08:00:00',
      NGAY_TH_YL: '05/11/2026 08:15:00',
      HAM_LUONG: '500mg',
      DUONG_DUNG: 'Uống',
      SO_LUONG: 2,
      DON_VI_TINH: 'Viên',
    },
    {
      MA_LK: 'LK_MAU_002',
      STT: 1,
      MA_THUOC: 'TH002',
      TEN_THUOC: 'Amoxicillin 500mg',
      MA_KHOA: 'K01',
      MA_BAC_SI: 'BS001',
      NGAY_YL: '05/11/2026 08:00:00',
      NGAY_TH_YL: '05/11/2026 08:20:00',
      HAM_LUONG: '500mg',
      DUONG_DUNG: 'Uống',
      SO_LUONG: 2,
      DON_VI_TINH: 'Viên',
    },
  ];

  const wb1 = XLSX.utils.book_new();
  const ws1 = XLSX.utils.json_to_sheet(xml1Data);
  XLSX.utils.book_append_sheet(wb1, ws1, 'Sheet1');
  XLSX.writeFile(wb1, 'XML1_Mau_GiaLap.xlsx');

  const wb2 = XLSX.utils.book_new();
  const ws2 = XLSX.utils.json_to_sheet(xml2Data);
  XLSX.utils.book_append_sheet(wb2, ws2, 'Sheet1');
  XLSX.writeFile(wb2, 'XML2_Mau_GiaLap.xlsx');

  const wb3 = XLSX.utils.book_new();
  const ws3 = XLSX.utils.json_to_sheet(xml3Data);
  XLSX.utils.book_append_sheet(wb3, ws3, 'Sheet1');
  XLSX.writeFile(wb3, 'XML3_Mau_GiaLap.xlsx');
}
