export type SeverityGroup =
  | 'NHOM_1_LOI'
  | 'NHOM_2_CANH_BAO'
  | 'NHOM_3_THIEU_DU_LIEU'
  | 'NHOM_4_HOP_LE';

export type AuditCategory =
  | 'LOI_MA_MAY'
  | 'LOI_THOI_GIAN'
  | 'TRUNG_Y_LENH'
  | 'TRUNG_THOI_DIEM'
  | 'TRUNG_GIUONG'
  | 'VUOT_4_GIO'
  | 'THIEU_DU_LIEU'
  | 'BAT_THUONG_LIEN_KET'
  | 'CAN_XAC_MINH';

export type ResultTabKey = 'TAT_CA' | AuditCategory;

export type ScreenKey =
  | 'overview'
  | 'upload'
  | 'config'
  | 'results'
  | 'export'
  | 'tests';

export interface ParsedDateResult {
  status: 'valid' | 'missing' | 'invalid_format';
  timestampMs: number | null;
  hasTime: boolean;
  hasSeconds: boolean;
  formatted: string;
  rawDisplay: string;
}

export interface Xml1Row {
  excelRow: number;
  MA_LK: string;
  HO_TEN: string;
  MA_BN: string;
  MA_KHOA: string;
  NGAY_VAO_RAW: unknown;
  NGAY_RA_RAW: unknown;
  NGAY_VAO_NOI_TRU_RAW: unknown;
  MA_CSKCB: string;
  NGAY_VAO: ParsedDateResult;
  NGAY_RA: ParsedDateResult;
  NGAY_VAO_NOI_TRU: ParsedDateResult;
  raw: Record<string, unknown>;
}

export interface Xml2Row {
  excelRow: number;
  MA_LK: string;
  STT: string;
  MA_THUOC: string;
  TEN_THUOC: string;
  MA_KHOA: string;
  MA_BAC_SI: string;
  NGAY_YL_RAW: unknown;
  NGAY_TH_YL_RAW: unknown;
  HAM_LUONG: string;
  DUONG_DUNG: string;
  SO_LUONG: string;
  DON_VI_TINH: string;
  NGAY_YL: ParsedDateResult;
  NGAY_TH_YL: ParsedDateResult;
  raw: Record<string, unknown>;
}

export interface Xml3Row {
  excelRow: number;
  MA_LK: string;
  STT: string;
  TEN_DICH_VU: string;
  MA_DICH_VU: string;
  MA_KHOA: string;
  MA_GIUONG: string;
  NGAY_YL_RAW: unknown;
  NGAY_TH_YL_RAW: unknown;
  NGAY_KQ_RAW: unknown;
  MA_MAY: string;
  MA_MAY_3176: string;
  MA_BAC_SI: string;
  NGUOI_THUC_HIEN: string;
  TEN_VAT_TU: string;
  NGAY_YL: ParsedDateResult;
  NGAY_TH_YL: ParsedDateResult;
  NGAY_KQ: ParsedDateResult;
  raw: Record<string, unknown>;
}

export interface ParsedExcelDataset<T> {
  fileName: string;
  fileSize: number;
  sheetName: string;
  totalRows: number;
  columns: string[];
  missingRequiredColumns: string[];
  missingRecommendedColumns: string[];
  rows: T[];
  parseError?: string;
}

export interface MachineServiceRule {
  id: string;
  serviceName: string;
  matchType: 'exact' | 'prefix' | 'keyword';
  note?: string;
}

export interface AuditConfig {
  machineRules: MachineServiceRule[];
  enableMachineCodeCheck: boolean;
  enableMaMay3176Check: boolean;
  enableTimeOrderCheck: boolean;
  enableDuplicateOrderCheck: boolean;
  enableSimultaneousExecutionCheck: boolean;
  enableDuplicateBedCheck: boolean;
  enableMaxResultToDischargeCheck: boolean;
  maxResultToDischargeHours: number;
}

export interface GroupPatientDetail {
  HO_TEN: string;
  MA_BN: string;
  MA_LK: string;
  MA_KHOA: string;
  STT: string;
  NGUON_DU_LIEU?: 'XML1' | 'XML2' | 'XML3';
  MA_MUC?: string;
  MA_BAC_SI?: string;
  NGUOI_THUC_HIEN?: string;
  TEN_DICH_VU?: string;
  NGAY_VAO?: string;
  NGAY_RA?: string;
  NGAY_YL?: string;
  NGAY_TH_YL?: string;
  DONG_XML1: string;
  DONG_XML2?: string;
  DONG_XML3: string;
}

export interface AuditIssue {
  id: string;
  category: AuditCategory;
  severity: SeverityGroup;
  HO_TEN: string;
  MA_BN: string;
  MA_LK: string;
  MA_KHOA: string;
  MA_GIUONG: string;
  TEN_DICH_VU: string;
  MA_DICH_VU: string;
  MA_MAY: string;
  MA_MAY_3176: string;
  MA_BAC_SI: string;
  NGUOI_THUC_HIEN: string;
  TEN_VAT_TU: string;
  NGAY_VAO: string;
  NGAY_YL: string;
  NGAY_TH_YL: string;
  NGAY_KQ: string;
  NGAY_RA: string;
  LOAI_LOI: string;
  NOI_DUNG_LOI: string;
  GIA_TRI_THUC_TE: string;
  DIEU_KIEN_KIEM_TRA: string;
  MUC_DO: string;
  DONG_XML1: string;
  DONG_XML2?: string;
  DONG_XML3: string;
  NGUON_DU_LIEU?: string;
  TRUNG_NHUNG_GI?: string;
  CHO_NAO?: string;
  // Extra metadata for rich detail modal & group tracing
  sourceRecordKey: string;
  xml1Raw?: Record<string, unknown>;
  xml2Raw?: Record<string, unknown>;
  xml3Raw?: Record<string, unknown>;
  groupMembers?: GroupPatientDetail[];
  overlapInfo?: string;
  timePairCode?: string;
  diffHours?: number;
}

export interface AuditSummary {
  totalPatients: number;
  totalXml1Rows: number;
  totalXml2Rows: number;
  totalXml3Rows: number;
  totalServiceRecords: number;
  // Event counts (number of findings)
  totalConfirmedErrors: number;
  totalWarnings: number;
  totalMissingData: number;
  // Unique record counts (avoid double counting a row with multiple errors)
  uniqueConfirmedErrorRecords: number;
  uniqueWarningRecords: number;
  uniqueMissingDataRecords: number;
  totalValidRecords: number;
  // Counts by category tab
  categoryCounts: Record<AuditCategory, number>;
  departments: string[];
  services: string[];
  errorTypes: string[];
  auditedAt: string;
  durationMs: number;
}

export interface AuditReport {
  summary: AuditSummary;
  issues: AuditIssue[];
}

export interface AuditProgress {
  percent: number;
  stage: string;
}
