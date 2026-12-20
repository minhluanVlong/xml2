import { parseBhytDateTime } from './dateUtils';
import { DEFAULT_AUDIT_CONFIG, runBhytAudit } from './auditEngine';
import { AuditConfig, AuditReport, Xml1Row, Xml2Row, Xml3Row } from '../types/bhyt';

export interface TestCaseResult {
  index: number;
  name: string;
  description: string;
  passed: boolean;
  expected: string;
  actual: string;
  durationMs: number;
}

function makeXml1(
  excelRow: number,
  overrides: Partial<{
    MA_LK: string;
    HO_TEN: string;
    MA_BN: string;
    MA_KHOA: string;
    NGAY_VAO: unknown;
    NGAY_RA: unknown;
  }>
): Xml1Row {
  const vaoRaw =
    overrides.NGAY_VAO !== undefined ? overrides.NGAY_VAO : '01/11/2026 08:00:00';
  const raRaw =
    overrides.NGAY_RA !== undefined ? overrides.NGAY_RA : '05/11/2026 12:00:00';
  return {
    excelRow,
    MA_LK: overrides.MA_LK ?? 'LK01',
    HO_TEN: overrides.HO_TEN ?? 'BỆNH NHÂN GIẢ LẬP 01',
    MA_BN: overrides.MA_BN ?? 'BN01',
    MA_KHOA: overrides.MA_KHOA ?? 'K01',
    NGAY_VAO_RAW: vaoRaw,
    NGAY_RA_RAW: raRaw,
    NGAY_VAO_NOI_TRU_RAW: vaoRaw,
    MA_CSKCB: '79001',
    NGAY_VAO: parseBhytDateTime(vaoRaw),
    NGAY_RA: parseBhytDateTime(raRaw),
    NGAY_VAO_NOI_TRU: parseBhytDateTime(vaoRaw),
    raw: { ...overrides },
  };
}

function makeXml3(
  excelRow: number,
  overrides: Partial<{
    MA_LK: string;
    STT: string;
    TEN_DICH_VU: string;
    MA_DICH_VU: string;
    MA_KHOA: string;
    MA_GIUONG: string;
    NGAY_YL: unknown;
    NGAY_TH_YL: unknown;
    NGAY_KQ: unknown;
    MA_MAY: string;
    MA_MAY_3176: string;
    MA_BAC_SI: string;
    NGUOI_THUC_HIEN: string;
    TEN_VAT_TU: string;
  }>
): Xml3Row {
  const ylRaw =
    overrides.NGAY_YL !== undefined ? overrides.NGAY_YL : '05/11/2026 09:00:00';
  const thRaw =
    overrides.NGAY_TH_YL !== undefined
      ? overrides.NGAY_TH_YL
      : '05/11/2026 09:15:00';
  const kqRaw =
    overrides.NGAY_KQ !== undefined ? overrides.NGAY_KQ : '05/11/2026 10:00:00';
  return {
    excelRow,
    MA_LK: overrides.MA_LK ?? 'LK01',
    STT: overrides.STT ?? String(excelRow - 1),
    TEN_DICH_VU: overrides.TEN_DICH_VU ?? 'Khám nội tổng quát',
    MA_DICH_VU: overrides.MA_DICH_VU ?? 'DV01',
    MA_KHOA: overrides.MA_KHOA ?? 'K01',
    MA_GIUONG: overrides.MA_GIUONG ?? '',
    NGAY_YL_RAW: ylRaw,
    NGAY_TH_YL_RAW: thRaw,
    NGAY_KQ_RAW: kqRaw,
    MA_MAY: overrides.MA_MAY ?? '',
    MA_MAY_3176: overrides.MA_MAY_3176 ?? '',
    MA_BAC_SI: overrides.MA_BAC_SI ?? '',
    NGUOI_THUC_HIEN: overrides.NGUOI_THUC_HIEN ?? '',
    TEN_VAT_TU: overrides.TEN_VAT_TU ?? '',
    NGAY_YL: parseBhytDateTime(ylRaw),
    NGAY_TH_YL: parseBhytDateTime(thRaw),
    NGAY_KQ: parseBhytDateTime(kqRaw),
    raw: { ...overrides },
  };
}

function makeXml2(
  excelRow: number,
  overrides: Partial<{
    MA_LK: string;
    STT: string;
    MA_THUOC: string;
    TEN_THUOC: string;
    MA_KHOA: string;
    MA_BAC_SI: string;
    NGAY_YL: unknown;
    NGAY_TH_YL: unknown;
  }>
): Xml2Row {
  const ylRaw =
    overrides.NGAY_YL !== undefined ? overrides.NGAY_YL : '05/11/2026 09:00:00';
  const thRaw =
    overrides.NGAY_TH_YL !== undefined
      ? overrides.NGAY_TH_YL
      : '05/11/2026 09:15:00';
  return {
    excelRow,
    MA_LK: overrides.MA_LK ?? 'LK01',
    STT: overrides.STT ?? String(excelRow - 1),
    MA_THUOC: overrides.MA_THUOC ?? 'TH01',
    TEN_THUOC: overrides.TEN_THUOC ?? 'Paracetamol 500mg',
    MA_KHOA: overrides.MA_KHOA ?? 'K01',
    MA_BAC_SI: overrides.MA_BAC_SI ?? 'BS01',
    NGAY_YL_RAW: ylRaw,
    NGAY_TH_YL_RAW: thRaw,
    HAM_LUONG: '500mg',
    DUONG_DUNG: 'Uống',
    SO_LUONG: '1',
    DON_VI_TINH: 'Viên',
    NGAY_YL: parseBhytDateTime(ylRaw),
    NGAY_TH_YL: parseBhytDateTime(thRaw),
    raw: { ...overrides },
  };
}

const TEST_CONFIG: AuditConfig = {
  ...DEFAULT_AUDIT_CONFIG,
};

interface TestCaseDef {
  index: number;
  name: string;
  description: string;
  xml1: Xml1Row[];
  xml2?: Xml2Row[];
  xml3: Xml3Row[];
  config?: AuditConfig;
  expected: string;
  verify: (report: AuditReport) => { passed: boolean; actual: string };
}

