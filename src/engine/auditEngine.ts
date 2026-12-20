import {
  formatDurationExact,
  formatTimestampMs,
  isSameCalendarDay,
} from './dateUtils';
import {
  AuditCategory,
  AuditConfig,
  AuditIssue,
  AuditProgress,
  AuditReport,
  GroupPatientDetail,
  MachineServiceRule,
  ParsedDateResult,
  SeverityGroup,
  Xml1Row,
  Xml2Row,
  Xml3Row,
} from '../types/bhyt';

export const DEFAULT_MACHINE_RULES: MachineServiceRule[] = [
  { id: 'def_1', serviceName: 'Chụp', matchType: 'prefix' },
  { id: 'def_2', serviceName: 'Siêu', matchType: 'prefix' },
  { id: 'def_3', serviceName: 'Tổng', matchType: 'prefix' },
  { id: 'def_4', serviceName: 'Xét nghiệm đường', matchType: 'prefix' },
  { id: 'def_5', serviceName: 'Định lượng', matchType: 'prefix' },
  { id: 'def_6', serviceName: 'Đo hoạt độ', matchType: 'prefix' },
  { id: 'def_7', serviceName: 'Điện tim', matchType: 'prefix' },
  {
    id: 'def_8',
    serviceName: 'Dengue virus IgM miễn dịch bán tự động',
    matchType: 'prefix',
  },
  { id: 'def_9', serviceName: 'Điện giải', matchType: 'prefix' },
  { id: 'def_10', serviceName: 'Hút', matchType: 'prefix' },
  { id: 'def_11', serviceName: 'Khí dung', matchType: 'prefix' },
  { id: 'def_12', serviceName: 'Nội soi', matchType: 'prefix' },
  { id: 'def_13', serviceName: 'Ghi điện tim', matchType: 'prefix' },
];

export const DEFAULT_AUDIT_CONFIG: AuditConfig = {
  machineRules: DEFAULT_MACHINE_RULES,
  enableMachineCodeCheck: true,
  enableMaMay3176Check: false,
  enableTimeOrderCheck: true,
  enableDuplicateOrderCheck: true,
  enableSimultaneousExecutionCheck: true,
  enableDuplicateBedCheck: true,
  enableMaxResultToDischargeCheck: true,
  maxResultToDischargeHours: 4,
};

export const SEVERITY_LABELS: Record<SeverityGroup, string> = {
  NHOM_1_LOI: 'Nhóm 1 – Lỗi xác định',
  NHOM_2_CANH_BAO: 'Nhóm 2 – Cảnh báo',
  NHOM_3_THIEU_DU_LIEU: 'Nhóm 3 – Thiếu dữ liệu',
  NHOM_4_HOP_LE: 'Nhóm 4 – Hợp lệ',
};

export const CATEGORY_LABELS: Record<AuditCategory, string> = {
  LOI_MA_MAY: 'Lỗi mã máy',
  LOI_THOI_GIAN: 'Lỗi thời gian',
  TRUNG_Y_LENH: 'Trùng y lệnh',
  TRUNG_THOI_DIEM: 'Trùng thời điểm thực hiện',
  TRUNG_GIUONG: 'Trùng giường',
  VUOT_4_GIO: 'Vượt quá 4 giờ',
  THIEU_DU_LIEU: 'Thiếu dữ liệu / Vật tư',
  BAT_THUONG_LIEN_KET: 'Bất thường liên kết',
  CAN_XAC_MINH: 'Các trường hợp cần xác minh',
};

function yieldToEventLoop(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function checkAbort(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new DOMException(
      'Người dùng đã hủy quá trình kiểm tra.',
      'AbortError'
    );
  }
}

function formatDateDisplay(d?: ParsedDateResult): string {
  if (!d) return '-';
  if (d.status === 'missing') return '(Trống)';
  return d.formatted;
}

function matchesMachineCatalog(
  serviceName: string,
  rules: MachineServiceRule[]
): MachineServiceRule | undefined {
  const normService = serviceName.trim().toLowerCase();
  if (!normService) return undefined;

  for (const rule of rules) {
    const normRule = rule.serviceName.trim().toLowerCase();
    if (!normRule) continue;
    if (rule.matchType === 'exact') {
      if (normService === normRule) return rule;
    } else if (rule.matchType === 'prefix') {
      if (normService.startsWith(normRule)) return rule;
    } else {
      if (normService.includes(normRule)) return rule;
    }
  }
  return undefined;
}

function isBedService(serviceName: string): boolean {
  const norm = serviceName.trim().toLowerCase();
  return norm.startsWith('giường') || norm.includes('giường');
}

function isInternalMedicineBedService(serviceName: string): boolean {
  return serviceName.trim().toLowerCase().includes('giường nội khoa');
}

function isNebulizerService(serviceName: string): boolean {
  const norm = serviceName.trim().toLowerCase();
  return norm.startsWith('khí dung') || norm.includes('khí dung');
}

function isExcludedSupply(tenVatTu: string): boolean {
  const norm = tenVatTu.trim().toLowerCase();
  if (!norm) return false;
  // Bỏ qua các vật tư y tế thông thường như bơm tiêm, kim tiêm
  if (norm.includes('bơm tiêm') || norm.includes('kim tiêm')) {
    return false;
  }
  return norm.includes('găng tay') || norm.includes('khẩu trang');
}

