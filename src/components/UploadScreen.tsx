import React, { useRef } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Play,
  Upload,
  X,
} from 'lucide-react';
import {
  AuditProgress,
  ParsedExcelDataset,
  Xml1Row,
  Xml2Row,
  Xml3Row,
} from '../types/bhyt';

interface UploadScreenProps {
  xml1Dataset: ParsedExcelDataset<Xml1Row> | null;
  xml2Dataset: ParsedExcelDataset<Xml2Row> | null;
  xml3Dataset: ParsedExcelDataset<Xml3Row> | null;
  isParsingXml1: boolean;
  isParsingXml2: boolean;
  isParsingXml3: boolean;
  isAuditing: boolean;
  progress: AuditProgress;
  auditError: string | null;
  onUploadXml1: (file: File) => void;
  onUploadXml2: (file: File) => void;
  onUploadXml3: (file: File) => void;
  onClearXml1: () => void;
  onClearXml2: () => void;
  onClearXml3: () => void;
  onStartAudit: () => void;
  onCancelAudit: () => void;
  onDownloadTemplates: () => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const UploadScreen: React.FC<UploadScreenProps> = ({
  xml1Dataset,
  xml2Dataset,
  xml3Dataset,
  isParsingXml1,
  isParsingXml2,
  isParsingXml3,
  isAuditing,
  progress,
  auditError,
  onUploadXml1,
  onUploadXml2,
  onUploadXml3,
  onClearXml1,
  onClearXml2,
  onClearXml3,
  onStartAudit,
  onCancelAudit,
  onDownloadTemplates,
}) => {
  const xml1InputRef = useRef<HTMLInputElement>(null);
  const xml2InputRef = useRef<HTMLInputElement>(null);
  const xml3InputRef = useRef<HTMLInputElement>(null);

  const xml1Valid = Boolean(
    xml1Dataset &&
      !xml1Dataset.parseError &&
      xml1Dataset.missingRequiredColumns.length === 0
  );
  const xml2Ok =
    !xml2Dataset ||
    (!xml2Dataset.parseError &&
      xml2Dataset.missingRequiredColumns.length === 0);
  const xml3Ok =
    !xml3Dataset ||
    (!xml3Dataset.parseError &&
      xml3Dataset.missingRequiredColumns.length === 0);
  const hasXml2OrXml3 = Boolean(xml2Dataset || xml3Dataset);

  const canStartAudit =
    xml1Valid &&
    hasXml2OrXml3 &&
    xml2Ok &&
    xml3Ok &&
    !isParsingXml1 &&
    !isParsingXml2 &&
    !isParsingXml3 &&
    !isAuditing;

  const renderFileCard = (
    stepLabel: string,
    title: string,
    requirement: string,
    dataset:
      | ParsedExcelDataset<Xml1Row>
      | ParsedExcelDataset<Xml2Row>
      | ParsedExcelDataset<Xml3Row>
      | null,
    isParsing: boolean,
    inputRef: React.RefObject<HTMLInputElement | null>,
    onFileSelect: (file: File) => void,
    onClear: () => void
  ) => {
    const isValid =
      dataset && !dataset.parseError && dataset.missingRequiredColumns.length === 0;
    const isError =
      dataset &&
      (dataset.parseError || dataset.missingRequiredColumns.length > 0);

    return (
      <div
        className={`bg-white border rounded-xl p-6 flex flex-col justify-between space-y-5 transition-colors ${
          isError
            ? 'border-red-300'
            : isValid
              ? 'border-emerald-300'
              : 'border-slate-200'
        }`}
      >
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-[11px] font-semibold tracking-wide text-sky-700">
                {stepLabel}
              </p>
              <h3 className="text-base font-semibold text-slate-900">{title}</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                {requirement}
              </p>
            </div>
            {dataset && (
              <button
                onClick={onClear}
                disabled={isAuditing}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer disabled:opacity-40"
                title="Xóa file đã chọn"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onFileSelect(file);
              e.target.value = '';
            }}
          />

          {!dataset && !isParsing && (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files?.[0];
                if (file) onFileSelect(file);
              }}
              onClick={() => inputRef.current?.click()}
              className="border border-dashed border-slate-300 hover:border-sky-500 hover:bg-sky-50/40 rounded-lg p-7 text-center transition-colors cursor-pointer space-y-2.5"
            >
              <div className="mx-auto w-10 h-10 rounded-full bg-slate-100 text-sky-700 flex items-center justify-center">
                <Upload className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-800">
                  Chọn hoặc kéo thả file Excel
                </p>
                <p className="text-xs text-slate-500">
                  Hỗ trợ .xlsx và .xls · Tự nhận diện cột theo tên
                </p>
              </div>
            </div>
          )}

          {isParsing && (
            <div className="border border-slate-200 rounded-lg p-8 text-center space-y-3 bg-slate-50">
              <div className="w-6 h-6 border-2 border-sky-700 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm font-medium text-slate-700">
                Đang đọc cấu trúc và dữ liệu Excel...
              </p>
            </div>
          )}

          {dataset && !isParsing && (
            <div className="space-y-3">
              {/* File info row */}
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileSpreadsheet className="w-4 h-4 text-sky-700 shrink-0" />
                    <span className="text-sm font-semibold text-slate-900 truncate">
                      {dataset.fileName}
                    </span>
                  </div>
                  <button
                    onClick={() => inputRef.current?.click()}
                    disabled={isAuditing}
                    className="text-xs font-medium text-sky-700 hover:text-sky-800 whitespace-nowrap cursor-pointer disabled:opacity-40"
                  >
                    Đổi file
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 font-mono-tabular">
                  <span>{formatFileSize(dataset.fileSize)}</span>
                  <span aria-hidden="true">·</span>
                  <span>Sheet: {dataset.sheetName || '-'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{dataset.totalRows.toLocaleString('vi-VN')} dòng</span>
                  <span aria-hidden="true">·</span>
                  <span>{dataset.columns.length} cột</span>
                </div>
              </div>

              {/* Validation Status */}
              {dataset.parseError ? (
                <div className="flex items-start gap-2 text-red-700 text-xs pt-1">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Lỗi đọc file Excel</p>
                    <p className="mt-0.5 text-red-600">{dataset.parseError}</p>
                  </div>
                </div>
              ) : dataset.missingRequiredColumns.length > 0 ? (
                <div className="flex items-start gap-2 text-red-700 text-xs pt-1">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Thiếu cột bắt buộc</p>
                    <p className="mt-0.5 font-mono-tabular text-red-600">
                      {dataset.missingRequiredColumns.join(', ')}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-2 text-emerald-700 text-xs pt-1">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Hợp lệ · Đủ cột bắt buộc</p>
                    {dataset.missingRecommendedColumns.length > 0 && (
                      <p className="mt-0.5 text-amber-700">
                        Chưa có cột bổ sung:{' '}
                        <span className="font-mono-tabular">
                          {dataset.missingRecommendedColumns.join(', ')}
                        </span>
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Detected Columns */}
              {dataset.columns.length > 0 && (
                <details className="text-xs text-slate-600 pt-1">
                  <summary className="cursor-pointer font-medium text-slate-600 hover:text-slate-900 select-none">
                    Xem danh sách {dataset.columns.length} cột đã nhận diện
                  </summary>
                  <p className="mt-2 max-h-28 overflow-y-auto bg-slate-50 border border-slate-200 rounded-lg p-2.5 font-mono-tabular text-[11px] leading-relaxed">
                    {dataset.columns.join(', ')}
                  </p>
                </details>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">
            Tải file dữ liệu Excel đầu vào
          </h2>
          <p className="text-sm text-slate-500">
            Hỗ trợ đối chiếu XML1+XML3, XML1+XML2 hoặc đồng thời cả ba file XML1, XML2 (Thuốc) và XML3 (DVKT).
          </p>
        </div>
        <button
          onClick={onDownloadTemplates}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
        >
          <Download className="w-4 h-4 text-slate-500" />
          <span>Tải bộ file mẫu giả lập (XML1, XML2 &amp; XML3)</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-stretch">
        {renderFileCard(
          'File 1 · Bắt buộc',
          'XML1 – Thông tin người bệnh',
          'Cần có: MA_LK, HO_TEN, MA_KHOA, NGAY_VAO, NGAY_RA.',
          xml1Dataset,
          isParsingXml1,
          xml1InputRef,
          onUploadXml1,
          onClearXml1
        )}
        {renderFileCard(
          'File 2 · Tùy chọn',
          'XML2 – Danh mục thuốc',
          'Cần có khi tải: MA_LK, NGAY_YL, MA_BAC_SI (hỗ trợ TEN_THUOC, MA_THUOC, MA_KHOA).',
          xml2Dataset,
          isParsingXml2,
          xml2InputRef,
          onUploadXml2,
          onClearXml2
        )}
        {renderFileCard(
          'File 3 · Khuyến nghị',
          'XML3 – Dịch vụ kỹ thuật',
          'Cần có khi tải: MA_LK, TEN_DICH_VU, MA_KHOA, NGAY_YL, NGAY_TH_YL, NGAY_KQ.',
          xml3Dataset,
          isParsingXml3,
          xml3InputRef,
          onUploadXml3,
          onClearXml3
        )}
      </div>

      {/* Audit Execution Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-slate-900">
              Sẵn sàng chạy kiểm tra &amp; đối chiếu
            </h3>
            <p className="text-xs text-slate-500">
              Hiển thị tên bệnh nhân và ngày ra viện ở tất cả trường kiểm tra · So sánh trùng y lệnh chéo XML2 &amp; XML3 · Bỏ qua vật tư bơm tiêm, kim tiêm.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {isAuditing && (
              <button
                onClick={onCancelAudit}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-red-50 text-red-700 border border-red-300 text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <X className="w-4 h-4" />
                <span>Hủy</span>
              </button>
            )}
            <button
              onClick={onStartAudit}
              disabled={!canStartAudit}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-sky-700 hover:bg-sky-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4" />
              <span>{isAuditing ? 'Đang kiểm tra...' : 'Bắt đầu kiểm tra'}</span>
            </button>
          </div>
        </div>

        {(isAuditing || progress.percent > 0) && (
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700">{progress.stage}</span>
              <span className="font-mono-tabular font-semibold text-sky-700">
                {progress.percent}%
              </span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-700 rounded-full transition-all duration-200"
                style={{ width: `${progress.percent}%` }}
              />
            </div>
          </div>
        )}

        {auditError && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3.5 text-xs text-red-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{auditError}</span>
          </div>
        )}
      </div>
    </div>
  );
};
