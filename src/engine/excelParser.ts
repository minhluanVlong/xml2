import * as XLSX from 'xlsx';
import { parseBhytDateTime } from './dateUtils';
import {
  MachineServiceRule,
  ParsedExcelDataset,
  Xml1Row,
  Xml2Row,
  Xml3Row,
} from '../types/bhyt';

const XML1_REQUIRED_COLS = [
  'MA_LK',
  'HO_TEN',
  'MA_KHOA',
  'NGAY_VAO',
  'NGAY_RA',
];
const XML1_RECOMMENDED_COLS = ['MA_BN', 'NGAY_VAO_NOI_TRU', 'MA_CSKCB'];

const XML2_REQUIRED_COLS = ['MA_LK', 'NGAY_YL', 'MA_BAC_SI'];
const XML2_RECOMMENDED_COLS = [
  'STT',
  'MA_THUOC',
  'TEN_THUOC',
  'MA_KHOA',
  'NGAY_TH_YL',
  'HAM_LUONG',
  'DUONG_DUNG',
  'SO_LUONG',
  'DON_VI_TINH',
];

const XML3_REQUIRED_COLS = [
  'MA_LK',
  'TEN_DICH_VU',
  'MA_KHOA',
  'NGAY_YL',
  'NGAY_TH_YL',
  'NGAY_KQ',
];
const XML3_RECOMMENDED_COLS = [
  'STT',
  'MA_DICH_VU',
  'MA_GIUONG',
  'MA_MAY',
  'MA_MAY_3176',
  'MA_BAC_SI',
  'NGUOI_THUC_HIEN',
  'TEN_VAT_TU',
];

function cleanStr(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val).trim();
}

function normalizeHeaderName(header: unknown): string {
  return cleanStr(header).toUpperCase().replace(/\s+/g, '_');
}

function buildColumnIndexMap(headerRow: unknown[]): {
  columns: string[];
  colMap: Map<string, number>;
} {
  const columns: string[] = [];
  const colMap = new Map<string, number>();

  headerRow.forEach((cell, idx) => {
    const rawHeader = cleanStr(cell);
    if (!rawHeader) return;
    const norm = normalizeHeaderName(rawHeader);
    columns.push(rawHeader);
    if (!colMap.has(norm)) {
      colMap.set(norm, idx);
    }
  });

  return { columns, colMap };
}

function getCell(row: unknown[], colMap: Map<string, number>, key: string): unknown {
  const idx = colMap.get(key);
  if (idx === undefined) return undefined;
  return row[idx];
}

function isCompletelyEmptyRow(row: unknown[]): boolean {
  if (!row || row.length === 0) return true;
  return row.every((c) => c === null || c === undefined || String(c).trim() === '');
}

function buildRawRecord(
  row: unknown[],
  headerRow: unknown[]
): Record<string, unknown> {
  const raw: Record<string, unknown> = {};
  headerRow.forEach((h, idx) => {
    const key = cleanStr(h);
    if (key) {
      raw[key] = row[idx] ?? '';
    }
  });
  return raw;
}

function openWorksheet(buffer: ArrayBuffer): {
  sheetName: string;
  matrix: unknown[][];
} {
  const workbook = XLSX.read(buffer, {
    type: 'array',
    cellDates: false,
    raw: true,
  });

  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error('File Excel không chứa sheet dữ liệu nào.');
  }

  const preferredSheet =
    workbook.SheetNames.find((name) => name.toLowerCase() === 'sheet1') ||
    workbook.SheetNames[0];

  const sheet = workbook.Sheets[preferredSheet];
  if (!sheet) {
    throw new Error(`Không thể đọc sheet "${preferredSheet}".`);
  }

  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    raw: true,
    blankrows: true,
  });

  if (!matrix || matrix.length === 0) {
    throw new Error(`Sheet "${preferredSheet}" không có dữ liệu.`);
  }

  return { sheetName: preferredSheet, matrix };
}