export async function runBhytAudit(
  xml1Rows: Xml1Row[],
  xml3Rows: Xml3Row[],
  config: AuditConfig,
  onProgress?: (progress: AuditProgress) => void,
  signal?: AbortSignal,
  xml2Rows: Xml2Row[] = []
): Promise<AuditReport> {
  const startTime = performance.now();
  const issues: AuditIssue[] = [];
  let issueCounter = 0;

  const nextId = (): string => {
    issueCounter += 1;
    return `ISS_${issueCounter}`;
  };

  const reportProgress = (percent: number, stage: string) => {
    if (onProgress) onProgress({ percent, stage });
  };

  const recordSeverityMap = new Map<string, Set<SeverityGroup>>();
  const markRecordSeverity = (recordKey: string, severity: SeverityGroup) => {
    let set = recordSeverityMap.get(recordKey);
    if (!set) {
      set = new Set<SeverityGroup>();
      recordSeverityMap.set(recordKey, set);
    }
    set.add(severity);
  };

  const pushIssue = (issue: Omit<AuditIssue, 'id' | 'MUC_DO'>) => {
    const fullIssue: AuditIssue = {
      ...issue,
      id: nextId(),
      MUC_DO: SEVERITY_LABELS[issue.severity],
    };
    issues.push(fullIssue);
    markRecordSeverity(issue.sourceRecordKey, issue.severity);
  };

  // =========================================================================
  // PHASE 1: Index XML1 & Validate XML1 Completeness / Duplicate MA_LK
  // =========================================================================
  reportProgress(5, 'Đang lập chỉ mục và kiểm tra tính đầy đủ của XML1...');
  checkAbort(signal);

  const xml1ByMaLk = new Map<string, Xml1Row[]>();
  const uniquePatientIds = new Set<string>();

  for (let i = 0; i < xml1Rows.length; i++) {
    if (i % 1500 === 0) {
      checkAbort(signal);
      await yieldToEventLoop();
    }

    const r1 = xml1Rows[i];
    const r1Key = `xml1:${r1.excelRow}`;

    if (r1.MA_BN) {
      uniquePatientIds.add(r1.MA_BN);
    } else if (r1.MA_LK) {
      uniquePatientIds.add(r1.MA_LK);
    }

    if (!r1.MA_LK) {
      pushIssue({
        category: 'THIEU_DU_LIEU',
        severity: 'NHOM_3_THIEU_DU_LIEU',
        HO_TEN: r1.HO_TEN || '-',
        MA_BN: r1.MA_BN || '-',
        MA_LK: '(Trống)',
        MA_KHOA: r1.MA_KHOA || '-',
        MA_GIUONG: '-',
        TEN_DICH_VU: '(Hồ sơ XML1)',
        MA_DICH_VU: '-',
        MA_MAY: '-',
        MA_MAY_3176: '-',
        MA_BAC_SI: '-',
        NGUOI_THUC_HIEN: '-',
        TEN_VAT_TU: '-',
        NGAY_VAO: formatDateDisplay(r1.NGAY_VAO),
        NGAY_YL: '-',
        NGAY_TH_YL: '-',
        NGAY_KQ: '-',
        NGAY_RA: formatDateDisplay(r1.NGAY_RA),
        LOAI_LOI: 'XML1 thiếu MA_LK',
        NOI_DUNG_LOI:
          'Bản ghi XML1 bị thiếu trường MA_LK nên không thể liên kết với XML3.',
        GIA_TRI_THUC_TE: 'MA_LK = (Trống)',
        DIEU_KIEN_KIEM_TRA: 'MA_LK trong XML1 phải có dữ liệu',
        DONG_XML1: String(r1.excelRow),
        DONG_XML3: '-',
        sourceRecordKey: r1Key,
        xml1Raw: r1.raw,
      });
    } else {
      const arr = xml1ByMaLk.get(r1.MA_LK);
      if (arr) {
        arr.push(r1);
      } else {
        xml1ByMaLk.set(r1.MA_LK, [r1]);
      }
    }

    if (!r1.HO_TEN) {
      pushIssue({
        category: 'THIEU_DU_LIEU',
        severity: 'NHOM_3_THIEU_DU_LIEU',
        HO_TEN: '(Trống)',
        MA_BN: r1.MA_BN || '-',
        MA_LK: r1.MA_LK || '-',
        MA_KHOA: r1.MA_KHOA || '-',
        MA_GIUONG: '-',
        TEN_DICH_VU: '(Hồ sơ XML1)',
        MA_DICH_VU: '-',
        MA_MAY: '-',
        MA_MAY_3176: '-',
        MA_BAC_SI: '-',
        NGUOI_THUC_HIEN: '-',
        TEN_VAT_TU: '-',
        NGAY_VAO: formatDateDisplay(r1.NGAY_VAO),
        NGAY_YL: '-',
        NGAY_TH_YL: '-',
        NGAY_KQ: '-',
        NGAY_RA: formatDateDisplay(r1.NGAY_RA),
        LOAI_LOI: 'XML1 thiếu HO_TEN',
        NOI_DUNG_LOI: 'Hồ sơ XML1 bị bỏ trống họ tên người bệnh (HO_TEN).',
        GIA_TRI_THUC_TE: 'HO_TEN = (Trống)',
        DIEU_KIEN_KIEM_TRA: 'HO_TEN phải có dữ liệu',
        DONG_XML1: String(r1.excelRow),
        DONG_XML3: '-',
        sourceRecordKey: r1Key,
        xml1Raw: r1.raw,
      });
    }

    if (!r1.MA_KHOA) {
      pushIssue({
        category: 'THIEU_DU_LIEU',
        severity: 'NHOM_3_THIEU_DU_LIEU',
        HO_TEN: r1.HO_TEN || '-',
        MA_BN: r1.MA_BN || '-',
        MA_LK: r1.MA_LK || '-',
        MA_KHOA: '(Trống)',
        MA_GIUONG: '-',
        TEN_DICH_VU: '(Hồ sơ XML1)',
        MA_DICH_VU: '-',
        MA_MAY: '-',
        MA_MAY_3176: '-',
        MA_BAC_SI: '-',
        NGUOI_THUC_HIEN: '-',
        TEN_VAT_TU: '-',
        NGAY_VAO: formatDateDisplay(r1.NGAY_VAO),
        NGAY_YL: '-',
        NGAY_TH_YL: '-',
        NGAY_KQ: '-',
        NGAY_RA: formatDateDisplay(r1.NGAY_RA),
        LOAI_LOI: 'XML1 thiếu MA_KHOA',
        NOI_DUNG_LOI: 'Hồ sơ XML1 bị bỏ trống mã khoa (MA_KHOA).',
        GIA_TRI_THUC_TE: 'MA_KHOA = (Trống)',
        DIEU_KIEN_KIEM_TRA: 'MA_KHOA phải có dữ liệu',
        DONG_XML1: String(r1.excelRow),
        DONG_XML3: '-',
        sourceRecordKey: r1Key,
        xml1Raw: r1.raw,
      });
    }

    if (r1.NGAY_VAO.status !== 'valid') {
      pushIssue({
        category: 'THIEU_DU_LIEU',
        severity: 'NHOM_3_THIEU_DU_LIEU',
        HO_TEN: r1.HO_TEN || '-',
        MA_BN: r1.MA_BN || '-',
        MA_LK: r1.MA_LK || '-',
        MA_KHOA: r1.MA_KHOA || '-',
        MA_GIUONG: '-',
        TEN_DICH_VU: '(Hồ sơ XML1)',
        MA_DICH_VU: '-',
        MA_MAY: '-',
        MA_MAY_3176: '-',
        MA_BAC_SI: '-',
        NGUOI_THUC_HIEN: '-',
        TEN_VAT_TU: '-',
        NGAY_VAO: formatDateDisplay(r1.NGAY_VAO),
        NGAY_YL: '-',
        NGAY_TH_YL: '-',
        NGAY_KQ: '-',
        NGAY_RA: formatDateDisplay(r1.NGAY_RA),
        LOAI_LOI:
          r1.NGAY_VAO.status === 'missing'
            ? 'XML1 thiếu NGAY_VAO'
            : 'XML1 sai định dạng NGAY_VAO',
        NOI_DUNG_LOI:
          r1.NGAY_VAO.status === 'missing'
            ? 'Thiếu dữ liệu NGAY_VAO – chưa đủ căn cứ kiểm tra trình tự thời gian vào viện.'
            : `Giá trị NGAY_VAO không đúng định dạng ngày giờ hợp lệ: "${r1.NGAY_VAO.rawDisplay}".`,
        GIA_TRI_THUC_TE: `NGAY_VAO = ${r1.NGAY_VAO.rawDisplay || '(Trống)'}`,
        DIEU_KIEN_KIEM_TRA: 'NGAY_VAO phải tồn tại và đúng định dạng ngày giờ',
        DONG_XML1: String(r1.excelRow),
        DONG_XML3: '-',
        sourceRecordKey: r1Key,
        xml1Raw: r1.raw,
      });
    }

    if (r1.NGAY_RA.status !== 'valid') {
      pushIssue({
        category: 'THIEU_DU_LIEU',
        severity: 'NHOM_3_THIEU_DU_LIEU',
        HO_TEN: r1.HO_TEN || '-',
        MA_BN: r1.MA_BN || '-',
        MA_LK: r1.MA_LK || '-',
        MA_KHOA: r1.MA_KHOA || '-',
        MA_GIUONG: '-',
        TEN_DICH_VU: '(Hồ sơ XML1)',
        MA_DICH_VU: '-',
        MA_MAY: '-',
        MA_MAY_3176: '-',
        MA_BAC_SI: '-',
        NGUOI_THUC_HIEN: '-',
        TEN_VAT_TU: '-',
        NGAY_VAO: formatDateDisplay(r1.NGAY_VAO),
        NGAY_YL: '-',
        NGAY_TH_YL: '-',
        NGAY_KQ: '-',
        NGAY_RA: formatDateDisplay(r1.NGAY_RA),
        LOAI_LOI:
          r1.NGAY_RA.status === 'missing'
            ? 'XML1 thiếu NGAY_RA'
            : 'XML1 sai định dạng NGAY_RA',
        NOI_DUNG_LOI:
          r1.NGAY_RA.status === 'missing'
            ? 'Thiếu dữ liệu NGAY_RA – chưa đủ căn cứ kiểm tra trình tự ra viện và khoảng cách 4 giờ.'
            : `Giá trị NGAY_RA không đúng định dạng ngày giờ hợp lệ: "${r1.NGAY_RA.rawDisplay}".`,
        GIA_TRI_THUC_TE: `NGAY_RA = ${r1.NGAY_RA.rawDisplay || '(Trống)'}`,
        DIEU_KIEN_KIEM_TRA: 'NGAY_RA phải tồn tại và đúng định dạng ngày giờ',
        DONG_XML1: String(r1.excelRow),
        DONG_XML3: '-',
        sourceRecordKey: r1Key,
        xml1Raw: r1.raw,
      });
    }

    // Time Pair 4: NGAY_VAO vs NGAY_RA
    if (
      config.enableTimeOrderCheck &&
      r1.NGAY_VAO.status === 'valid' &&
      r1.NGAY_RA.status === 'valid' &&
      r1.NGAY_VAO.timestampMs !== null &&
      r1.NGAY_RA.timestampMs !== null &&
      r1.NGAY_RA.timestampMs < r1.NGAY_VAO.timestampMs
    ) {
      pushIssue({
        category: 'LOI_THOI_GIAN',
        severity: 'NHOM_1_LOI',
        HO_TEN: r1.HO_TEN || '-',
        MA_BN: r1.MA_BN || '-',
        MA_LK: r1.MA_LK || '-',
        MA_KHOA: r1.MA_KHOA || '-',
        MA_GIUONG: '-',
        TEN_DICH_VU: '(Hồ sơ XML1)',
        MA_DICH_VU: '-',
        MA_MAY: '-',
        MA_MAY_3176: '-',
        MA_BAC_SI: '-',
        NGUOI_THUC_HIEN: '-',
        TEN_VAT_TU: '-',
        NGAY_VAO: r1.NGAY_VAO.formatted,
        NGAY_YL: '-',
        NGAY_TH_YL: '-',
        NGAY_KQ: '-',
        NGAY_RA: r1.NGAY_RA.formatted,
        LOAI_LOI: 'Cặp 4: NGAY_VAO và NGAY_RA',
        NOI_DUNG_LOI: 'Lỗi ngày ra viện trước ngày vào viện.',
        GIA_TRI_THUC_TE: `NGAY_VAO: ${r1.NGAY_VAO.formatted} | NGAY_RA: ${r1.NGAY_RA.formatted}`,
        DIEU_KIEN_KIEM_TRA: 'NGAY_VAO <= NGAY_RA',
        DONG_XML1: String(r1.excelRow),
        DONG_XML3: '-',
        sourceRecordKey: r1Key,
        xml1Raw: r1.raw,
        timePairCode: 'CAP_4',
      });
    }
  }

  // Report duplicate MA_LK in XML1
  const duplicatedXml1MaLk = new Set<string>();
  for (const [maLk, list] of xml1ByMaLk.entries()) {
    if (list.length > 1) {
      duplicatedXml1MaLk.add(maLk);
      const rowList = list.map((x) => x.excelRow).join(', ');
      const groupMembers: GroupPatientDetail[] = list.map((x) => ({
        HO_TEN: x.HO_TEN || '-',
        MA_BN: x.MA_BN || '-',
        MA_LK: x.MA_LK,
        MA_KHOA: x.MA_KHOA || '-',
        STT: '-',
        NGAY_VAO: formatDateDisplay(x.NGAY_VAO),
        NGAY_RA: formatDateDisplay(x.NGAY_RA),
        DONG_XML1: String(x.excelRow),
        DONG_XML3: '-',
      }));

      pushIssue({
        category: 'BAT_THUONG_LIEN_KET',
        severity: 'NHOM_2_CANH_BAO',
        HO_TEN: list.map((x) => x.HO_TEN || '(Trống)').join(' / '),
        MA_BN: list.map((x) => x.MA_BN || '-').join(' / '),
        MA_LK: maLk,
        MA_KHOA: list.map((x) => x.MA_KHOA || '-').join(' / '),
        MA_GIUONG: '-',
        TEN_DICH_VU: '(Kiểm tra liên kết XML1)',
        MA_DICH_VU: '-',
        MA_MAY: '-',
        MA_MAY_3176: '-',
        MA_BAC_SI: '-',
        NGUOI_THUC_HIEN: '-',
        TEN_VAT_TU: '-',
        NGAY_VAO: list.map((x) => formatDateDisplay(x.NGAY_VAO)).join(' | '),
        NGAY_YL: '-',
        NGAY_TH_YL: '-',
        NGAY_KQ: '-',
        NGAY_RA: list.map((x) => formatDateDisplay(x.NGAY_RA)).join(' | '),
        LOAI_LOI: 'XML1 trùng MA_LK bất thường',
        NOI_DUNG_LOI: `MA_LK "${maLk}" xuất hiện ${list.length} lần trong XML1 (dòng: ${rowList}). Phần mềm không tự động ghép ngẫu nhiên với XML3; cần xác minh cấu trúc hồ sơ.`,
        GIA_TRI_THUC_TE: `Số bản ghi XML1 cùng MA_LK: ${list.length} (Dòng ${rowList})`,
        DIEU_KIEN_KIEM_TRA:
          'Mỗi MA_LK trong XML1 phải là duy nhất để liên kết 1-nhiều với XML3',
        DONG_XML1: rowList,
        DONG_XML3: '-',
        sourceRecordKey: `xml1_dup:${maLk}`,
        xml1Raw: list[0].raw,
        groupMembers,
      });

      list.forEach((x) =>
        markRecordSeverity(`xml1:${x.excelRow}`, 'NHOM_2_CANH_BAO')
      );
    }
  }

  // =========================================================================
  // PHASE 2: Iterate XML3 Rows — Link, Machine Code, Time Pairs, Bed 4h Gap, Supply Filter
  // =========================================================================
  reportProgress(25, 'Đang đối chiếu từng dòng dịch vụ XML3 với XML1...');
  checkAbort(signal);

  // Rule 1: Same MA_BAC_SI + same NGAY_YL across >= 2 different patients (XML2 Thuốc & XML3 DVKT, excluding Giường & Khí dung)
  type DoctorOrderEntry =
    | { source: 'XML3'; row: Xml3Row; xml1?: Xml1Row }
    | { source: 'XML2'; row: Xml2Row; xml1?: Xml1Row };
  const doctorOrderMap = new Map<string, DoctorOrderEntry[]>();

  // Rule 2: Same NGUOI_THUC_HIEN + same NGAY_TH_YL across >= 2 different patients (excluding Giường)
  const performerExecMap = new Map<
    string,
    Array<{ row: Xml3Row; xml1?: Xml1Row }>
  >();

  interface BedStayRecord {
    maLk: string;
    hoTen: string;
    maBn: string;
    maKhoa: string;
    maGiuong: string;
    ngayVaoMs: number;
    ngayRaMs: number;
    ngayVaoFmt: string;
    ngayRaFmt: string;
    xml1RowNum: number;
    xml3Rows: Xml3Row[];
  }
  const bedGroupMap = new Map<string, Map<string, BedStayRecord>>();

  const thresholdMs = config.maxResultToDischargeHours * 3600 * 1000;
  const totalXml3 = xml3Rows.length;

  for (let i = 0; i < totalXml3; i++) {
    if (i % 1000 === 0) {
      checkAbort(signal);
      const pct = 25 + Math.round((i / Math.max(totalXml3, 1)) * 45);
      reportProgress(
        pct,
        `Đang kiểm tra XML3 (${i.toLocaleString('vi-VN')} / ${totalXml3.toLocaleString('vi-VN')} dòng)...`
      );
      await yieldToEventLoop();
    }

    const r3 = xml3Rows[i];
    const r3Key = `xml3:${r3.excelRow}`;

    const xml1Candidates = r3.MA_LK ? xml1ByMaLk.get(r3.MA_LK) : undefined;
    const isUniqueXml1Link = Boolean(
      xml1Candidates && xml1Candidates.length === 1
    );
    const linkedXml1 = isUniqueXml1Link ? xml1Candidates![0] : undefined;

    const hoTen =
      linkedXml1?.HO_TEN ||
      (duplicatedXml1MaLk.has(r3.MA_LK) ? '(XML1 trùng MA_LK)' : '-');
    const maBn = linkedXml1?.MA_BN || '-';
    const displayMaKhoa = r3.MA_KHOA || linkedXml1?.MA_KHOA || '-';
    const dongXml1 = linkedXml1
      ? String(linkedXml1.excelRow)
      : xml1Candidates && xml1Candidates.length > 1
        ? xml1Candidates.map((x) => x.excelRow).join(', ')
        : '-';
    const dongXml3 = String(r3.excelRow);

    const commonXml3Fields = {
      MA_BAC_SI: r3.MA_BAC_SI || '-',
      NGUOI_THUC_HIEN: r3.NGUOI_THUC_HIEN || '-',
      TEN_VAT_TU: r3.TEN_VAT_TU || '-',
    };

    const baseDates = {
      NGAY_VAO: linkedXml1 ? formatDateDisplay(linkedXml1.NGAY_VAO) : '-',
      NGAY_YL: formatDateDisplay(r3.NGAY_YL),
      NGAY_TH_YL: formatDateDisplay(r3.NGAY_TH_YL),
      NGAY_KQ: formatDateDisplay(r3.NGAY_KQ),
      NGAY_RA: linkedXml1 ? formatDateDisplay(linkedXml1.NGAY_RA) : '-',
    };

    // 1) Link Validation
    if (!r3.MA_LK) {
      pushIssue({
        category: 'THIEU_DU_LIEU',
        severity: 'NHOM_3_THIEU_DU_LIEU',
        HO_TEN: '-',
        MA_BN: '-',
        MA_LK: '(Trống)',
        MA_KHOA: r3.MA_KHOA || '-',
        MA_GIUONG: r3.MA_GIUONG || '-',
        TEN_DICH_VU: r3.TEN_DICH_VU || '-',
        MA_DICH_VU: r3.MA_DICH_VU || '-',
        MA_MAY: r3.MA_MAY || '-',
        MA_MAY_3176: r3.MA_MAY_3176 || '-',
        ...commonXml3Fields,
        ...baseDates,
        LOAI_LOI: 'XML3 thiếu MA_LK',
        NOI_DUNG_LOI:
          'Dòng dịch vụ XML3 bị bỏ trống trường MA_LK nên không thể liên kết với XML1.',
        GIA_TRI_THUC_TE: 'MA_LK = (Trống)',
        DIEU_KIEN_KIEM_TRA: 'MA_LK trong XML3 phải có dữ liệu',
        DONG_XML1: '-',
        DONG_XML3: dongXml3,
        sourceRecordKey: r3Key,
        xml3Raw: r3.raw,
      });
    } else if (!xml1Candidates || xml1Candidates.length === 0) {
      pushIssue({
        category: 'BAT_THUONG_LIEN_KET',
        severity: 'NHOM_1_LOI',
        HO_TEN: '-',
        MA_BN: '-',
        MA_LK: r3.MA_LK,
        MA_KHOA: r3.MA_KHOA || '-',
        MA_GIUONG: r3.MA_GIUONG || '-',
        TEN_DICH_VU: r3.TEN_DICH_VU || '-',
        MA_DICH_VU: r3.MA_DICH_VU || '-',
        MA_MAY: r3.MA_MAY || '-',
        MA_MAY_3176: r3.MA_MAY_3176 || '-',
        ...commonXml3Fields,
        ...baseDates,
        LOAI_LOI: 'MA_LK không tồn tại trong XML1',
        NOI_DUNG_LOI: `Dòng dịch vụ XML3 có MA_LK "${r3.MA_LK}" nhưng không tìm thấy bản ghi tương ứng trong file XML1.`,
        GIA_TRI_THUC_TE: `MA_LK = ${r3.MA_LK} (Không có trong XML1)`,
        DIEU_KIEN_KIEM_TRA: 'MA_LK của XML3 phải tồn tại trong XML1',
        DONG_XML1: 'Không tìm thấy',
        DONG_XML3: dongXml3,
        sourceRecordKey: r3Key,
        xml3Raw: r3.raw,
      });
    } else if (xml1Candidates.length > 1) {
      pushIssue({
        category: 'CAN_XAC_MINH',
        severity: 'NHOM_2_CANH_BAO',
        HO_TEN: hoTen,
        MA_BN: '-',
        MA_LK: r3.MA_LK,
        MA_KHOA: displayMaKhoa,
        MA_GIUONG: r3.MA_GIUONG || '-',
        TEN_DICH_VU: r3.TEN_DICH_VU || '-',
        MA_DICH_VU: r3.MA_DICH_VU || '-',
        MA_MAY: r3.MA_MAY || '-',
        MA_MAY_3176: r3.MA_MAY_3176 || '-',
        ...commonXml3Fields,
        ...baseDates,
        LOAI_LOI: 'Không thể ghép nối do XML1 trùng MA_LK',
        NOI_DUNG_LOI: `XML1 có ${xml1Candidates.length} bản ghi cùng MA_LK "${r3.MA_LK}". Không tự động ghép nối để đối chiếu NGAY_VAO/NGAY_RA.`,
        GIA_TRI_THUC_TE: `XML1 dòng: ${dongXml1}`,
        DIEU_KIEN_KIEM_TRA:
          'Liên kết 1-nhiều giữa XML1 và XML3 theo MA_LK duy nhất',
        DONG_XML1: dongXml1,
        DONG_XML3: dongXml3,
        sourceRecordKey: r3Key,
        xml3Raw: r3.raw,
      });
    }

    const hasKhoaMismatch = Boolean(
      linkedXml1 &&
        linkedXml1.MA_KHOA &&
        r3.MA_KHOA &&
        linkedXml1.MA_KHOA.toUpperCase() !== r3.MA_KHOA.toUpperCase()
    );
    if (hasKhoaMismatch && linkedXml1) {
      pushIssue({
        category: 'CAN_XAC_MINH',
        severity: 'NHOM_2_CANH_BAO',
        HO_TEN: hoTen,
        MA_BN: maBn,
        MA_LK: r3.MA_LK,
        MA_KHOA: `XML1:${linkedXml1.MA_KHOA} / XML3:${r3.MA_KHOA}`,
        MA_GIUONG: r3.MA_GIUONG || '-',
        TEN_DICH_VU: r3.TEN_DICH_VU || '-',
        MA_DICH_VU: r3.MA_DICH_VU || '-',
        MA_MAY: r3.MA_MAY || '-',
        MA_MAY_3176: r3.MA_MAY_3176 || '-',
        ...commonXml3Fields,
        ...baseDates,
        LOAI_LOI: 'Khác biệt MA_KHOA giữa XML1 và XML3',
        NOI_DUNG_LOI: `Mã khoa trong XML1 (${linkedXml1.MA_KHOA}) khác với mã khoa trong XML3 (${r3.MA_KHOA}). Cần xác minh thực tế khoa điều trị/chuyển khoa, phần mềm không tự chọn một giá trị.`,
        GIA_TRI_THUC_TE: `XML1 MA_KHOA = ${linkedXml1.MA_KHOA} | XML3 MA_KHOA = ${r3.MA_KHOA}`,
        DIEU_KIEN_KIEM_TRA:
          'Đối chiếu tính nhất quán MA_KHOA giữa XML1 và XML3',
        DONG_XML1: dongXml1,
        DONG_XML3: dongXml3,
        sourceRecordKey: r3Key,
        xml1Raw: linkedXml1.raw,
        xml3Raw: r3.raw,
      });
    }

    // 2) XML3 Completeness & Excluded Supply Filter (TEN_VAT_TU: Găng tay / Khẩu trang)
    const isMedicalSupplyRow = Boolean(
      r3.TEN_VAT_TU && r3.TEN_VAT_TU.trim() !== ''
    );

    if (isMedicalSupplyRow && isExcludedSupply(r3.TEN_VAT_TU)) {
      pushIssue({
        category: 'THIEU_DU_LIEU',
        severity: 'NHOM_1_LOI',
        HO_TEN: hoTen,
        MA_BN: maBn,
        MA_LK: r3.MA_LK || '-',
        MA_KHOA: displayMaKhoa,
        MA_GIUONG: r3.MA_GIUONG || '-',
        TEN_DICH_VU: r3.TEN_DICH_VU || '-',
        MA_DICH_VU: r3.MA_DICH_VU || '-',
        MA_MAY: r3.MA_MAY || '-',
        MA_MAY_3176: r3.MA_MAY_3176 || '-',
        ...commonXml3Fields,
        ...baseDates,
        LOAI_LOI: 'TEN_VAT_TU chứa Găng tay / Khẩu trang',
        NOI_DUNG_LOI: `Cột TEN_VAT_TU có tên "${r3.TEN_VAT_TU}" (găng tay hoặc khẩu trang) – cần rà soát loại trừ. Các vật tư khác như bơm tiêm, kim tiêm được bỏ qua.`,
        GIA_TRI_THUC_TE: `TEN_VAT_TU = ${r3.TEN_VAT_TU}`,
        DIEU_KIEN_KIEM_TRA:
          'Chỉ kiểm tra găng tay hoặc khẩu trang (bỏ qua bơm tiêm, kim tiêm và các vật tư khác)',
        DONG_XML1: dongXml1,
        DONG_XML3: dongXml3,
        sourceRecordKey: r3Key,
        xml1Raw: linkedXml1?.raw,
        xml3Raw: r3.raw,
      });
    }

    // Đối với dòng vật tư y tế (có TEN_VAT_TU), để trống TEN_DICH_VU là hợp lệ
    if (!r3.TEN_DICH_VU && !isMedicalSupplyRow) {
      pushIssue({
        category: 'THIEU_DU_LIEU',
        severity: 'NHOM_3_THIEU_DU_LIEU',
        HO_TEN: hoTen,
        MA_BN: maBn,
        MA_LK: r3.MA_LK || '-',
        MA_KHOA: displayMaKhoa,
        MA_GIUONG: r3.MA_GIUONG || '-',
        TEN_DICH_VU: '(Trống)',
        MA_DICH_VU: r3.MA_DICH_VU || '-',
        MA_MAY: r3.MA_MAY || '-',
        MA_MAY_3176: r3.MA_MAY_3176 || '-',
        ...commonXml3Fields,
        ...baseDates,
        LOAI_LOI: 'XML3 thiếu TEN_DICH_VU',
        NOI_DUNG_LOI: 'Dòng dịch vụ XML3 bị bỏ trống tên dịch vụ (TEN_DICH_VU).',
        GIA_TRI_THUC_TE: 'TEN_DICH_VU = (Trống)',
        DIEU_KIEN_KIEM_TRA: 'TEN_DICH_VU phải có dữ liệu',
        DONG_XML1: dongXml1,
        DONG_XML3: dongXml3,
        sourceRecordKey: r3Key,
        xml1Raw: linkedXml1?.raw,
        xml3Raw: r3.raw,
      });
    }

    if (r3.NGAY_YL.status !== 'valid') {
      pushIssue({
        category: 'THIEU_DU_LIEU',
        severity: 'NHOM_3_THIEU_DU_LIEU',
        HO_TEN: hoTen,
        MA_BN: maBn,
        MA_LK: r3.MA_LK || '-',
        MA_KHOA: displayMaKhoa,
        MA_GIUONG: r3.MA_GIUONG || '-',
        TEN_DICH_VU: r3.TEN_DICH_VU || '-',
        MA_DICH_VU: r3.MA_DICH_VU || '-',
        MA_MAY: r3.MA_MAY || '-',
        MA_MAY_3176: r3.MA_MAY_3176 || '-',
        ...commonXml3Fields,
        ...baseDates,
        LOAI_LOI:
          r3.NGAY_YL.status === 'missing'
            ? 'XML3 thiếu NGAY_YL'
            : 'XML3 sai định dạng NGAY_YL',
        NOI_DUNG_LOI:
          r3.NGAY_YL.status === 'missing'
            ? 'Thiếu dữ liệu NGAY_YL – chưa đủ căn cứ để kiểm tra các cặp thời gian liên quan và trùng y lệnh.'
            : `Giá trị NGAY_YL không đúng định dạng ngày giờ: "${r3.NGAY_YL.rawDisplay}".`,
        GIA_TRI_THUC_TE: `NGAY_YL = ${r3.NGAY_YL.rawDisplay || '(Trống)'}`,
        DIEU_KIEN_KIEM_TRA: 'NGAY_YL phải có dữ liệu và đúng định dạng ngày giờ',
        DONG_XML1: dongXml1,
        DONG_XML3: dongXml3,
        sourceRecordKey: r3Key,
        xml1Raw: linkedXml1?.raw,
        xml3Raw: r3.raw,
      });
    }

    if (r3.NGAY_TH_YL.status !== 'valid') {
      pushIssue({
        category: 'THIEU_DU_LIEU',
        severity: 'NHOM_3_THIEU_DU_LIEU',
        HO_TEN: hoTen,
        MA_BN: maBn,
        MA_LK: r3.MA_LK || '-',
        MA_KHOA: displayMaKhoa,
        MA_GIUONG: r3.MA_GIUONG || '-',
        TEN_DICH_VU: r3.TEN_DICH_VU || '-',
        MA_DICH_VU: r3.MA_DICH_VU || '-',
        MA_MAY: r3.MA_MAY || '-',
        MA_MAY_3176: r3.MA_MAY_3176 || '-',
        ...commonXml3Fields,
        ...baseDates,
        LOAI_LOI:
          r3.NGAY_TH_YL.status === 'missing'
            ? 'XML3 thiếu NGAY_TH_YL'
            : 'XML3 sai định dạng NGAY_TH_YL',
        NOI_DUNG_LOI:
          r3.NGAY_TH_YL.status === 'missing'
            ? 'Thiếu dữ liệu NGAY_TH_YL – chưa đủ căn cứ để kiểm tra các cặp thời gian thực hiện và trùng thời điểm.'
            : `Giá trị NGAY_TH_YL không đúng định dạng ngày giờ: "${r3.NGAY_TH_YL.rawDisplay}".`,
        GIA_TRI_THUC_TE: `NGAY_TH_YL = ${r3.NGAY_TH_YL.rawDisplay || '(Trống)'}`,
        DIEU_KIEN_KIEM_TRA:
          'NGAY_TH_YL phải có dữ liệu và đúng định dạng ngày giờ',
        DONG_XML1: dongXml1,
        DONG_XML3: dongXml3,
        sourceRecordKey: r3Key,
        xml1Raw: linkedXml1?.raw,
        xml3Raw: r3.raw,
      });
    }

    // Đối với dòng vật tư y tế (có TEN_VAT_TU), không bắt buộc có NGAY_KQ (giờ kết quả)
    if (
      r3.NGAY_KQ.status !== 'valid' &&
      !(isMedicalSupplyRow && r3.NGAY_KQ.status === 'missing')
    ) {
      pushIssue({
        category: 'THIEU_DU_LIEU',
        severity: 'NHOM_3_THIEU_DU_LIEU',
        HO_TEN: hoTen,
        MA_BN: maBn,
        MA_LK: r3.MA_LK || '-',
        MA_KHOA: displayMaKhoa,
        MA_GIUONG: r3.MA_GIUONG || '-',
        TEN_DICH_VU: r3.TEN_DICH_VU || '-',
        MA_DICH_VU: r3.MA_DICH_VU || '-',
        MA_MAY: r3.MA_MAY || '-',
        MA_MAY_3176: r3.MA_MAY_3176 || '-',
        ...commonXml3Fields,
        ...baseDates,
        LOAI_LOI:
          r3.NGAY_KQ.status === 'missing'
            ? 'XML3 thiếu NGAY_KQ'
            : 'XML3 sai định dạng NGAY_KQ',
        NOI_DUNG_LOI:
          r3.NGAY_KQ.status === 'missing'
            ? 'Thiếu dữ liệu NGAY_KQ – chưa đủ căn cứ để kiểm tra trình tự kết quả và khoảng cách thời gian ra viện.'
            : `Giá trị NGAY_KQ không đúng định dạng ngày giờ: "${r3.NGAY_KQ.rawDisplay}".`,
        GIA_TRI_THUC_TE: `NGAY_KQ = ${r3.NGAY_KQ.rawDisplay || '(Trống)'}`,
        DIEU_KIEN_KIEM_TRA: 'NGAY_KQ phải có dữ liệu và đúng định dạng ngày giờ',
        DONG_XML1: dongXml1,
        DONG_XML3: dongXml3,
        sourceRecordKey: r3Key,
        xml1Raw: linkedXml1?.raw,
        xml3Raw: r3.raw,
      });
    }

    // 3) Machine Code Check (MA_MAY)
    if (
      config.enableMachineCodeCheck &&
      config.machineRules.length > 0 &&
      r3.TEN_DICH_VU
    ) {
      const matchedRule = matchesMachineCatalog(
        r3.TEN_DICH_VU,
        config.machineRules
      );
      if (matchedRule) {
        if (!r3.MA_MAY || r3.MA_MAY.trim() === '') {
          pushIssue({
            category: 'LOI_MA_MAY',
            severity: 'NHOM_1_LOI',
            HO_TEN: hoTen,
            MA_BN: maBn,
            MA_LK: r3.MA_LK || '-',
            MA_KHOA: displayMaKhoa,
            MA_GIUONG: r3.MA_GIUONG || '-',
            TEN_DICH_VU: r3.TEN_DICH_VU,
            MA_DICH_VU: r3.MA_DICH_VU || '-',
            MA_MAY: '(Trống)',
            MA_MAY_3176: r3.MA_MAY_3176 || '(Trống)',
            ...commonXml3Fields,
            ...baseDates,
            LOAI_LOI: 'Thiếu mã máy (MA_MAY)',
            NOI_DUNG_LOI:
              'Dịch vụ thuộc danh mục bắt buộc khai báo mã máy nhưng trường MA_MAY đang bị bỏ trống.',
            GIA_TRI_THUC_TE: `MA_MAY = (Trống) | MA_MAY_3176 = ${r3.MA_MAY_3176 || '(Trống)'}`,
            DIEU_KIEN_KIEM_TRA: `Khớp danh mục bắt buộc mã máy ("${matchedRule.serviceName}") -> MA_MAY không được trống`,
            DONG_XML1: dongXml1,
            DONG_XML3: dongXml3,
            sourceRecordKey: r3Key,
            xml1Raw: linkedXml1?.raw,
            xml3Raw: r3.raw,
          });
        }

        if (
          config.enableMaMay3176Check &&
          (!r3.MA_MAY_3176 || r3.MA_MAY_3176.trim() === '')
        ) {
          pushIssue({
            category: 'LOI_MA_MAY',
            severity: 'NHOM_2_CANH_BAO',
            HO_TEN: hoTen,
            MA_BN: maBn,
            MA_LK: r3.MA_LK || '-',
            MA_KHOA: displayMaKhoa,
            MA_GIUONG: r3.MA_GIUONG || '-',
            TEN_DICH_VU: r3.TEN_DICH_VU,
            MA_DICH_VU: r3.MA_DICH_VU || '-',
            MA_MAY: r3.MA_MAY || '(Trống)',
            MA_MAY_3176: '(Trống)',
            ...commonXml3Fields,
            ...baseDates,
            LOAI_LOI: 'Thiếu trường bổ sung MA_MAY_3176',
            NOI_DUNG_LOI:
              'Dịch vụ thuộc danh mục bắt buộc khai báo mã máy đang bị bỏ trống trường bổ sung MA_MAY_3176 (theo cấu hình kiểm tra riêng).',
            GIA_TRI_THUC_TE: `MA_MAY = ${r3.MA_MAY || '(Trống)'} | MA_MAY_3176 = (Trống)`,
            DIEU_KIEN_KIEM_TRA:
              'Cấu hình kiểm tra riêng MA_MAY_3176 không được bỏ trống',
            DONG_XML1: dongXml1,
            DONG_XML3: dongXml3,
            sourceRecordKey: r3Key,
            xml1Raw: linkedXml1?.raw,
            xml3Raw: r3.raw,
          });
        }
      }
    }

    // 4) Chronological Time Pair Checks (Pairs 1, 2, 3, 5, 6, 7, 8, 9, 10)
    if (config.enableTimeOrderCheck) {
      const vaoMs =
        linkedXml1?.NGAY_VAO.status === 'valid'
          ? linkedXml1.NGAY_VAO.timestampMs
          : null;
      const raMs =
        linkedXml1?.NGAY_RA.status === 'valid'
          ? linkedXml1.NGAY_RA.timestampMs
          : null;
      const ylMs =
        r3.NGAY_YL.status === 'valid' ? r3.NGAY_YL.timestampMs : null;
      const thMs =
        r3.NGAY_TH_YL.status === 'valid' ? r3.NGAY_TH_YL.timestampMs : null;
      const kqMs =
        r3.NGAY_KQ.status === 'valid' ? r3.NGAY_KQ.timestampMs : null;

      const emitTimeError = (
        pairCode: string,
        pairTitle: string,
        message: string,
        actualValues: string,
        condition: string
      ) => {
        pushIssue({
          category: 'LOI_THOI_GIAN',
          severity: 'NHOM_1_LOI',
          HO_TEN: hoTen,
          MA_BN: maBn,
          MA_LK: r3.MA_LK || '-',
          MA_KHOA: displayMaKhoa,
          MA_GIUONG: r3.MA_GIUONG || '-',
          TEN_DICH_VU: r3.TEN_DICH_VU || '-',
          MA_DICH_VU: r3.MA_DICH_VU || '-',
          MA_MAY: r3.MA_MAY || '-',
          MA_MAY_3176: r3.MA_MAY_3176 || '-',
          ...commonXml3Fields,
          ...baseDates,
          LOAI_LOI: pairTitle,
          NOI_DUNG_LOI: message,
          GIA_TRI_THUC_TE: actualValues,
          DIEU_KIEN_KIEM_TRA: condition,
          DONG_XML1: dongXml1,
          DONG_XML3: dongXml3,
          sourceRecordKey: r3Key,
          xml1Raw: linkedXml1?.raw,
          xml3Raw: r3.raw,
          timePairCode: pairCode,
        });
      };

      if (vaoMs !== null && ylMs !== null && ylMs < vaoMs) {
        emitTimeError(
          'CAP_1',
          'Cặp 1: NGAY_VAO và NGAY_YL',
          'Lỗi y lệnh trước nhập viện.',
          `NGAY_VAO: ${baseDates.NGAY_VAO} | NGAY_YL: ${baseDates.NGAY_YL}`,
          'NGAY_VAO <= NGAY_YL'
        );
      }

      if (vaoMs !== null && thMs !== null && thMs < vaoMs) {
        emitTimeError(
          'CAP_2',
          'Cặp 2: NGAY_VAO và NGAY_TH_YL',
          'Lỗi thực hiện trước nhập viện.',
          `NGAY_VAO: ${baseDates.NGAY_VAO} | NGAY_TH_YL: ${baseDates.NGAY_TH_YL}`,
          'NGAY_VAO <= NGAY_TH_YL'
        );
      }

      if (vaoMs !== null && kqMs !== null && kqMs < vaoMs) {
        emitTimeError(
          'CAP_3',
          'Cặp 3: NGAY_VAO và NGAY_KQ',
          'Lỗi kết quả trước nhập viện.',
          `NGAY_VAO: ${baseDates.NGAY_VAO} | NGAY_KQ: ${baseDates.NGAY_KQ}`,
          'NGAY_VAO <= NGAY_KQ'
        );
      }

      if (ylMs !== null && thMs !== null && thMs < ylMs) {
        emitTimeError(
          'CAP_5',
          'Cặp 5: NGAY_YL và NGAY_TH_YL',
          'Lỗi thực hiện trước y lệnh.',
          `NGAY_YL: ${baseDates.NGAY_YL} | NGAY_TH_YL: ${baseDates.NGAY_TH_YL}`,
          'NGAY_YL <= NGAY_TH_YL'
        );
      }

      if (ylMs !== null && kqMs !== null && kqMs < ylMs) {
        emitTimeError(
          'CAP_6',
          'Cặp 6: NGAY_YL và NGAY_KQ',
          'Lỗi kết quả trước y lệnh.',
          `NGAY_YL: ${baseDates.NGAY_YL} | NGAY_KQ: ${baseDates.NGAY_KQ}`,
          'NGAY_YL <= NGAY_KQ'
        );
      }

      if (ylMs !== null && raMs !== null && ylMs > raMs) {
        emitTimeError(
          'CAP_7',
          'Cặp 7: NGAY_YL và NGAY_RA',
          'Lỗi y lệnh sau ra viện.',
          `NGAY_YL: ${baseDates.NGAY_YL} | NGAY_RA: ${baseDates.NGAY_RA}`,
          'NGAY_YL <= NGAY_RA'
        );
      }

      if (thMs !== null && kqMs !== null && thMs >= kqMs) {
        emitTimeError(
          'CAP_8',
          'Cặp 8: NGAY_TH_YL và NGAY_KQ',
          'Lỗi kết quả không sau thời điểm thực hiện.',
          `NGAY_TH_YL: ${baseDates.NGAY_TH_YL} | NGAY_KQ: ${baseDates.NGAY_KQ}`,
          'NGAY_TH_YL < NGAY_KQ'
        );
      }

      if (thMs !== null && raMs !== null && thMs > raMs) {
        emitTimeError(
          'CAP_9',
          'Cặp 9: NGAY_TH_YL và NGAY_RA',
          'Lỗi thực hiện sau ra viện.',
          `NGAY_TH_YL: ${baseDates.NGAY_TH_YL} | NGAY_RA: ${baseDates.NGAY_RA}`,
          'NGAY_TH_YL <= NGAY_RA'
        );
      }

      if (kqMs !== null && raMs !== null && kqMs > raMs) {
        emitTimeError(
          'CAP_10',
          'Cặp 10: NGAY_KQ và NGAY_RA',
          'Lỗi kết quả sau ra viện.',
          `NGAY_KQ: ${baseDates.NGAY_KQ} | NGAY_RA: ${baseDates.NGAY_RA}`,
          'NGAY_KQ <= NGAY_RA'
        );
      }
    }

    // 5) Check Bed Departure NGAY_KQ to NGAY_RA > N Hours ONLY for "Giường nội khoa" on Discharge Date
    if (
      config.enableMaxResultToDischargeCheck &&
      r3.TEN_DICH_VU &&
      isInternalMedicineBedService(r3.TEN_DICH_VU) &&
      linkedXml1 &&
      linkedXml1.NGAY_RA.status === 'valid' &&
      r3.NGAY_KQ.status === 'valid' &&
      linkedXml1.NGAY_RA.timestampMs !== null &&
      r3.NGAY_KQ.timestampMs !== null &&
      isSameCalendarDay(r3.NGAY_KQ.timestampMs, linkedXml1.NGAY_RA.timestampMs)
    ) {
      const diffMs = linkedXml1.NGAY_RA.timestampMs - r3.NGAY_KQ.timestampMs;
      if (diffMs >= 0 && diffMs > thresholdMs) {
        const diffHours = Number((diffMs / 3600000).toFixed(4));
        const durationStr = formatDurationExact(diffMs);
        pushIssue({
          category: 'VUOT_4_GIO',
          severity: 'NHOM_2_CANH_BAO',
          HO_TEN: hoTen,
          MA_BN: maBn,
          MA_LK: r3.MA_LK,
          MA_KHOA: displayMaKhoa,
          MA_GIUONG: r3.MA_GIUONG || '-',
          TEN_DICH_VU: r3.TEN_DICH_VU,
          MA_DICH_VU: r3.MA_DICH_VU || '-',
          MA_MAY: r3.MA_MAY || '-',
          MA_MAY_3176: r3.MA_MAY_3176 || '-',
          ...commonXml3Fields,
          ...baseDates,
          LOAI_LOI: `Giường nội khoa: Giờ rời giường đến lúc ra viện vượt quá ${config.maxResultToDischargeHours} giờ`,
          NOI_DUNG_LOI: `Dịch vụ giường nội khoa ngày xuất viện có khoảng cách từ giờ rời giường (NGAY_KQ: ${baseDates.NGAY_KQ}) đến giờ ra viện (NGAY_RA: ${baseDates.NGAY_RA}) là ${durationStr} (${diffHours.toFixed(2)} giờ), vượt quá ${config.maxResultToDischargeHours} giờ.`,
          GIA_TRI_THUC_TE: `Chênh lệch: ${durationStr} (NGAY_KQ: ${baseDates.NGAY_KQ} -> NGAY_RA: ${baseDates.NGAY_RA})`,
          DIEU_KIEN_KIEM_TRA: `Chỉ áp dụng dịch vụ "Giường nội khoa" ngày xuất viện: NGAY_RA - NGAY_KQ <= ${config.maxResultToDischargeHours} giờ`,
          DONG_XML1: dongXml1,
          DONG_XML3: dongXml3,
          sourceRecordKey: r3Key,
          xml1Raw: linkedXml1.raw,
          xml3Raw: r3.raw,
          diffHours,
        });
      }
    }

    // 6) Collect for Rule 1: Duplicate Doctor Order (MA_BAC_SI + NGAY_YL across different patients, excluding Giường & Khí dung)
    if (
      config.enableDuplicateOrderCheck &&
      r3.MA_BAC_SI &&
      r3.NGAY_YL.status === 'valid' &&
      r3.NGAY_YL.timestampMs !== null &&
      !isBedService(r3.TEN_DICH_VU) &&
      !isNebulizerService(r3.TEN_DICH_VU)
    ) {
      const docKey = `${r3.MA_BAC_SI.trim()}||${r3.NGAY_YL.timestampMs}`;
      const existing = doctorOrderMap.get(docKey);
      if (existing) {
        existing.push({ source: 'XML3', row: r3, xml1: linkedXml1 });
      } else {
        doctorOrderMap.set(docKey, [
          { source: 'XML3', row: r3, xml1: linkedXml1 },
        ]);
      }
    }

    // 7) Collect for Rule 2: Simultaneous Performer Execution (NGUOI_THUC_HIEN + NGAY_TH_YL across different patients, excluding Giường)
    if (
      config.enableSimultaneousExecutionCheck &&
      r3.NGUOI_THUC_HIEN &&
      r3.NGAY_TH_YL.status === 'valid' &&
      r3.NGAY_TH_YL.timestampMs !== null &&
      !isBedService(r3.TEN_DICH_VU)
    ) {
      const perfKey = `${r3.NGUOI_THUC_HIEN.trim()}||${r3.NGAY_TH_YL.timestampMs}`;
      const existing = performerExecMap.get(perfKey);
      if (existing) {
        existing.push({ row: r3, xml1: linkedXml1 });
      } else {
        performerExecMap.set(perfKey, [{ row: r3, xml1: linkedXml1 }]);
      }
    }

    // 8) Collect Bed Service Rows & Check Missing MA_GIUONG
    if (r3.TEN_DICH_VU && isBedService(r3.TEN_DICH_VU)) {
      if (!r3.MA_GIUONG) {
        pushIssue({
          category: 'THIEU_DU_LIEU',
          severity: 'NHOM_3_THIEU_DU_LIEU',
          HO_TEN: hoTen,
          MA_BN: maBn,
          MA_LK: r3.MA_LK || '-',
          MA_KHOA: displayMaKhoa,
          MA_GIUONG: '(Trống)',
          TEN_DICH_VU: r3.TEN_DICH_VU,
          MA_DICH_VU: r3.MA_DICH_VU || '-',
          MA_MAY: r3.MA_MAY || '-',
          MA_MAY_3176: r3.MA_MAY_3176 || '-',
          ...commonXml3Fields,
          ...baseDates,
          LOAI_LOI: 'Thiếu MA_GIUONG đối với dịch vụ giường',
          NOI_DUNG_LOI:
            'Dịch vụ có tên chứa từ "Giường" nhưng trường MA_GIUONG bị bỏ trống – chưa đủ căn cứ kiểm tra trùng giường.',
          GIA_TRI_THUC_TE: 'MA_GIUONG = (Trống)',
          DIEU_KIEN_KIEM_TRA:
            'Dịch vụ giường phải có MA_GIUONG để đối chiếu trùng giường',
          DONG_XML1: dongXml1,
          DONG_XML3: dongXml3,
          sourceRecordKey: r3Key,
          xml1Raw: linkedXml1?.raw,
          xml3Raw: r3.raw,
        });
      } else if (
        config.enableDuplicateBedCheck &&
        linkedXml1 &&
        !hasKhoaMismatch &&
        r3.MA_KHOA &&
        linkedXml1.NGAY_VAO.status === 'valid' &&
        linkedXml1.NGAY_RA.status === 'valid' &&
        linkedXml1.NGAY_VAO.timestampMs !== null &&
        linkedXml1.NGAY_RA.timestampMs !== null &&
        linkedXml1.NGAY_VAO.timestampMs <= linkedXml1.NGAY_RA.timestampMs
      ) {
        const bedGroupKey = `${r3.MA_KHOA}||${r3.MA_GIUONG}`;
        let patientMap = bedGroupMap.get(bedGroupKey);
        if (!patientMap) {
          patientMap = new Map<string, BedStayRecord>();
          bedGroupMap.set(bedGroupKey, patientMap);
        }
        const existingStay = patientMap.get(r3.MA_LK);
        if (existingStay) {
          existingStay.xml3Rows.push(r3);
        } else {
          patientMap.set(r3.MA_LK, {
            maLk: r3.MA_LK,
            hoTen: linkedXml1.HO_TEN || '-',
            maBn: linkedXml1.MA_BN || '-',
            maKhoa: r3.MA_KHOA,
            maGiuong: r3.MA_GIUONG,
            ngayVaoMs: linkedXml1.NGAY_VAO.timestampMs,
            ngayRaMs: linkedXml1.NGAY_RA.timestampMs,
            ngayVaoFmt: linkedXml1.NGAY_VAO.formatted,
            ngayRaFmt: linkedXml1.NGAY_RA.formatted,
            xml1RowNum: linkedXml1.excelRow,
            xml3Rows: [r3],
          });
        }
      }
    }
  }

  // =========================================================================
  // PHASE 2B: Iterate XML2 Rows (Thuốc) — Link to XML1 & Collect for Doctor Order Check
  // =========================================================================
  if (xml2Rows.length > 0) {
    reportProgress(
      70,
      `Đang đối chiếu ${xml2Rows.length.toLocaleString('vi-VN')} dòng thuốc XML2 với XML1...`
    );
    checkAbort(signal);

    for (let i = 0; i < xml2Rows.length; i++) {
      if (i % 1500 === 0) {
        checkAbort(signal);
        await yieldToEventLoop();
      }

      const r2 = xml2Rows[i];
      const r2Key = `xml2:${r2.excelRow}`;
      const xml1Candidates = r2.MA_LK ? xml1ByMaLk.get(r2.MA_LK) : undefined;
      const isUniqueXml1Link = Boolean(
        xml1Candidates && xml1Candidates.length === 1
      );
      const linkedXml1 = isUniqueXml1Link ? xml1Candidates![0] : undefined;

      const hoTen =
        linkedXml1?.HO_TEN ||
        (duplicatedXml1MaLk.has(r2.MA_LK) ? '(XML1 trùng MA_LK)' : '-');
      const maBn = linkedXml1?.MA_BN || '-';
      const displayMaKhoa = r2.MA_KHOA || linkedXml1?.MA_KHOA || '-';
      const itemLabel = r2.TEN_THUOC || r2.MA_THUOC || '(Thuốc XML2)';
      const dongXml1 = linkedXml1
        ? String(linkedXml1.excelRow)
        : xml1Candidates && xml1Candidates.length > 1
          ? xml1Candidates.map((x) => x.excelRow).join(', ')
          : '-';
      const dongXml2 = String(r2.excelRow);

      const baseXml2Dates = {
        NGAY_VAO: linkedXml1 ? formatDateDisplay(linkedXml1.NGAY_VAO) : '-',
        NGAY_YL: formatDateDisplay(r2.NGAY_YL),
        NGAY_TH_YL: formatDateDisplay(r2.NGAY_TH_YL),
        NGAY_KQ: '-',
        NGAY_RA: linkedXml1 ? formatDateDisplay(linkedXml1.NGAY_RA) : '-',
      };

      if (!r2.MA_LK) {
        pushIssue({
          category: 'THIEU_DU_LIEU',
          severity: 'NHOM_3_THIEU_DU_LIEU',
          HO_TEN: '-',
          MA_BN: '-',
          MA_LK: '(Trống)',
          MA_KHOA: r2.MA_KHOA || '-',
          MA_GIUONG: '-',
          TEN_DICH_VU: itemLabel,
          MA_DICH_VU: r2.MA_THUOC || '-',
          MA_MAY: '-',
          MA_MAY_3176: '-',
          MA_BAC_SI: r2.MA_BAC_SI || '-',
          NGUOI_THUC_HIEN: '-',
          TEN_VAT_TU: '-',
          ...baseXml2Dates,
          LOAI_LOI: 'XML2 thiếu MA_LK',
          NOI_DUNG_LOI:
            'Dòng thuốc XML2 bị bỏ trống MA_LK nên không thể liên kết với XML1.',
          GIA_TRI_THUC_TE: 'MA_LK = (Trống)',
          DIEU_KIEN_KIEM_TRA: 'MA_LK trong XML2 phải có dữ liệu',
          DONG_XML1: '-',
          DONG_XML2: dongXml2,
          DONG_XML3: '-',
          NGUON_DU_LIEU: 'XML2 (Thuốc)',
          sourceRecordKey: r2Key,
          xml2Raw: r2.raw,
        });
      } else if (!xml1Candidates || xml1Candidates.length === 0) {
        pushIssue({
          category: 'BAT_THUONG_LIEN_KET',
          severity: 'NHOM_1_LOI',
          HO_TEN: '-',
          MA_BN: '-',
          MA_LK: r2.MA_LK,
          MA_KHOA: r2.MA_KHOA || '-',
          MA_GIUONG: '-',
          TEN_DICH_VU: itemLabel,
          MA_DICH_VU: r2.MA_THUOC || '-',
          MA_MAY: '-',
          MA_MAY_3176: '-',
          MA_BAC_SI: r2.MA_BAC_SI || '-',
          NGUOI_THUC_HIEN: '-',
          TEN_VAT_TU: '-',
          ...baseXml2Dates,
          LOAI_LOI: 'XML2: MA_LK không tồn tại trong XML1',
          NOI_DUNG_LOI: `Dòng thuốc XML2 có MA_LK "${r2.MA_LK}" nhưng không tìm thấy bản ghi tương ứng trong file XML1.`,
          GIA_TRI_THUC_TE: `MA_LK = ${r2.MA_LK} (Không có trong XML1)`,
          DIEU_KIEN_KIEM_TRA: 'MA_LK của XML2 phải tồn tại trong XML1',
          DONG_XML1: 'Không tìm thấy',
          DONG_XML2: dongXml2,
          DONG_XML3: '-',
          NGUON_DU_LIEU: 'XML2 (Thuốc)',
          sourceRecordKey: r2Key,
          xml2Raw: r2.raw,
        });
      } else if (xml1Candidates.length > 1) {
        pushIssue({
          category: 'CAN_XAC_MINH',
          severity: 'NHOM_2_CANH_BAO',
          HO_TEN: hoTen,
          MA_BN: '-',
          MA_LK: r2.MA_LK,
          MA_KHOA: displayMaKhoa,
          MA_GIUONG: '-',
          TEN_DICH_VU: itemLabel,
          MA_DICH_VU: r2.MA_THUOC || '-',
          MA_MAY: '-',
          MA_MAY_3176: '-',
          MA_BAC_SI: r2.MA_BAC_SI || '-',
          NGUOI_THUC_HIEN: '-',
          TEN_VAT_TU: '-',
          ...baseXml2Dates,
          LOAI_LOI: 'XML2: Không thể ghép nối do XML1 trùng MA_LK',
          NOI_DUNG_LOI: `XML1 có ${xml1Candidates.length} bản ghi cùng MA_LK "${r2.MA_LK}". Không tự động ghép nối NGAY_RA cho dòng thuốc XML2.`,
          GIA_TRI_THUC_TE: `XML1 dòng: ${dongXml1} | XML2 dòng: ${dongXml2}`,
          DIEU_KIEN_KIEM_TRA:
            'Liên kết 1-nhiều giữa XML1 và XML2 theo MA_LK duy nhất',
          DONG_XML1: dongXml1,
          DONG_XML2: dongXml2,
          DONG_XML3: '-',
          NGUON_DU_LIEU: 'XML2 (Thuốc)',
          sourceRecordKey: r2Key,
          xml2Raw: r2.raw,
        });
      }

      if (r2.NGAY_YL.status !== 'valid') {
        pushIssue({
          category: 'THIEU_DU_LIEU',
          severity: 'NHOM_3_THIEU_DU_LIEU',
          HO_TEN: hoTen,
          MA_BN: maBn,
          MA_LK: r2.MA_LK || '-',
          MA_KHOA: displayMaKhoa,
          MA_GIUONG: '-',
          TEN_DICH_VU: itemLabel,
          MA_DICH_VU: r2.MA_THUOC || '-',
          MA_MAY: '-',
          MA_MAY_3176: '-',
          MA_BAC_SI: r2.MA_BAC_SI || '-',
          NGUOI_THUC_HIEN: '-',
          TEN_VAT_TU: '-',
          ...baseXml2Dates,
          LOAI_LOI:
            r2.NGAY_YL.status === 'missing'
              ? 'XML2 thiếu NGAY_YL'
              : 'XML2 sai định dạng NGAY_YL',
          NOI_DUNG_LOI:
            r2.NGAY_YL.status === 'missing'
              ? 'Dòng thuốc XML2 thiếu NGAY_YL – chưa đủ căn cứ để kiểm tra trùng y lệnh.'
              : `Giá trị NGAY_YL trong XML2 không đúng định dạng ngày giờ: "${r2.NGAY_YL.rawDisplay}".`,
          GIA_TRI_THUC_TE: `NGAY_YL = ${r2.NGAY_YL.rawDisplay || '(Trống)'}`,
          DIEU_KIEN_KIEM_TRA:
            'NGAY_YL trong XML2 phải có dữ liệu và đúng định dạng ngày giờ',
          DONG_XML1: dongXml1,
          DONG_XML2: dongXml2,
          DONG_XML3: '-',
          NGUON_DU_LIEU: 'XML2 (Thuốc)',
          sourceRecordKey: r2Key,
          xml1Raw: linkedXml1?.raw,
          xml2Raw: r2.raw,
        });
      }

      if (
        config.enableDuplicateOrderCheck &&
        r2.MA_BAC_SI &&
        r2.NGAY_YL.status === 'valid' &&
        r2.NGAY_YL.timestampMs !== null
      ) {
        const docKey = `${r2.MA_BAC_SI.trim()}||${r2.NGAY_YL.timestampMs}`;
        const existing = doctorOrderMap.get(docKey);
        if (existing) {
          existing.push({ source: 'XML2', row: r2, xml1: linkedXml1 });
        } else {
          doctorOrderMap.set(docKey, [
            { source: 'XML2', row: r2, xml1: linkedXml1 },
          ]);
        }
      }
    }
  }

  // =========================================================================
  // PHASE 3: Rule 1 — Duplicate Doctor Order (MA_BAC_SI + NGAY_YL across XML2 & XML3)
  // =========================================================================
  reportProgress(
    75,
    'Đang phân tích trùng y lệnh theo bác sĩ (MA_BAC_SI + NGAY_YL) trên XML2 & XML3...'
  );
  checkAbort(signal);
  await yieldToEventLoop();

  for (const [, items] of doctorOrderMap.entries()) {
    if (items.length < 2) continue;

    // Distinct patients by HO_TEN (fallback to MA_LK if HO_TEN absent)
    const distinctPatients = new Set<string>();
    const patientNames = new Set<string>();
    const maLkSet = new Set<string>();

    items.forEach(({ row, xml1 }) => {
      const name = xml1?.HO_TEN?.trim() || '';
      const patId = name ? name.toLowerCase() : row.MA_LK;
      if (patId) distinctPatients.add(patId);
      if (name) patientNames.add(name);
      if (row.MA_LK) maLkSet.add(row.MA_LK);
    });

    if (distinctPatients.size < 2) continue;

    const first = items[0];
    const hasXml2 = items.some((x) => x.source === 'XML2');
    const hasXml3 = items.some((x) => x.source === 'XML3');
    const sourceSummary =
      hasXml2 && hasXml3
        ? 'XML2 + XML3 (Thuốc & DVKT)'
        : hasXml2
          ? 'XML2 (Thuốc)'
          : 'XML3 (DVKT)';

    // Track per-patient NGAY_RA clearly (avoid duplicates for same patient)
    const patientNgayRaMap = new Map<string, string>();
    const groupMembers: GroupPatientDetail[] = items.map((entry) => {
      const { source, row, xml1 } = entry;
      const patientLabel = xml1?.HO_TEN || row.MA_LK || '-';
      const ngayRaFmt = xml1 ? formatDateDisplay(xml1.NGAY_RA) : '(Chưa khớp XML1)';
      if (!patientNgayRaMap.has(patientLabel)) {
        patientNgayRaMap.set(patientLabel, ngayRaFmt);
      }

      if (source === 'XML2') {
        const drugName = row.TEN_THUOC || row.MA_THUOC || '(Thuốc XML2)';
        return {
          HO_TEN: xml1?.HO_TEN || '-',
          MA_BN: xml1?.MA_BN || '-',
          MA_LK: row.MA_LK || '-',
          MA_KHOA: row.MA_KHOA || xml1?.MA_KHOA || '-',
          STT: row.STT || '-',
          NGUON_DU_LIEU: 'XML2',
          MA_MUC: row.MA_THUOC || '-',
          MA_BAC_SI: row.MA_BAC_SI,
          TEN_DICH_VU: drugName,
          NGAY_VAO: xml1 ? formatDateDisplay(xml1.NGAY_VAO) : '-',
          NGAY_RA: ngayRaFmt,
          NGAY_YL: row.NGAY_YL.formatted,
          NGAY_TH_YL: formatDateDisplay(row.NGAY_TH_YL),
          DONG_XML1: xml1 ? String(xml1.excelRow) : '-',
          DONG_XML2: String(row.excelRow),
          DONG_XML3: '-',
        };
      }

      return {
        HO_TEN: xml1?.HO_TEN || '-',
        MA_BN: xml1?.MA_BN || '-',
        MA_LK: row.MA_LK || '-',
        MA_KHOA: row.MA_KHOA || xml1?.MA_KHOA || '-',
        STT: row.STT || '-',
        NGUON_DU_LIEU: 'XML3',
        MA_MUC: row.MA_DICH_VU || '-',
        MA_BAC_SI: row.MA_BAC_SI,
        TEN_DICH_VU: row.TEN_DICH_VU || '-',
        NGAY_VAO: xml1 ? formatDateDisplay(xml1.NGAY_VAO) : '-',
        NGAY_RA: ngayRaFmt,
        NGAY_YL: row.NGAY_YL.formatted,
        NGAY_TH_YL: formatDateDisplay(row.NGAY_TH_YL),
        DONG_XML1: xml1 ? String(xml1.excelRow) : '-',
        DONG_XML2: '-',
        DONG_XML3: String(row.excelRow),
      };
    });

    const ngayRaSummary = Array.from(patientNgayRaMap.entries())
      .map(([name, ra], idx) => `BN${idx + 1} (${name}): ${ra}`)
      .join(' | ');

    const drugNames = Array.from(
      new Set(
        items
          .filter((x): x is { source: 'XML2'; row: Xml2Row; xml1?: Xml1Row } => x.source === 'XML2')
          .map((x) => x.row.TEN_THUOC || x.row.MA_THUOC)
          .filter(Boolean)
      )
    );
    const serviceNames = Array.from(
      new Set(
        items
          .filter((x): x is { source: 'XML3'; row: Xml3Row; xml1?: Xml1Row } => x.source === 'XML3')
          .map((x) => x.row.TEN_DICH_VU)
          .filter(Boolean)
      )
    );

    const trungNhungGiParts: string[] = [];
    if (drugNames.length > 0) {
      trungNhungGiParts.push(`Thuốc (XML2): ${drugNames.join('; ')}`);
    }
    if (serviceNames.length > 0) {
      trungNhungGiParts.push(`DVKT (XML3): ${serviceNames.join('; ')}`);
    }
    const trungNhungGi = trungNhungGiParts.join(' | ') || '-';

    const choNao = groupMembers
      .map((m) => {
        const srcTag =
          m.NGUON_DU_LIEU === 'XML2'
            ? `XML2 dòng ${m.DONG_XML2}`
            : `XML3 dòng ${m.DONG_XML3}`;
        return `${srcTag} (${m.MA_KHOA} - ${m.HO_TEN !== '-' ? m.HO_TEN : m.MA_LK})`;
      })
      .join(' | ');

    const dongXml1All =
      Array.from(
        new Set(groupMembers.map((m) => m.DONG_XML1).filter((x) => x !== '-'))
      ).join(', ') || '-';
    const dongXml2All =
      Array.from(
        new Set(
          groupMembers
            .map((m) => m.DONG_XML2 || '-')
            .filter((x) => x !== '-')
        )
      ).join(', ') || '-';
    const dongXml3All =
      Array.from(
        new Set(groupMembers.map((m) => m.DONG_XML3).filter((x) => x !== '-'))
      ).join(', ') || '-';

    const combinedItemsList = Array.from(
      new Set([...drugNames, ...serviceNames])
    ).join('; ');
    const khoasList = Array.from(
      new Set(
        items
          .map((x) => x.row.MA_KHOA || x.xml1?.MA_KHOA || '')
          .filter(Boolean)
      )
    ).join(', ');
    const maMucList = Array.from(
      new Set(
        items
          .map((x) => (x.source === 'XML2' ? x.row.MA_THUOC : x.row.MA_DICH_VU))
          .filter(Boolean)
      )
    ).join(', ');
    const maMayList = Array.from(
      new Set(
        items
          .filter((x): x is { source: 'XML3'; row: Xml3Row; xml1?: Xml1Row } => x.source === 'XML3')
          .map((x) => x.row.MA_MAY)
          .filter(Boolean)
      )
    ).join(', ');
    const maMay3176List = Array.from(
      new Set(
        items
          .filter((x): x is { source: 'XML3'; row: Xml3Row; xml1?: Xml1Row } => x.source === 'XML3')
          .map((x) => x.row.MA_MAY_3176)
          .filter(Boolean)
      )
    ).join(', ');
    const performerList = Array.from(
      new Set(
        items
          .filter((x): x is { source: 'XML3'; row: Xml3Row; xml1?: Xml1Row } => x.source === 'XML3')
          .map((x) => x.row.NGUOI_THUC_HIEN)
          .filter(Boolean)
      )
    ).join(', ');

    const firstXml2 = items.find(
      (x): x is { source: 'XML2'; row: Xml2Row; xml1?: Xml1Row } =>
        x.source === 'XML2'
    );
    const firstXml3 = items.find(
      (x): x is { source: 'XML3'; row: Xml3Row; xml1?: Xml1Row } =>
        x.source === 'XML3'
    );

    const loaiLoiLabel =
      hasXml2 && hasXml3
        ? 'CẢNH BÁO – TRÙNG Y LỆNH BÁC SĨ (XML2 & XML3)'
        : hasXml2
          ? 'CẢNH BÁO – TRÙNG Y LỆNH THUỐC (XML2)'
          : 'CẢNH BÁO – TRÙNG Y LỆNH BÁC SĨ KHÁC BỆNH NHÂN';

    pushIssue({
      category: 'TRUNG_Y_LENH',
      severity: 'NHOM_2_CANH_BAO',
      HO_TEN:
        Array.from(patientNames).join('; ') ||
        Array.from(maLkSet).join('; '),
      MA_BN: Array.from(new Set(groupMembers.map((m) => m.MA_BN))).join('; '),
      MA_LK: Array.from(maLkSet).join(', '),
      MA_KHOA: khoasList || '-',
      MA_GIUONG: '-',
      TEN_DICH_VU: combinedItemsList || '-',
      MA_DICH_VU: maMucList || '-',
      MA_MAY: maMayList || '-',
      MA_MAY_3176: maMay3176List || '-',
      MA_BAC_SI: first.row.MA_BAC_SI,
      NGUOI_THUC_HIEN: performerList || '-',
      TEN_VAT_TU: '-',
      NGAY_VAO: '-',
      NGAY_YL: first.row.NGAY_YL.formatted,
      NGAY_TH_YL: '-',
      NGAY_KQ: '-',
      NGAY_RA: ngayRaSummary || '-',
      LOAI_LOI: loaiLoiLabel,
      NOI_DUNG_LOI: `Bác sĩ "${first.row.MA_BAC_SI}" ra y lệnh cùng thời điểm ${first.row.NGAY_YL.formatted} cho ${distinctPatients.size} bệnh nhân khác nhau [${sourceSummary}]. Trùng: ${trungNhungGi}. Vị trí: ${choNao}.`,
      GIA_TRI_THUC_TE: `MA_BAC_SI: ${first.row.MA_BAC_SI} | NGAY_YL: ${first.row.NGAY_YL.formatted} | ${distinctPatients.size} BN | Nguồn: ${sourceSummary}`,
      DIEU_KIEN_KIEM_TRA:
        'Cùng MA_BAC_SI và cùng NGAY_YL trên XML2 (Thuốc) và/hoặc XML3 (DVKT) không thể chỉ định cho >= 2 bệnh nhân khác nhau (trừ Giường, Khí dung)',
      DONG_XML1: dongXml1All,
      DONG_XML2: dongXml2All,
      DONG_XML3: dongXml3All,
      NGUON_DU_LIEU: sourceSummary,
      TRUNG_NHUNG_GI: trungNhungGi,
      CHO_NAO: choNao,
      sourceRecordKey:
        first.source === 'XML2'
          ? `xml2:${first.row.excelRow}`
          : `xml3:${first.row.excelRow}`,
      xml1Raw: first.xml1?.raw,
      xml2Raw: firstXml2?.row.raw,
      xml3Raw: firstXml3?.row.raw,
      groupMembers,
    });

    items.forEach(({ source, row }) =>
      markRecordSeverity(
        `${source === 'XML2' ? 'xml2' : 'xml3'}:${row.excelRow}`,
        'NHOM_2_CANH_BAO'
      )
    );
  }

  // =========================================================================
  // PHASE 4: Rule 2 — Simultaneous Performer Execution (NGUOI_THUC_HIEN + NGAY_TH_YL)
  // =========================================================================
  reportProgress(
    83,
    'Đang phân tích trùng thời điểm theo người thực hiện (NGUOI_THUC_HIEN + NGAY_TH_YL)...'
  );
  checkAbort(signal);
  await yieldToEventLoop();

  for (const [, items] of performerExecMap.entries()) {
    if (items.length < 2) continue;

    const distinctPatients = new Set<string>();
    const patientNames = new Set<string>();
    const maLkSet = new Set<string>();

    items.forEach(({ row, xml1 }) => {
      const name = xml1?.HO_TEN?.trim() || '';
      const patId = row.MA_LK || name.toLowerCase();
      if (patId) distinctPatients.add(patId);
      if (name) patientNames.add(name);
      if (row.MA_LK) maLkSet.add(row.MA_LK);
    });

    if (distinctPatients.size < 2) continue;

    const first = items[0];
    const patientNgayRaMap = new Map<string, string>();
    const groupMembers: GroupPatientDetail[] = items.map(({ row, xml1 }) => {
      const patientLabel = xml1?.HO_TEN || row.MA_LK || '-';
      const ngayRaFmt = xml1
        ? formatDateDisplay(xml1.NGAY_RA)
        : '(Chưa khớp XML1)';
      if (!patientNgayRaMap.has(patientLabel)) {
        patientNgayRaMap.set(patientLabel, ngayRaFmt);
      }
      return {
        HO_TEN: xml1?.HO_TEN || '-',
        MA_BN: xml1?.MA_BN || '-',
        MA_LK: row.MA_LK || '-',
        MA_KHOA: row.MA_KHOA || xml1?.MA_KHOA || '-',
        STT: row.STT || '-',
        NGUON_DU_LIEU: 'XML3',
        NGUOI_THUC_HIEN: row.NGUOI_THUC_HIEN,
        TEN_DICH_VU: row.TEN_DICH_VU || '-',
        NGAY_VAO: xml1 ? formatDateDisplay(xml1.NGAY_VAO) : '-',
        NGAY_RA: ngayRaFmt,
        NGAY_YL: formatDateDisplay(row.NGAY_YL),
        NGAY_TH_YL: row.NGAY_TH_YL.formatted,
        DONG_XML1: xml1 ? String(xml1.excelRow) : '-',
        DONG_XML3: String(row.excelRow),
      };
    });

    const ngayRaSummary = Array.from(patientNgayRaMap.entries())
      .map(([name, ra], idx) => `BN${idx + 1} (${name}): ${ra}`)
      .join(' | ');

    const dongXml1All =
      Array.from(
        new Set(groupMembers.map((m) => m.DONG_XML1).filter((x) => x !== '-'))
      ).join(', ') || '-';
    const dongXml3All = groupMembers.map((m) => m.DONG_XML3).join(', ');
    const servicesList = Array.from(
      new Set(items.map((x) => x.row.TEN_DICH_VU).filter(Boolean))
    ).join('; ');
    const khoasList = Array.from(
      new Set(
        items
          .map((x) => x.row.MA_KHOA || x.xml1?.MA_KHOA || '')
          .filter(Boolean)
      )
    ).join(', ');

    pushIssue({
      category: 'TRUNG_THOI_DIEM',
      severity: 'NHOM_2_CANH_BAO',
      HO_TEN:
        Array.from(patientNames).join('; ') ||
        Array.from(maLkSet).join('; '),
      MA_BN: Array.from(new Set(groupMembers.map((m) => m.MA_BN))).join('; '),
      MA_LK: Array.from(maLkSet).join(', '),
      MA_KHOA: khoasList || '-',
      MA_GIUONG: '-',
      TEN_DICH_VU: servicesList || '-',
      MA_DICH_VU:
        Array.from(
          new Set(items.map((x) => x.row.MA_DICH_VU).filter(Boolean))
        ).join(', ') || '-',
      MA_MAY:
        Array.from(
          new Set(items.map((x) => x.row.MA_MAY).filter(Boolean))
        ).join(', ') || '-',
      MA_MAY_3176:
        Array.from(
          new Set(items.map((x) => x.row.MA_MAY_3176).filter(Boolean))
        ).join(', ') || '-',
      MA_BAC_SI:
        Array.from(
          new Set(items.map((x) => x.row.MA_BAC_SI).filter(Boolean))
        ).join(', ') || '-',
      NGUOI_THUC_HIEN: first.row.NGUOI_THUC_HIEN,
      TEN_VAT_TU: '-',
      NGAY_VAO: '-',
      NGAY_YL: '-',
      NGAY_TH_YL: first.row.NGAY_TH_YL.formatted,
      NGAY_KQ: '-',
      NGAY_RA: ngayRaSummary || '-',
      LOAI_LOI: 'CẢNH BÁO – TRÙNG THỜI ĐIỂM NGƯỜI THỰC HIỆN',
      NOI_DUNG_LOI: `Người thực hiện "${first.row.NGUOI_THUC_HIEN}" được ghi nhận thực hiện cùng thời điểm ${first.row.NGAY_TH_YL.formatted} cho ${distinctPatients.size} bệnh nhân khác nhau (đã loại trừ dịch vụ Giường).`,
      GIA_TRI_THUC_TE: `NGUOI_THUC_HIEN: ${first.row.NGUOI_THUC_HIEN} | NGAY_TH_YL: ${first.row.NGAY_TH_YL.formatted} | ${distinctPatients.size} bệnh nhân`,
      DIEU_KIEN_KIEM_TRA:
        'Cùng NGUOI_THUC_HIEN và cùng NGAY_TH_YL không thể thực hiện cho >= 2 bệnh nhân khác nhau (trừ Giường)',
      DONG_XML1: dongXml1All,
      DONG_XML3: dongXml3All,
      NGUON_DU_LIEU: 'XML3 (DVKT)',
      sourceRecordKey: `xml3:${first.row.excelRow}`,
      xml1Raw: first.xml1?.raw,
      xml3Raw: first.row.raw,
      groupMembers,
    });

    items.forEach(({ row }) =>
      markRecordSeverity(`xml3:${row.excelRow}`, 'NHOM_2_CANH_BAO')
    );
  }

  // =========================================================================
  // PHASE 5: Duplicate Bed Overlap Check
  // =========================================================================
  reportProgress(
    92,
    'Đang kiểm tra giao nhau thời gian nằm viện trên cùng mã giường...'
  );
  checkAbort(signal);
  await yieldToEventLoop();

  for (const [, patientMap] of bedGroupMap.entries()) {
    if (patientMap.size < 2) continue;
    const stays = Array.from(patientMap.values()).sort(
      (a, b) => a.ngayVaoMs - b.ngayVaoMs
    );

    for (let i = 0; i < stays.length; i++) {
      for (let j = i + 1; j < stays.length; j++) {
        const a = stays[i];
        const b = stays[j];

        if (b.ngayVaoMs > a.ngayRaMs) {
          break;
        }

        const overlapStart = Math.max(a.ngayVaoMs, b.ngayVaoMs);
        const overlapEnd = Math.min(a.ngayRaMs, b.ngayRaMs);

        const aXml3Rows = a.xml3Rows.map((r) => r.excelRow).join(', ');
        const bXml3Rows = b.xml3Rows.map((r) => r.excelRow).join(', ');
        const groupMembers: GroupPatientDetail[] = [
          {
            HO_TEN: a.hoTen,
            MA_BN: a.maBn,
            MA_LK: a.maLk,
            MA_KHOA: a.maKhoa,
            STT: a.xml3Rows.map((r) => r.STT || '-').join(', '),
            NGAY_VAO: a.ngayVaoFmt,
            NGAY_RA: a.ngayRaFmt,
            DONG_XML1: String(a.xml1RowNum),
            DONG_XML3: aXml3Rows,
          },
          {
            HO_TEN: b.hoTen,
            MA_BN: b.maBn,
            MA_LK: b.maLk,
            MA_KHOA: b.maKhoa,
            STT: b.xml3Rows.map((r) => r.STT || '-').join(', '),
            NGAY_VAO: b.ngayVaoFmt,
            NGAY_RA: b.ngayRaFmt,
            DONG_XML1: String(b.xml1RowNum),
            DONG_XML3: bXml3Rows,
          },
        ];

        if (overlapStart < overlapEnd) {
          const overlapDuration = formatDurationExact(
            overlapEnd - overlapStart
          );
          const overlapRangeStr = `${formatTimestampMs(overlapStart)} -> ${formatTimestampMs(overlapEnd)} (${overlapDuration})`;

          pushIssue({
            category: 'TRUNG_GIUONG',
            severity: 'NHOM_2_CANH_BAO',
            HO_TEN: `BN1: ${a.hoTen} | BN2: ${b.hoTen}`,
            MA_BN: `${a.maBn} | ${b.maBn}`,
            MA_LK: `${a.maLk} | ${b.maLk}`,
            MA_KHOA: a.maKhoa,
            MA_GIUONG: a.maGiuong,
            TEN_DICH_VU: a.xml3Rows[0].TEN_DICH_VU,
            MA_DICH_VU: a.xml3Rows[0].MA_DICH_VU || '-',
            MA_MAY: '-',
            MA_MAY_3176: '-',
            MA_BAC_SI: '-',
            NGUOI_THUC_HIEN: '-',
            TEN_VAT_TU: '-',
            NGAY_VAO: `BN1: ${a.ngayVaoFmt} | BN2: ${b.ngayVaoFmt}`,
            NGAY_YL: '-',
            NGAY_TH_YL: '-',
            NGAY_KQ: '-',
            NGAY_RA: `BN1: ${a.ngayRaFmt} | BN2: ${b.ngayRaFmt}`,
            LOAI_LOI: 'CẢNH BÁO – NGHI NGỜ TRÙNG GIƯỜNG',
            NOI_DUNG_LOI: `Cùng khoa ${a.maKhoa}, mã giường ${a.maGiuong} có 2 người bệnh (${a.hoTen} và ${b.hoTen}) giao nhau thời gian nằm viện: ${overlapRangeStr}. Cần đối chiếu thực tế bố trí/chuyển giường.`,
            GIA_TRI_THUC_TE: `Giao nhau: ${overlapRangeStr}`,
            DIEU_KIEN_KIEM_TRA:
              'Cùng MA_KHOA + MA_GIUONG và MAX(NGAY_VAO_A, NGAY_VAO_B) < MIN(NGAY_RA_A, NGAY_RA_B)',
            DONG_XML1: `BN1: ${a.xml1RowNum} | BN2: ${b.xml1RowNum}`,
            DONG_XML3: `BN1: ${aXml3Rows} | BN2: ${bXml3Rows}`,
            sourceRecordKey: `xml3:${a.xml3Rows[0].excelRow}`,
            groupMembers,
            overlapInfo: overlapRangeStr,
          });

          a.xml3Rows.forEach((r) =>
            markRecordSeverity(`xml3:${r.excelRow}`, 'NHOM_2_CANH_BAO')
          );
          b.xml3Rows.forEach((r) =>
            markRecordSeverity(`xml3:${r.excelRow}`, 'NHOM_2_CANH_BAO')
          );
        } else if (overlapStart === overlapEnd) {
          const touchTime = formatTimestampMs(overlapStart);
          pushIssue({
            category: 'CAN_XAC_MINH',
            severity: 'NHOM_2_CANH_BAO',
            HO_TEN: `BN1: ${a.hoTen} | BN2: ${b.hoTen}`,
            MA_BN: `${a.maBn} | ${b.maBn}`,
            MA_LK: `${a.maLk} | ${b.maLk}`,
            MA_KHOA: a.maKhoa,
            MA_GIUONG: a.maGiuong,
            TEN_DICH_VU: a.xml3Rows[0].TEN_DICH_VU,
            MA_DICH_VU: a.xml3Rows[0].MA_DICH_VU || '-',
            MA_MAY: '-',
            MA_MAY_3176: '-',
            MA_BAC_SI: '-',
            NGUOI_THUC_HIEN: '-',
            TEN_VAT_TU: '-',
            NGAY_VAO: `BN1: ${a.ngayVaoFmt} | BN2: ${b.ngayVaoFmt}`,
            NGAY_YL: '-',
            NGAY_TH_YL: '-',
            NGAY_KQ: '-',
            NGAY_RA: `BN1: ${a.ngayRaFmt} | BN2: ${b.ngayRaFmt}`,
            LOAI_LOI: 'Tiếp xúc thời điểm bàn giao giường – cần xác minh',
            NOI_DUNG_LOI: `Cùng khoa ${a.maKhoa}, mã giường ${a.maGiuong}: người bệnh ${a.hoTen} và ${b.hoTen} có thời điểm ra/vào tiếp xúc đúng mốc ${touchTime}. Không kết luận trùng giường, đưa vào danh sách xác minh bàn giao.`,
            GIA_TRI_THUC_TE: `Mốc tiếp xúc: ${touchTime}`,
            DIEU_KIEN_KIEM_TRA:
              'MAX(NGAY_VAO_A, NGAY_VAO_B) == MIN(NGAY_RA_A, NGAY_RA_B) (tiếp xúc bàn giao)',
            DONG_XML1: `BN1: ${a.xml1RowNum} | BN2: ${b.xml1RowNum}`,
            DONG_XML3: `BN1: ${aXml3Rows} | BN2: ${bXml3Rows}`,
            sourceRecordKey: `xml3:${a.xml3Rows[0].excelRow}`,
            groupMembers,
            overlapInfo: `Tiếp xúc đúng ${touchTime}`,
          });

          a.xml3Rows.forEach((r) =>
            markRecordSeverity(`xml3:${r.excelRow}`, 'NHOM_2_CANH_BAO')
          );
          b.xml3Rows.forEach((r) =>
            markRecordSeverity(`xml3:${r.excelRow}`, 'NHOM_2_CANH_BAO')
          );
        }
      }
    }
  }

  // =========================================================================
  // PHASE 6: Aggregate Summary Statistics
  // =========================================================================
  reportProgress(98, 'Đang tổng hợp thống kê và hoàn thiện báo cáo...');

  const categoryCounts: Record<AuditCategory, number> = {
    LOI_MA_MAY: 0,
    LOI_THOI_GIAN: 0,
    TRUNG_Y_LENH: 0,
    TRUNG_THOI_DIEM: 0,
    TRUNG_GIUONG: 0,
    VUOT_4_GIO: 0,
    THIEU_DU_LIEU: 0,
    BAT_THUONG_LIEN_KET: 0,
    CAN_XAC_MINH: 0,
  };

  let totalConfirmedErrors = 0;
  let totalWarnings = 0;
  let totalMissingData = 0;

  const deptSet = new Set<string>();
  const serviceSet = new Set<string>();
  const errorTypeSet = new Set<string>();

  for (const iss of issues) {
    categoryCounts[iss.category] += 1;
    if (iss.severity === 'NHOM_1_LOI') totalConfirmedErrors += 1;
    else if (iss.severity === 'NHOM_2_CANH_BAO') totalWarnings += 1;
    else if (iss.severity === 'NHOM_3_THIEU_DU_LIEU') totalMissingData += 1;

    if (iss.MA_KHOA && iss.MA_KHOA !== '-') deptSet.add(iss.MA_KHOA);
    if (iss.TEN_DICH_VU && iss.TEN_DICH_VU !== '-')
      serviceSet.add(iss.TEN_DICH_VU);
    if (iss.LOAI_LOI) errorTypeSet.add(iss.LOAI_LOI);
  }

  let uniqueConfirmedErrorRecords = 0;
  let uniqueWarningRecords = 0;
  let uniqueMissingDataRecords = 0;

  for (const sevSet of recordSeverityMap.values()) {
    if (sevSet.has('NHOM_1_LOI')) uniqueConfirmedErrorRecords += 1;
    if (sevSet.has('NHOM_2_CANH_BAO')) uniqueWarningRecords += 1;
    if (sevSet.has('NHOM_3_THIEU_DU_LIEU')) uniqueMissingDataRecords += 1;
  }

  let totalValidRecords = 0;
  for (const r3 of xml3Rows) {
    const r3Sev = recordSeverityMap.get(`xml3:${r3.excelRow}`);
    const hasR3Issue = Boolean(r3Sev && r3Sev.size > 0);
    if (hasR3Issue) continue;

    const xml1Candidates = r3.MA_LK ? xml1ByMaLk.get(r3.MA_LK) : undefined;
    if (!xml1Candidates || xml1Candidates.length !== 1) continue;
    const r1Sev = recordSeverityMap.get(`xml1:${xml1Candidates[0].excelRow}`);
    const hasR1Issue = Boolean(r1Sev && r1Sev.size > 0);
    if (!hasR1Issue) {
      totalValidRecords += 1;
    }
  }

  const durationMs = Math.round(performance.now() - startTime);
  reportProgress(100, 'Hoàn tất kiểm tra dữ liệu!');

  return {
    summary: {
      totalPatients: uniquePatientIds.size || xml1ByMaLk.size,
      totalXml1Rows: xml1Rows.length,
      totalXml2Rows: xml2Rows.length,
      totalXml3Rows: xml3Rows.length,
      totalServiceRecords: xml3Rows.length,
      totalConfirmedErrors,
      totalWarnings,
      totalMissingData,
      uniqueConfirmedErrorRecords,
      uniqueWarningRecords,
      uniqueMissingDataRecords,
      totalValidRecords,
      categoryCounts,
      departments: Array.from(deptSet).sort(),
      services: Array.from(serviceSet).sort(),
      errorTypes: Array.from(errorTypeSet).sort(),
      auditedAt: new Date().toLocaleString('vi-VN'),
      durationMs,
    },
    issues,
  };
}