export async function runAll25TestCases(): Promise<TestCaseResult[]> {
  const cases: TestCaseDef[] = [
    {
      index: 1,
      name: 'Mã máy có dữ liệu',
      description: 'Dịch vụ thuộc danh mục bắt buộc mã máy và có MA_MAY hợp lệ.',
      xml1: [makeXml1(2, {})],
      xml3: [makeXml3(2, { TEN_DICH_VU: 'Siêu âm ổ bụng', MA_MAY: 'SA-01' })],
      expected: 'Không có lỗi mã máy, 1 bản ghi hợp lệ',
      verify: (r) => ({
        passed:
          r.summary.categoryCounts.LOI_MA_MAY === 0 &&
          r.summary.totalValidRecords === 1,
        actual: `LOI_MA_MAY=${r.summary.categoryCounts.LOI_MA_MAY}, Hợp lệ=${r.summary.totalValidRecords}`,
      }),
    },
    {
      index: 2,
      name: 'Mã máy trống',
      description:
        'Dịch vụ thuộc danh mục bắt buộc mã máy nhưng MA_MAY chỉ có khoảng trắng/trống.',
      xml1: [makeXml1(2, {})],
      xml3: [makeXml3(2, { TEN_DICH_VU: 'Siêu âm ổ bụng', MA_MAY: '   ' })],
      expected: 'Phát hiện 1 lỗi LOI_MA_MAY (Nhóm 1)',
      verify: (r) => ({
        passed:
          r.summary.categoryCounts.LOI_MA_MAY === 1 &&
          r.summary.totalConfirmedErrors === 1,
        actual: `LOI_MA_MAY=${r.summary.categoryCounts.LOI_MA_MAY}, Lỗi xác định=${r.summary.totalConfirmedErrors}`,
      }),
    },
    {
      index: 3,
      name: 'Dịch vụ không thuộc danh mục bắt buộc có mã máy',
      description: 'Dịch vụ ngoài danh mục cấu hình và MA_MAY trống.',
      xml1: [makeXml1(2, {})],
      xml3: [makeXml3(2, { TEN_DICH_VU: 'Khám nội tổng quát', MA_MAY: '' })],
      expected: 'Không báo lỗi mã máy, 1 bản ghi hợp lệ',
      verify: (r) => ({
        passed:
          r.summary.categoryCounts.LOI_MA_MAY === 0 &&
          r.summary.totalValidRecords === 1,
        actual: `LOI_MA_MAY=${r.summary.categoryCounts.LOI_MA_MAY}, Hợp lệ=${r.summary.totalValidRecords}`,
      }),
    },
    {
      index: 4,
      name: 'Y lệnh trước nhập viện',
      description: 'NGAY_YL < NGAY_VAO (Cặp 1).',
      xml1: [
        makeXml1(2, {
          NGAY_VAO: '02/11/2026 08:00:00',
          NGAY_RA: '05/11/2026 12:00:00',
        }),
      ],
      xml3: [
        makeXml3(2, {
          NGAY_YL: '01/11/2026 23:00:00',
          NGAY_TH_YL: '02/11/2026 09:00:00',
          NGAY_KQ: '05/11/2026 10:00:00',
        }),
      ],
      expected: 'Phát hiện lỗi Cặp 1 (NGAY_VAO và NGAY_YL)',
      verify: (r) => {
        const hit = r.issues.some((i) => i.timePairCode === 'CAP_1');
        return {
          passed: hit,
          actual: `Tìm thấy Cặp 1=${hit}`,
        };
      },
    },
    {
      index: 5,
      name: 'Thực hiện trước nhập viện',
      description: 'NGAY_TH_YL < NGAY_VAO (Cặp 2).',
      xml1: [
        makeXml1(2, {
          NGAY_VAO: '02/11/2026 08:00:00',
          NGAY_RA: '05/11/2026 12:00:00',
        }),
      ],
      xml3: [
        makeXml3(2, {
          NGAY_YL: '02/11/2026 08:30:00',
          NGAY_TH_YL: '02/11/2026 07:30:00',
          NGAY_KQ: '05/11/2026 10:00:00',
        }),
      ],
      expected: 'Phát hiện lỗi Cặp 2 (NGAY_VAO và NGAY_TH_YL)',
      verify: (r) => {
        const hit = r.issues.some((i) => i.timePairCode === 'CAP_2');
        return {
          passed: hit,
          actual: `Tìm thấy Cặp 2=${hit}`,
        };
      },
    },
    {
      index: 6,
      name: 'Kết quả trước nhập viện',
      description: 'NGAY_KQ < NGAY_VAO (Cặp 3).',
      xml1: [
        makeXml1(2, {
          NGAY_VAO: '02/11/2026 08:00:00',
          NGAY_RA: '05/11/2026 12:00:00',
        }),
      ],
      xml3: [
        makeXml3(2, {
          NGAY_YL: '02/11/2026 08:30:00',
          NGAY_TH_YL: '02/11/2026 08:40:00',
          NGAY_KQ: '01/11/2026 10:00:00',
        }),
      ],
      expected: 'Phát hiện lỗi Cặp 3 (NGAY_VAO và NGAY_KQ)',
      verify: (r) => {
        const hit = r.issues.some((i) => i.timePairCode === 'CAP_3');
        return {
          passed: hit,
          actual: `Tìm thấy Cặp 3=${hit}`,
        };
      },
    },
    {
      index: 7,
      name: 'Ngày ra viện trước ngày vào viện',
      description: 'NGAY_RA < NGAY_VAO (Cặp 4).',
      xml1: [
        makeXml1(2, {
          NGAY_VAO: '05/11/2026 08:00:00',
          NGAY_RA: '04/11/2026 10:00:00',
        }),
      ],
      xml3: [],
      expected: 'Phát hiện lỗi Cặp 4 (NGAY_VAO và NGAY_RA)',
      verify: (r) => {
        const hit = r.issues.some((i) => i.timePairCode === 'CAP_4');
        return {
          passed: hit,
          actual: `Tìm thấy Cặp 4=${hit}`,
        };
      },
    },
    {
      index: 8,
      name: 'Thực hiện trước thời điểm y lệnh',
      description: 'NGAY_TH_YL < NGAY_YL (Cặp 5).',
      xml1: [makeXml1(2, {})],
      xml3: [
        makeXml3(2, {
          NGAY_YL: '05/11/2026 09:30:00',
          NGAY_TH_YL: '05/11/2026 09:00:00',
          NGAY_KQ: '05/11/2026 10:00:00',
        }),
      ],
      expected: 'Phát hiện lỗi Cặp 5 (NGAY_YL và NGAY_TH_YL)',
      verify: (r) => {
        const hit = r.issues.some((i) => i.timePairCode === 'CAP_5');
        return {
          passed: hit,
          actual: `Tìm thấy Cặp 5=${hit}`,
        };
      },
    },
    {
      index: 9,
      name: 'Kết quả trước y lệnh',
      description: 'NGAY_KQ < NGAY_YL (Cặp 6).',
      xml1: [makeXml1(2, {})],
      xml3: [
        makeXml3(2, {
          NGAY_YL: '05/11/2026 09:30:00',
          NGAY_TH_YL: '05/11/2026 09:40:00',
          NGAY_KQ: '05/11/2026 09:20:00',
        }),
      ],
      expected: 'Phát hiện lỗi Cặp 6 (NGAY_YL và NGAY_KQ)',
      verify: (r) => {
        const hit = r.issues.some((i) => i.timePairCode === 'CAP_6');
        return {
          passed: hit,
          actual: `Tìm thấy Cặp 6=${hit}`,
        };
      },
    },
    {
      index: 10,
      name: 'Y lệnh sau ra viện',
      description: 'NGAY_YL > NGAY_RA (Cặp 7).',
      xml1: [
        makeXml1(2, {
          NGAY_VAO: '01/11/2026 08:00:00',
          NGAY_RA: '05/11/2026 10:00:00',
        }),
      ],
      xml3: [
        makeXml3(2, {
          NGAY_YL: '05/11/2026 10:05:00',
          NGAY_TH_YL: '05/11/2026 10:10:00',
          NGAY_KQ: '05/11/2026 10:30:00',
        }),
      ],
      expected: 'Phát hiện lỗi Cặp 7 (NGAY_YL và NGAY_RA)',
      verify: (r) => {
        const hit = r.issues.some((i) => i.timePairCode === 'CAP_7');
        return {
          passed: hit,
          actual: `Tìm thấy Cặp 7=${hit}`,
        };
      },
    },
    {
      index: 11,
      name: 'Thời điểm thực hiện sau ra viện',
      description: 'NGAY_TH_YL > NGAY_RA (Cặp 9).',
      xml1: [
        makeXml1(2, {
          NGAY_VAO: '01/11/2026 08:00:00',
          NGAY_RA: '05/11/2026 10:00:00',
        }),
      ],
      xml3: [
        makeXml3(2, {
          NGAY_YL: '05/11/2026 09:00:00',
          NGAY_TH_YL: '05/11/2026 10:15:00',
          NGAY_KQ: '05/11/2026 10:30:00',
        }),
      ],
      expected: 'Phát hiện lỗi Cặp 9 (NGAY_TH_YL và NGAY_RA)',
      verify: (r) => {
        const hit = r.issues.some((i) => i.timePairCode === 'CAP_9');
        return {
          passed: hit,
          actual: `Tìm thấy Cặp 9=${hit}`,
        };
      },
    },
    {
      index: 12,
      name: 'Kết quả sau ra viện',
      description: 'NGAY_KQ > NGAY_RA (Cặp 10).',
      xml1: [
        makeXml1(2, {
          NGAY_VAO: '01/11/2026 08:00:00',
          NGAY_RA: '05/11/2026 10:00:00',
        }),
      ],
      xml3: [
        makeXml3(2, {
          NGAY_YL: '05/11/2026 08:00:00',
          NGAY_TH_YL: '05/11/2026 08:30:00',
          NGAY_KQ: '05/11/2026 10:01:00',
        }),
      ],
      expected: 'Phát hiện lỗi Cặp 10 (NGAY_KQ và NGAY_RA)',
      verify: (r) => {
        const hit = r.issues.some((i) => i.timePairCode === 'CAP_10');
        return {
          passed: hit,
          actual: `Tìm thấy Cặp 10=${hit}`,
        };
      },
    },
    {
      index: 13,
      name: 'Trùng y lệnh bác sĩ (MA_BAC_SI + NGAY_YL, trừ Giường & Khí dung)',
      description:
        'Cùng MA_BAC_SI, cùng NGAY_YL cho 2 bệnh nhân khác nhau bị cảnh báo; dịch vụ Giường và Khí dung được loại trừ.',
      xml1: [
        makeXml1(2, { MA_LK: 'LK01', HO_TEN: 'NGUYỄN VĂN A' }),
        makeXml1(3, { MA_LK: 'LK02', HO_TEN: 'TRẦN THỊ B' }),
      ],
      xml3: [
        makeXml3(2, {
          MA_LK: 'LK01',
          TEN_DICH_VU: 'Siêu âm ổ bụng',
          MA_MAY: 'SA01',
          MA_BAC_SI: 'BS01',
          NGAY_YL: '05/11/2026 09:00:00',
          NGAY_TH_YL: '05/11/2026 09:10:00',
          NGAY_KQ: '05/11/2026 09:30:00',
        }),
        makeXml3(3, {
          MA_LK: 'LK02',
          TEN_DICH_VU: 'Chụp X-quang ngực',
          MA_MAY: 'XQ01',
          MA_BAC_SI: 'BS01',
          NGAY_YL: '05/11/2026 09:00:00',
          NGAY_TH_YL: '05/11/2026 09:20:00',
          NGAY_KQ: '05/11/2026 09:40:00',
        }),
        makeXml3(4, {
          MA_LK: 'LK01',
          TEN_DICH_VU: 'Khí dung thuốc giãn phế quản',
          MA_MAY: 'KD01',
          MA_BAC_SI: 'BS02',
          NGAY_YL: '05/11/2026 10:00:00',
          NGAY_TH_YL: '05/11/2026 10:05:00',
          NGAY_KQ: '05/11/2026 10:20:00',
        }),
        makeXml3(5, {
          MA_LK: 'LK02',
          TEN_DICH_VU: 'Khí dung thuốc giãn phế quản',
          MA_MAY: 'KD02',
          MA_BAC_SI: 'BS02',
          NGAY_YL: '05/11/2026 10:00:00',
          NGAY_TH_YL: '05/11/2026 10:15:00',
          NGAY_KQ: '05/11/2026 10:30:00',
        }),
      ],
      expected: 'TRUNG_Y_LENH=1 (chỉ bắt BS01, bỏ qua Khí dung của BS02)',
      verify: (r) => ({
        passed: r.summary.categoryCounts.TRUNG_Y_LENH === 1,
        actual: `TRUNG_Y_LENH=${r.summary.categoryCounts.TRUNG_Y_LENH}`,
      }),
    },
    {
      index: 14,
      name: 'Trùng thời điểm người thực hiện (NGUOI_THUC_HIEN + NGAY_TH_YL, trừ Giường)',
      description:
        'Cùng NGUOI_THUC_HIEN, cùng NGAY_TH_YL cho 2 bệnh nhân bị cảnh báo; dịch vụ Giường được loại trừ.',
      xml1: [
        makeXml1(2, { MA_LK: 'LK01', HO_TEN: 'Bệnh nhân A' }),
        makeXml1(3, { MA_LK: 'LK02', HO_TEN: 'Bệnh nhân B' }),
      ],
      xml3: [
        makeXml3(2, {
          MA_LK: 'LK01',
          TEN_DICH_VU: 'Siêu âm ổ bụng',
          MA_MAY: 'SA01',
          NGUOI_THUC_HIEN: 'BS NGUYỄN VĂN X',
          NGAY_YL: '05/11/2026 08:30:00',
          NGAY_TH_YL: '05/11/2026 09:00:00',
          NGAY_KQ: '05/11/2026 09:20:00',
        }),
        makeXml3(3, {
          MA_LK: 'LK02',
          TEN_DICH_VU: 'Siêu âm tuyến giáp',
          MA_MAY: 'SA01',
          NGUOI_THUC_HIEN: 'BS NGUYỄN VĂN X',
          NGAY_YL: '05/11/2026 08:40:00',
          NGAY_TH_YL: '05/11/2026 09:00:00',
          NGAY_KQ: '05/11/2026 09:25:00',
        }),
        makeXml3(4, {
          MA_LK: 'LK01',
          TEN_DICH_VU: 'Giường bệnh nội khoa',
          MA_KHOA: 'K01',
          MA_GIUONG: 'G01',
          NGUOI_THUC_HIEN: 'ĐD TRẦN THỊ Y',
          NGAY_YL: '05/11/2026 07:00:00',
          NGAY_TH_YL: '05/11/2026 07:30:00',
          NGAY_KQ: '05/11/2026 11:00:00',
        }),
        makeXml3(5, {
          MA_LK: 'LK02',
          TEN_DICH_VU: 'Giường bệnh nội khoa',
          MA_KHOA: 'K01',
          MA_GIUONG: 'G02',
          NGUOI_THUC_HIEN: 'ĐD TRẦN THỊ Y',
          NGAY_YL: '05/11/2026 07:00:00',
          NGAY_TH_YL: '05/11/2026 07:30:00',
          NGAY_KQ: '05/11/2026 11:00:00',
        }),
      ],
      expected: 'TRUNG_THOI_DIEM=1 (bắt BS X, loại trừ Giường của ĐD Y)',
      verify: (r) => {
        const item = r.issues.find((i) => i.category === 'TRUNG_THOI_DIEM');
        return {
          passed: Boolean(
            r.summary.categoryCounts.TRUNG_THOI_DIEM === 1 &&
              item?.groupMembers?.length === 2
          ),
          actual: `TRUNG_THOI_DIEM=${r.summary.categoryCounts.TRUNG_THOI_DIEM}, thành viên=${item?.groupMembers?.length ?? 0}`,
        };
      },
    },
    {
      index: 15,
      name: 'Trùng giường cùng khoa',
      description: 'Cùng MA_KHOA + MA_GIUONG và giao nhau thời gian nằm viện.',
      xml1: [
        makeXml1(2, {
          MA_LK: 'LK01',
          HO_TEN: 'BN A',
          NGAY_VAO: '01/11/2026 08:00:00',
          NGAY_RA: '05/11/2026 10:00:00',
        }),
        makeXml1(3, {
          MA_LK: 'LK02',
          HO_TEN: 'BN B',
          NGAY_VAO: '03/11/2026 09:00:00',
          NGAY_RA: '06/11/2026 10:00:00',
        }),
      ],
      xml3: [
        makeXml3(2, {
          MA_LK: 'LK01',
          TEN_DICH_VU: 'Tiền giường bệnh thường',
          MA_KHOA: 'K01',
          MA_GIUONG: 'G01',
          NGAY_YL: '05/11/2026 08:00:00',
          NGAY_TH_YL: '05/11/2026 08:10:00',
          NGAY_KQ: '05/11/2026 09:00:00',
        }),
        makeXml3(3, {
          MA_LK: 'LK02',
          TEN_DICH_VU: 'Tiền giường bệnh thường',
          MA_KHOA: 'K01',
          MA_GIUONG: 'G01',
          NGAY_YL: '06/11/2026 08:00:00',
          NGAY_TH_YL: '06/11/2026 08:10:00',
          NGAY_KQ: '06/11/2026 09:00:00',
        }),
      ],
      expected: 'Phát hiện 1 cảnh báo TRUNG_GIUONG',
      verify: (r) => ({
        passed: r.summary.categoryCounts.TRUNG_GIUONG === 1,
        actual: `TRUNG_GIUONG=${r.summary.categoryCounts.TRUNG_GIUONG}`,
      }),
    },
    {
      index: 16,
      name: 'Cùng mã giường nhưng khác khoa',
      description:
        'Cùng MA_GIUONG="G01" nhưng khoa K01 và K02 không được báo trùng giường.',
      xml1: [
        makeXml1(2, {
          MA_LK: 'LK01',
          MA_KHOA: 'K01',
          NGAY_VAO: '01/11/2026 08:00:00',
          NGAY_RA: '05/11/2026 10:00:00',
        }),
        makeXml1(3, {
          MA_LK: 'LK02',
          MA_KHOA: 'K02',
          NGAY_VAO: '02/11/2026 08:00:00',
          NGAY_RA: '05/11/2026 10:00:00',
        }),
      ],
      xml3: [
        makeXml3(2, {
          MA_LK: 'LK01',
          TEN_DICH_VU: 'Tiền giường bệnh thường',
          MA_KHOA: 'K01',
          MA_GIUONG: 'G01',
          NGAY_YL: '05/11/2026 08:00:00',
          NGAY_TH_YL: '05/11/2026 08:10:00',
          NGAY_KQ: '05/11/2026 09:00:00',
        }),
        makeXml3(3, {
          MA_LK: 'LK02',
          TEN_DICH_VU: 'Tiền giường bệnh thường',
          MA_KHOA: 'K02',
          MA_GIUONG: 'G01',
          NGAY_YL: '05/11/2026 08:05:00',
          NGAY_TH_YL: '05/11/2026 08:15:00',
          NGAY_KQ: '05/11/2026 09:05:00',
        }),
      ],
      expected: 'Không báo trùng giường (TRUNG_GIUONG=0)',
      verify: (r) => ({
        passed: r.summary.categoryCounts.TRUNG_GIUONG === 0,
        actual: `TRUNG_GIUONG=${r.summary.categoryCounts.TRUNG_GIUONG}`,
      }),
    },
    {
      index: 17,
      name: 'Cùng khoa nhưng khác mã giường',
      description:
        'Cùng MA_KHOA="K01" nhưng giường G01 và G02 không được báo trùng.',
      xml1: [
        makeXml1(2, {
          MA_LK: 'LK01',
          MA_KHOA: 'K01',
          NGAY_VAO: '01/11/2026 08:00:00',
          NGAY_RA: '05/11/2026 10:00:00',
        }),
        makeXml1(3, {
          MA_LK: 'LK02',
          MA_KHOA: 'K01',
          NGAY_VAO: '02/11/2026 08:00:00',
          NGAY_RA: '05/11/2026 10:00:00',
        }),
      ],
      xml3: [
        makeXml3(2, {
          MA_LK: 'LK01',
          TEN_DICH_VU: 'Tiền giường bệnh thường',
          MA_KHOA: 'K01',
          MA_GIUONG: 'G01',
          NGAY_YL: '05/11/2026 08:00:00',
          NGAY_TH_YL: '05/11/2026 08:10:00',
          NGAY_KQ: '05/11/2026 09:00:00',
        }),
        makeXml3(3, {
          MA_LK: 'LK02',
          TEN_DICH_VU: 'Tiền giường bệnh thường',
          MA_KHOA: 'K01',
          MA_GIUONG: 'G02',
          NGAY_YL: '05/11/2026 08:05:00',
          NGAY_TH_YL: '05/11/2026 08:15:00',
          NGAY_KQ: '05/11/2026 09:05:00',
        }),
      ],
      expected: 'Không báo trùng giường (TRUNG_GIUONG=0)',
      verify: (r) => ({
        passed: r.summary.categoryCounts.TRUNG_GIUONG === 0,
        actual: `TRUNG_GIUONG=${r.summary.categoryCounts.TRUNG_GIUONG}`,
      }),
    },
    {
      index: 18,
      name: 'Hai khoảng thời gian nằm viện không giao nhau',
      description:
        'Cùng khoa + mã giường nhưng BN1 ra viện trước khi BN2 vào viện.',
      xml1: [
        makeXml1(2, {
          MA_LK: 'LK01',
          MA_KHOA: 'K01',
          NGAY_VAO: '01/11/2026 08:00:00',
          NGAY_RA: '03/11/2026 10:00:00',
        }),
        makeXml1(3, {
          MA_LK: 'LK02',
          MA_KHOA: 'K01',
          NGAY_VAO: '04/11/2026 08:00:00',
          NGAY_RA: '06/11/2026 10:00:00',
        }),
      ],
      xml3: [
        makeXml3(2, {
          MA_LK: 'LK01',
          TEN_DICH_VU: 'Tiền giường bệnh thường',
          MA_KHOA: 'K01',
          MA_GIUONG: 'G01',
          NGAY_YL: '03/11/2026 08:00:00',
          NGAY_TH_YL: '03/11/2026 08:10:00',
          NGAY_KQ: '03/11/2026 09:00:00',
        }),
        makeXml3(3, {
          MA_LK: 'LK02',
          TEN_DICH_VU: 'Tiền giường bệnh thường',
          MA_KHOA: 'K01',
          MA_GIUONG: 'G01',
          NGAY_YL: '06/11/2026 08:00:00',
          NGAY_TH_YL: '06/11/2026 08:10:00',
          NGAY_KQ: '06/11/2026 09:00:00',
        }),
      ],
      expected: 'Không báo trùng giường (TRUNG_GIUONG=0)',
      verify: (r) => ({
        passed: r.summary.categoryCounts.TRUNG_GIUONG === 0,
        actual: `TRUNG_GIUONG=${r.summary.categoryCounts.TRUNG_GIUONG}`,
      }),
    },
    {
      index: 19,
      name: 'Hai khoảng thời gian nằm viện giao nhau',
      description:
        'Cùng khoa + mã giường, giao nhau thời gian thực sự MAX(VAO) < MIN(RA).',
      xml1: [
        makeXml1(2, {
          MA_LK: 'LK01',
          MA_KHOA: 'K01',
          NGAY_VAO: '01/11/2026 08:00:00',
          NGAY_RA: '05/11/2026 10:00:00',
        }),
        makeXml1(3, {
          MA_LK: 'LK02',
          MA_KHOA: 'K01',
          NGAY_VAO: '05/11/2026 09:59:00',
          NGAY_RA: '07/11/2026 10:00:00',
        }),
      ],
      xml3: [
        makeXml3(2, {
          MA_LK: 'LK01',
          TEN_DICH_VU: 'Tiền giường hồi sức',
          MA_KHOA: 'K01',
          MA_GIUONG: 'G01',
          NGAY_YL: '05/11/2026 08:00:00',
          NGAY_TH_YL: '05/11/2026 08:10:00',
          NGAY_KQ: '05/11/2026 09:00:00',
        }),
        makeXml3(3, {
          MA_LK: 'LK02',
          TEN_DICH_VU: 'Tiền giường hồi sức',
          MA_KHOA: 'K01',
          MA_GIUONG: 'G01',
          NGAY_YL: '07/11/2026 08:00:00',
          NGAY_TH_YL: '07/11/2026 08:10:00',
          NGAY_KQ: '07/11/2026 09:00:00',
        }),
      ],
      expected: 'Phát hiện 1 cảnh báo TRUNG_GIUONG',
      verify: (r) => ({
        passed: r.summary.categoryCounts.TRUNG_GIUONG === 1,
        actual: `TRUNG_GIUONG=${r.summary.categoryCounts.TRUNG_GIUONG}`,
      }),
    },
    {
      index: 20,
      name: 'Giường nội khoa ngày xuất viện: NGAY_RA - NGAY_KQ đúng 4 giờ (ngày khác không tính)',
      description:
        'Dịch vụ Giường nội khoa ngày 05/11 có NGAY_KQ=08:00:00, NGAY_RA=12:00:00 (đúng 4 giờ -> Đạt); ngày 02/11 không tính.',
      xml1: [
        makeXml1(2, {
          NGAY_VAO: '01/11/2026 07:00:00',
          NGAY_RA: '05/11/2026 12:00:00',
        }),
      ],
      xml3: [
        makeXml3(2, {
          TEN_DICH_VU: 'Giường nội khoa',
          MA_GIUONG: 'G01',
          NGAY_YL: '02/11/2026 07:30:00',
          NGAY_TH_YL: '02/11/2026 07:45:00',
          NGAY_KQ: '02/11/2026 10:00:00',
        }),
        makeXml3(3, {
          TEN_DICH_VU: 'Giường nội khoa',
          MA_GIUONG: 'G01',
          NGAY_YL: '05/11/2026 07:30:00',
          NGAY_TH_YL: '05/11/2026 07:45:00',
          NGAY_KQ: '05/11/2026 08:00:00',
        }),
      ],
      expected: 'VUOT_4_GIO=0, Hợp lệ=2',
      verify: (r) => ({
        passed:
          r.summary.categoryCounts.VUOT_4_GIO === 0 &&
          r.summary.totalValidRecords === 2,
        actual: `VUOT_4_GIO=${r.summary.categoryCounts.VUOT_4_GIO}, Hợp lệ=${r.summary.totalValidRecords}`,
      }),
    },
    {
      index: 21,
      name: 'Giường nội khoa ngày xuất viện > 4 giờ (không tính dịch vụ khác)',
      description:
        'Chỉ cảnh báo Giường nội khoa ngày xuất viện vượt 4 giờ; Giường hồi sức và Khám nội cùng > 4 giờ không bị tính.',
      xml1: [
        makeXml1(2, {
          NGAY_VAO: '01/11/2026 07:00:00',
          NGAY_RA: '05/11/2026 12:01:00',
        }),
      ],
      xml3: [
        makeXml3(2, {
          TEN_DICH_VU: 'Giường nội khoa',
          MA_GIUONG: 'G01',
          NGAY_YL: '05/11/2026 07:30:00',
          NGAY_TH_YL: '05/11/2026 07:45:00',
          NGAY_KQ: '05/11/2026 08:00:00',
        }),
        makeXml3(3, {
          TEN_DICH_VU: 'Giường hồi sức',
          MA_GIUONG: 'G02',
          NGAY_YL: '05/11/2026 07:30:00',
          NGAY_TH_YL: '05/11/2026 07:45:00',
          NGAY_KQ: '05/11/2026 08:00:00',
        }),
        makeXml3(4, {
          TEN_DICH_VU: 'Khám nội tổng quát',
          NGAY_YL: '05/11/2026 07:30:00',
          NGAY_TH_YL: '05/11/2026 07:45:00',
          NGAY_KQ: '05/11/2026 08:00:00',
        }),
      ],
      expected: 'VUOT_4_GIO=1 (chỉ bắt Giường nội khoa)',
      verify: (r) => ({
        passed: r.summary.categoryCounts.VUOT_4_GIO === 1,
        actual: `VUOT_4_GIO=${r.summary.categoryCounts.VUOT_4_GIO}`,
      }),
    },
    {
      index: 22,
      name: 'Thiếu NGAY_KQ',
      description:
        'XML3 bỏ trống NGAY_KQ -> Ghi nhận thiếu dữ liệu, không kết luận lỗi thời gian hay hợp lệ.',
      xml1: [makeXml1(2, {})],
      xml3: [makeXml3(2, { NGAY_KQ: '' })],
      expected: 'THIEU_DU_LIEU=1, LOI_THOI_GIAN=0, Hợp lệ=0',
      verify: (r) => ({
        passed:
          r.summary.categoryCounts.THIEU_DU_LIEU === 1 &&
          r.summary.categoryCounts.LOI_THOI_GIAN === 0 &&
          r.summary.totalValidRecords === 0,
        actual: `THIEU_DU_LIEU=${r.summary.categoryCounts.THIEU_DU_LIEU}, LOI_THOI_GIAN=${r.summary.categoryCounts.LOI_THOI_GIAN}, Hợp lệ=${r.summary.totalValidRecords}`,
      }),
    },
    {
      index: 23,
      name: 'Thiếu NGAY_RA',
      description:
        'XML1 bỏ trống NGAY_RA -> Ghi nhận thiếu dữ liệu, không kết luận lỗi thời gian hay vượt 4 giờ.',
      xml1: [makeXml1(2, { NGAY_RA: '' })],
      xml3: [makeXml3(2, {})],
      expected: 'THIEU_DU_LIEU=1, LOI_THOI_GIAN=0, VUOT_4_GIO=0',
      verify: (r) => ({
        passed:
          r.summary.categoryCounts.THIEU_DU_LIEU === 1 &&
          r.summary.categoryCounts.LOI_THOI_GIAN === 0 &&
          r.summary.categoryCounts.VUOT_4_GIO === 0,
        actual: `THIEU_DU_LIEU=${r.summary.categoryCounts.THIEU_DU_LIEU}, LOI_THOI_GIAN=${r.summary.categoryCounts.LOI_THOI_GIAN}, VUOT_4_GIO=${r.summary.categoryCounts.VUOT_4_GIO}`,
      }),
    },
    {
      index: 24,
      name: 'MA_LK không tồn tại trong XML1',
      description: 'XML3 có MA_LK="LK_KHONG_TON_TAI" không khớp XML1.',
      xml1: [makeXml1(2, { MA_LK: 'LK01' })],
      xml3: [makeXml3(2, { MA_LK: 'LK_KHONG_TON_TAI' })],
      expected: 'Phát hiện 1 lỗi BAT_THUONG_LIEN_KET (Nhóm 1)',
      verify: (r) => ({
        passed:
          r.summary.categoryCounts.BAT_THUONG_LIEN_KET === 1 &&
          r.summary.totalConfirmedErrors === 1,
        actual: `BAT_THUONG_LIEN_KET=${r.summary.categoryCounts.BAT_THUONG_LIEN_KET}, Lỗi xác định=${r.summary.totalConfirmedErrors}`,
      }),
    },
    {
      index: 25,
      name: 'MA_LK bị trùng bất thường trong XML1',
      description:
        'XML1 có 2 bản ghi cùng MA_LK="LK_DUP" -> Báo bất thường liên kết và đưa XML3 vào cần xác minh, không ghép bừa.',
      xml1: [
        makeXml1(2, { MA_LK: 'LK_DUP', HO_TEN: 'BN TRÙNG 1' }),
        makeXml1(3, { MA_LK: 'LK_DUP', HO_TEN: 'BN TRÙNG 2' }),
      ],
      xml3: [makeXml3(2, { MA_LK: 'LK_DUP' })],
      expected: 'BAT_THUONG_LIEN_KET=1 và CAN_XAC_MINH=1',
      verify: (r) => ({
        passed:
          r.summary.categoryCounts.BAT_THUONG_LIEN_KET === 1 &&
          r.summary.categoryCounts.CAN_XAC_MINH === 1,
        actual: `BAT_THUONG_LIEN_KET=${r.summary.categoryCounts.BAT_THUONG_LIEN_KET}, CAN_XAC_MINH=${r.summary.categoryCounts.CAN_XAC_MINH}`,
      }),
    },
    {
      index: 26,
      name: 'Lọc TEN_VAT_TU chứa Găng tay / Khẩu trang (bỏ qua Bơm tiêm, Kim tiêm)',
      description:
        'Cột TEN_VAT_TU có Găng tay hoặc Khẩu trang thì báo sai trong Thiếu dữ liệu; Bơm tiêm, Kim tiêm và Kim luồn được bỏ qua (hợp lệ).',
      xml1: [makeXml1(2, {})],
      xml3: [
        makeXml3(2, { TEN_DICH_VU: 'Thay băng', TEN_VAT_TU: 'Găng tay y tế' }),
        makeXml3(3, { TEN_DICH_VU: 'Chăm sóc', TEN_VAT_TU: 'Khẩu trang phẫu thuật' }),
        makeXml3(4, { TEN_DICH_VU: 'Truyền dịch', TEN_VAT_TU: 'Kim luồn tĩnh mạch' }),
        makeXml3(5, { TEN_DICH_VU: 'Tiêm thuốc', TEN_VAT_TU: 'Bơm tiêm 5ml' }),
        makeXml3(6, { TEN_DICH_VU: 'Tiêm bắp', TEN_VAT_TU: 'Kim tiêm vô trùng' }),
      ],
      expected: 'THIEU_DU_LIEU=2 (bắt găng tay & khẩu trang), Hợp lệ=3 (bỏ qua bơm/kim tiêm)',
      verify: (r) => ({
        passed:
          r.summary.categoryCounts.THIEU_DU_LIEU === 2 &&
          r.summary.totalValidRecords === 3,
        actual: `THIEU_DU_LIEU=${r.summary.categoryCounts.THIEU_DU_LIEU}, Hợp lệ=${r.summary.totalValidRecords}`,
      }),
    },
    {
      index: 27,
      name: 'Kiểm tra đủ 13 tiền tố dịch vụ bắt buộc mã máy',
      description:
        'Tất cả 13 nhóm tiền tố (Chụp, Siêu, Tổng, Xét nghiệm đường, Định lượng, Đo hoạt độ, Điện tim, Dengue virus IgM..., Điện giải, Hút, Khí dung, Nội soi, Ghi điện tim) khi thiếu MA_MAY đều bị phát hiện.',
      xml1: [makeXml1(2, {})],
      xml3: [
        'Chụp X-quang ngực thẳng',
        'Siêu âm tim',
        'Tổng phân tích tế bào máu',
        'Xét nghiệm đường máu mao mạch',
        'Định lượng Glucose máu',
        'Đo hoạt độ AST',
        'Điện tim thường',
        'Dengue virus IgM miễn dịch bán tự động',
        'Điện giải đồ',
        'Hút đờm dãi',
        'Khí dung thuốc',
        'Nội soi dạ dày',
        'Ghi điện tim cấp cứu',
      ].map((name, idx) =>
        makeXml3(idx + 2, { TEN_DICH_VU: name, MA_MAY: '' })
      ),
      expected: 'LOI_MA_MAY=13 (đủ 13 nhóm dịch vụ)',
      verify: (r) => ({
        passed: r.summary.categoryCounts.LOI_MA_MAY === 13,
        actual: `LOI_MA_MAY=${r.summary.categoryCounts.LOI_MA_MAY}`,
      }),
    },
    {
      index: 28,
      name: 'Trùng y lệnh thuốc XML2 vs XML2 (kèm NGAY_RA, trùng gì, chỗ nào)',
      description:
        'Cùng MA_BAC_SI + NGAY_YL trên XML2 cho 2 bệnh nhân khác nhau -> Báo TRUNG_Y_LENH chỉ rõ tên thuốc, vị trí XML2 và NGAY_RA từng BN.',
      xml1: [
        makeXml1(2, {
          MA_LK: 'LK01',
          HO_TEN: 'NGUYỄN VĂN A',
          NGAY_VAO: '01/11/2026 08:00:00',
          NGAY_RA: '05/11/2026 14:30:00',
        }),
        makeXml1(3, {
          MA_LK: 'LK02',
          HO_TEN: 'TRẦN THỊ B',
          NGAY_VAO: '02/11/2026 08:00:00',
          NGAY_RA: '06/11/2026 16:00:00',
        }),
      ],
      xml2: [
        makeXml2(5, {
          MA_LK: 'LK01',
          MA_BAC_SI: 'BS_NOI_01',
          TEN_THUOC: 'Paracetamol 500mg',
          NGAY_YL: '04/11/2026 08:00:00',
        }),
        makeXml2(9, {
          MA_LK: 'LK02',
          MA_BAC_SI: 'BS_NOI_01',
          TEN_THUOC: 'Amoxicillin 500mg',
          NGAY_YL: '04/11/2026 08:00:00',
        }),
      ],
      xml3: [],
      expected: 'TRUNG_Y_LENH=1, có đủ NGAY_RA, tên thuốc, XML2 dòng 5 & 9',
      verify: (r) => {
        const dup = r.issues.find((i) => i.category === 'TRUNG_Y_LENH');
        const ok = Boolean(
          dup &&
            r.summary.categoryCounts.TRUNG_Y_LENH === 1 &&
            dup.NGAY_RA.includes('05/11/2026 14:30:00') &&
            dup.NGAY_RA.includes('06/11/2026 16:00:00') &&
            dup.TRUNG_NHUNG_GI?.includes('Paracetamol 500mg') &&
            dup.TRUNG_NHUNG_GI?.includes('Amoxicillin 500mg') &&
            dup.CHO_NAO?.includes('XML2 dòng 5') &&
            dup.CHO_NAO?.includes('XML2 dòng 9')
        );
        return {
          passed: ok,
          actual: dup
            ? `TRUNG_Y_LENH=${r.summary.categoryCounts.TRUNG_Y_LENH}, DONG_XML2=${dup.DONG_XML2}, NGAY_RA=${dup.NGAY_RA}`
            : 'Không phát hiện TRUNG_Y_LENH',
        };
      },
    },
    {
      index: 29,
      name: 'Trùng y lệnh chéo XML2 (Thuốc) và XML3 (DVKT)',
      description:
        'Cùng MA_BAC_SI + NGAY_YL giữa 1 dòng thuốc XML2 (BN A) và 1 dòng DVKT XML3 (BN B) -> Báo trùng chéo XML2 + XML3 kèm NGAY_RA.',
      xml1: [
        makeXml1(2, {
          MA_LK: 'LK01',
          HO_TEN: 'LÊ VĂN C',
          NGAY_VAO: '01/11/2026 08:00:00',
          NGAY_RA: '07/11/2026 10:00:00',
        }),
        makeXml1(3, {
          MA_LK: 'LK02',
          HO_TEN: 'PHẠM THỊ D',
          NGAY_VAO: '01/11/2026 08:00:00',
          NGAY_RA: '08/11/2026 11:30:00',
        }),
      ],
      xml2: [
        makeXml2(4, {
          MA_LK: 'LK01',
          MA_BAC_SI: 'BS_CHUNG',
          TEN_THUOC: 'Ceftriaxone 1g',
          NGAY_YL: '03/11/2026 09:30:00',
        }),
      ],
      xml3: [
        makeXml3(7, {
          MA_LK: 'LK02',
          MA_BAC_SI: 'BS_CHUNG',
          TEN_DICH_VU: 'Khám nội tổng quát',
          NGAY_YL: '03/11/2026 09:30:00',
          NGAY_TH_YL: '03/11/2026 09:45:00',
          NGAY_KQ: '03/11/2026 10:00:00',
        }),
      ],
      expected: 'TRUNG_Y_LENH=1, nguồn XML2 + XML3, có đủ XML2 dòng 4 & XML3 dòng 7 và NGAY_RA',
      verify: (r) => {
        const dup = r.issues.find((i) => i.category === 'TRUNG_Y_LENH');
        const ok = Boolean(
          dup &&
            r.summary.categoryCounts.TRUNG_Y_LENH === 1 &&
            dup.NGUON_DU_LIEU?.includes('XML2 + XML3') &&
            dup.NGAY_RA.includes('07/11/2026 10:00:00') &&
            dup.NGAY_RA.includes('08/11/2026 11:30:00') &&
            dup.TRUNG_NHUNG_GI?.includes('Ceftriaxone 1g') &&
            dup.TRUNG_NHUNG_GI?.includes('Khám nội tổng quát') &&
            dup.CHO_NAO?.includes('XML2 dòng 4') &&
            dup.CHO_NAO?.includes('XML3 dòng 7')
        );
        return {
          passed: ok,
          actual: dup
            ? `TRUNG_Y_LENH=${r.summary.categoryCounts.TRUNG_Y_LENH}, Nguồn=${dup.NGUON_DU_LIEU}, DONG_X2=${dup.DONG_XML2}, DONG_X3=${dup.DONG_XML3}`
            : 'Không phát hiện TRUNG_Y_LENH',
        };
      },
    },
    {
      index: 30,
      name: 'Vật tư y tế không cần NGAY_KQ và được để trống TEN_DICH_VU',
      description:
        'Dòng vật tư y tế (có TEN_VAT_TU) để trống TEN_DICH_VU và NGAY_KQ được coi là hợp lệ; găng tay chỉ báo 1 lỗi vật tư (không báo thiếu TEN_DICH_VU/NGAY_KQ); dòng DVKT thường thiếu cả hai vẫn báo 2 lỗi thiếu dữ liệu.',
      xml1: [makeXml1(2, {})],
      xml3: [
        makeXml3(2, {
          TEN_DICH_VU: '',
          TEN_VAT_TU: 'Bơm tiêm 5ml',
          NGAY_KQ: '',
        }),
        makeXml3(3, {
          TEN_DICH_VU: '',
          TEN_VAT_TU: 'Găng tay y tế',
          NGAY_KQ: '',
        }),
        makeXml3(4, {
          TEN_DICH_VU: '',
          TEN_VAT_TU: '',
          NGAY_KQ: '',
        }),
      ],
      expected: 'THIEU_DU_LIEU=3 (1 găng tay + 2 thiếu ở DVKT thường), Hợp lệ=1 (bơm tiêm)',
      verify: (r) => {
        const missingName = r.issues.filter(
          (i) => i.LOAI_LOI === 'XML3 thiếu TEN_DICH_VU'
        ).length;
        const missingKq = r.issues.filter(
          (i) => i.LOAI_LOI === 'XML3 thiếu NGAY_KQ'
        ).length;
        const supplyErr = r.issues.filter(
          (i) => i.LOAI_LOI === 'TEN_VAT_TU chứa Găng tay / Khẩu trang'
        ).length;
        return {
          passed:
            r.summary.categoryCounts.THIEU_DU_LIEU === 3 &&
            missingName === 1 &&
            missingKq === 1 &&
            supplyErr === 1 &&
            r.summary.totalValidRecords === 1,
          actual: `THIEU_DU_LIEU=${r.summary.categoryCounts.THIEU_DU_LIEU} (thiếu tên DV=${missingName}, thiếu NGAY_KQ=${missingKq}, vật tư=${supplyErr}), Hợp lệ=${r.summary.totalValidRecords}`,
        };
      },
    },
  ];

  const results: TestCaseResult[] = [];
  for (const tc of cases) {
    const t0 = performance.now();
    const report = await runBhytAudit(
      tc.xml1,
      tc.xml3,
      tc.config ?? TEST_CONFIG,
      undefined,
      undefined,
      tc.xml2 ?? []
    );
    const check = tc.verify(report);
    results.push({
      index: tc.index,
      name: tc.name,
      description: tc.description,
      passed: check.passed,
      expected: tc.expected,
      actual: check.actual,
      durationMs: Math.round((performance.now() - t0) * 100) / 100,
    });
  }

  return results;
}