export function parseXml1Buffer(
  buffer: ArrayBuffer,
  fileName: string,
  fileSize: number
): ParsedExcelDataset<Xml1Row> {
  try {
    const { sheetName, matrix } = openWorksheet(buffer);
    const headerRow = matrix[0] || [];
    const { columns, colMap } = buildColumnIndexMap(headerRow);

    if (columns.length === 0) {
      throw new Error('Dòng tiêu đề (dòng 1) của file XML1 đang bị trống.');
    }

    const missingRequiredColumns = XML1_REQUIRED_COLS.filter(
      (col) => !colMap.has(col)
    );
    const missingRecommendedColumns = XML1_RECOMMENDED_COLS.filter(
      (col) => !colMap.has(col)
    );

    const rows: Xml1Row[] = [];
    for (let i = 1; i < matrix.length; i++) {
      const row = matrix[i];
      if (isCompletelyEmptyRow(row)) continue;

      const ngayVaoRaw = getCell(row, colMap, 'NGAY_VAO');
      const ngayRaRaw = getCell(row, colMap, 'NGAY_RA');
      const ngayVaoNoiTruRaw = getCell(row, colMap, 'NGAY_VAO_NOI_TRU');

      rows.push({
        excelRow: i + 1,
        MA_LK: cleanStr(getCell(row, colMap, 'MA_LK')),
        HO_TEN: cleanStr(getCell(row, colMap, 'HO_TEN')),
        MA_BN: cleanStr(getCell(row, colMap, 'MA_BN')),
        MA_KHOA: cleanStr(getCell(row, colMap, 'MA_KHOA')),
        NGAY_VAO_RAW: ngayVaoRaw,
        NGAY_RA_RAW: ngayRaRaw,
        NGAY_VAO_NOI_TRU_RAW: ngayVaoNoiTruRaw,
        MA_CSKCB: cleanStr(getCell(row, colMap, 'MA_CSKCB')),
        NGAY_VAO: parseBhytDateTime(ngayVaoRaw),
        NGAY_RA: parseBhytDateTime(ngayRaRaw),
        NGAY_VAO_NOI_TRU: parseBhytDateTime(ngayVaoNoiTruRaw),
        raw: buildRawRecord(row, headerRow),
      });
    }

    return {
      fileName,
      fileSize,
      sheetName,
      totalRows: rows.length,
      columns,
      missingRequiredColumns,
      missingRecommendedColumns,
      rows,
    };
  } catch (err) {
    return {
      fileName,
      fileSize,
      sheetName: '',
      totalRows: 0,
      columns: [],
      missingRequiredColumns: XML1_REQUIRED_COLS,
      missingRecommendedColumns: XML1_RECOMMENDED_COLS,
      rows: [],
      parseError:
        err instanceof Error
          ? err.message
          : 'Không thể đọc file XML1. Vui lòng kiểm tra định dạng .xlsx/.xls.',
    };
  }
}

export function parseXml2Buffer(
  buffer: ArrayBuffer,
  fileName: string,
  fileSize: number
): ParsedExcelDataset<Xml2Row> {
  try {
    const { sheetName, matrix } = openWorksheet(buffer);
    const headerRow = matrix[0] || [];
    const { columns, colMap } = buildColumnIndexMap(headerRow);

    if (columns.length === 0) {
      throw new Error('Dòng tiêu đề (dòng 1) của file XML2 đang bị trống.');
    }

    const missingRequiredColumns = XML2_REQUIRED_COLS.filter(
      (col) => !colMap.has(col)
    );
    const missingRecommendedColumns = XML2_RECOMMENDED_COLS.filter(
      (col) => !colMap.has(col)
    );

    const rows: Xml2Row[] = [];
    for (let i = 1; i < matrix.length; i++) {
      const row = matrix[i];
      if (isCompletelyEmptyRow(row)) continue;

      const ngayYlRaw = getCell(row, colMap, 'NGAY_YL');
      const ngayThYlRaw = getCell(row, colMap, 'NGAY_TH_YL');

      rows.push({
        excelRow: i + 1,
        MA_LK: cleanStr(getCell(row, colMap, 'MA_LK')),
        STT: cleanStr(getCell(row, colMap, 'STT')),
        MA_THUOC: cleanStr(getCell(row, colMap, 'MA_THUOC')),
        TEN_THUOC: cleanStr(getCell(row, colMap, 'TEN_THUOC')),
        MA_KHOA: cleanStr(getCell(row, colMap, 'MA_KHOA')),
        MA_BAC_SI: cleanStr(getCell(row, colMap, 'MA_BAC_SI')),
        NGAY_YL_RAW: ngayYlRaw,
        NGAY_TH_YL_RAW: ngayThYlRaw,
        HAM_LUONG: cleanStr(getCell(row, colMap, 'HAM_LUONG')),
        DUONG_DUNG: cleanStr(getCell(row, colMap, 'DUONG_DUNG')),
        SO_LUONG: cleanStr(getCell(row, colMap, 'SO_LUONG')),
        DON_VI_TINH: cleanStr(getCell(row, colMap, 'DON_VI_TINH')),
        NGAY_YL: parseBhytDateTime(ngayYlRaw),
        NGAY_TH_YL: parseBhytDateTime(ngayThYlRaw),
        raw: buildRawRecord(row, headerRow),
      });
    }

    return {
      fileName,
      fileSize,
      sheetName,
      totalRows: rows.length,
      columns,
      missingRequiredColumns,
      missingRecommendedColumns,
      rows,
    };
  } catch (err) {
    return {
      fileName,
      fileSize,
      sheetName: '',
      totalRows: 0,
      columns: [],
      missingRequiredColumns: XML2_REQUIRED_COLS,
      missingRecommendedColumns: XML2_RECOMMENDED_COLS,
      rows: [],
      parseError:
        err instanceof Error
          ? err.message
          : 'Không thể đọc file XML2. Vui lòng kiểm tra định dạng .xlsx/.xls.',
    };
  }
}

export function parseXml3Buffer(
  buffer: ArrayBuffer,
  fileName: string,
  fileSize: number
): ParsedExcelDataset<Xml3Row> {
  try {
    const { sheetName, matrix } = openWorksheet(buffer);
    const headerRow = matrix[0] || [];
    const { columns, colMap } = buildColumnIndexMap(headerRow);

    if (columns.length === 0) {
      throw new Error('Dòng tiêu đề (dòng 1) của file XML3 đang bị trống.');
    }

    const missingRequiredColumns = XML3_REQUIRED_COLS.filter(
      (col) => !colMap.has(col)
    );
    const missingRecommendedColumns = XML3_RECOMMENDED_COLS.filter(
      (col) => !colMap.has(col)
    );

    const rows: Xml3Row[] = [];
    for (let i = 1; i < matrix.length; i++) {
      const row = matrix[i];
      if (isCompletelyEmptyRow(row)) continue;

      const ngayYlRaw = getCell(row, colMap, 'NGAY_YL');
      const ngayThYlRaw = getCell(row, colMap, 'NGAY_TH_YL');
      const ngayKqRaw = getCell(row, colMap, 'NGAY_KQ');

      rows.push({
        excelRow: i + 1,
        MA_LK: cleanStr(getCell(row, colMap, 'MA_LK')),
        STT: cleanStr(getCell(row, colMap, 'STT')),
        TEN_DICH_VU: cleanStr(getCell(row, colMap, 'TEN_DICH_VU')),
        MA_DICH_VU: cleanStr(getCell(row, colMap, 'MA_DICH_VU')),
        MA_KHOA: cleanStr(getCell(row, colMap, 'MA_KHOA')),
        MA_GIUONG: cleanStr(getCell(row, colMap, 'MA_GIUONG')),
        NGAY_YL_RAW: ngayYlRaw,
        NGAY_TH_YL_RAW: ngayThYlRaw,
        NGAY_KQ_RAW: ngayKqRaw,
        MA_MAY: cleanStr(getCell(row, colMap, 'MA_MAY')),
        MA_MAY_3176: cleanStr(getCell(row, colMap, 'MA_MAY_3176')),
        MA_BAC_SI: cleanStr(getCell(row, colMap, 'MA_BAC_SI')),
        NGUOI_THUC_HIEN: cleanStr(getCell(row, colMap, 'NGUOI_THUC_HIEN')),
        TEN_VAT_TU: cleanStr(getCell(row, colMap, 'TEN_VAT_TU')),
        NGAY_YL: parseBhytDateTime(ngayYlRaw),
        NGAY_TH_YL: parseBhytDateTime(ngayThYlRaw),
        NGAY_KQ: parseBhytDateTime(ngayKqRaw),
        raw: buildRawRecord(row, headerRow),
      });
    }

    return {
      fileName,
      fileSize,
      sheetName,
      totalRows: rows.length,
      columns,
      missingRequiredColumns,
      missingRecommendedColumns,
      rows,
    };
  } catch (err) {
    return {
      fileName,
      fileSize,
      sheetName: '',
      totalRows: 0,
      columns: [],
      missingRequiredColumns: XML3_REQUIRED_COLS,
      missingRecommendedColumns: XML3_RECOMMENDED_COLS,
      rows: [],
      parseError:
        err instanceof Error
          ? err.message
          : 'Không thể đọc file XML3. Vui lòng kiểm tra định dạng .xlsx/.xls.',
    };
  }
}

export function parseMachineCatalogExcel(
  buffer: ArrayBuffer
): MachineServiceRule[] {
  const { matrix } = openWorksheet(buffer);
  if (matrix.length === 0) return [];

  const firstRow = matrix[0] || [];
  const { colMap } = buildColumnIndexMap(firstRow);

  // Check if row 1 looks like a header
  const hasServiceHeader =
    colMap.has('TEN_DICH_VU') ||
    colMap.has('DICH_VU') ||
    colMap.has('TEN_DV') ||
    colMap.has('SERVICE_NAME');

  const serviceColIdx =
    colMap.get('TEN_DICH_VU') ??
    colMap.get('DICH_VU') ??
    colMap.get('TEN_DV') ??
    colMap.get('SERVICE_NAME') ??
    0;

  const matchColIdx =
    colMap.get('KIEU_KHOP') ??
    colMap.get('LOAI_KHOP') ??
    colMap.get('MATCH_TYPE');

  const startIndex = hasServiceHeader ? 1 : 0;
  const rules: MachineServiceRule[] = [];
  const seen = new Set<string>();

  for (let i = startIndex; i < matrix.length; i++) {
    const row = matrix[i];
    if (isCompletelyEmptyRow(row)) continue;
    const name = cleanStr(row[serviceColIdx]);
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    let matchType: 'exact' | 'prefix' | 'keyword' = 'exact';
    if (matchColIdx !== undefined) {
      const rawType = cleanStr(row[matchColIdx]).toLowerCase();
      if (
        rawType.includes('bat_dau') ||
        rawType.includes('bắt đầu') ||
        rawType.includes('prefix')
      ) {
        matchType = 'prefix';
      } else if (
        rawType.includes('tu_khoa') ||
        rawType.includes('từ khóa') ||
        rawType.includes('keyword') ||
        rawType.includes('chứa')
      ) {
        matchType = 'keyword';
      }
    }

    rules.push({
      id: `rule_${Date.now()}_${i}`,
      serviceName: name,
      matchType,
    });
  }

  return rules;
}
