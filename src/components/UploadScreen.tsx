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
  Xml3Row,
} from '../types/bhyt';

interface UploadScreenProps {
  xml1Dataset: ParsedExcelDataset<Xml1Row> | null;
  xml3Dataset: ParsedExcelDataset<Xml3Row> | null;
  isParsingXml1: boolean;
  isParsingXml3: boolean;
  isAuditing: boolean;
  progress: AuditProgress;
  auditError: string | null;
  onUploadXml1: (file: File) => void;
  onUploadXml3: (file: File) => void;
  onClearXml1: () => void;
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
  xml3Dataset,
  isParsingXml1,
  isParsingXml3,
  isAuditing,
  progress,
  auditError,
  onUploadXml1,
  onUploadXml3,
  onClearXml1,
  onClearXml3,
  onStartAudit,
  onCancelAudit,
  onDownloadTemplates,
}) => {
  const xml1InputRef = useRef<HTMLInputElement>(null);
  const xml3InputRef = useRef<HTMLInputElement>(null);

  const canStartAudit =
    Boolean(xml1Dataset && !xml1Dataset.parseError && xml1Dataset.missingRequiredColumns.length === 0) &&
    Boolean(xml3Dataset && !xml3Dataset.parseError && xml3Dataset.missingRequiredColumns.length === 0) &&
    !isParsingXml1 &&
    !isParsingXml3 &&
    !isAuditing;

  const renderFileCard = (
    title: string,
    subtitle: string,
    dataset: ParsedExcelDataset<Xml1Row> | ParsedExcelDataset<Xml3Row> | null,
    isParsing: boolean,
    inputRef: React.RefObject<HTMLInputElement | null>,
    onFileSelect: (file: File) => void,
    onClear: () => void
  ) => (
    <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-5">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">{title}</h3>
            <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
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
            className="border-2 border-dashed border-slate-300 hover:border-blue-500 hover:bg-blue-50/40 rounded-xl p-8 text-center transition-colors cursor-pointer space-y-3"
          >
            <div className="mx-auto w-11 h-11 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
              <Upload className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-800">
                Chọn hoặc kéo thả file Excel (.xlsx, .xls)
              </p>
              <p className="text-xs text-slate-500">
                Tự động nhận diện cột theo tên, không phụ thuộc vị trí cột
              </p>
            </div>
          </div>
        )}

        {isParsing && (
          <div className="border border-slate-200 rounded-xl p-8 text-center space-y-3 bg-slate-50">
            <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm font-medium text-slate-700">
              Đang đọc cấu trúc và dữ liệu Excel...
            </p>
          </div>
        )}

        {dataset && !isParsing && (
          <div className="space-y-4">
            {/* File metadata summary */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <FileSpreadsheet className="w-4 h-4 text-blue-600 shrink-0" />
                  <span className="text-sm font-semibold text-slate-900 truncate">
                    {dataset.fileName}
                  </span>
                </div>
                <button
                  onClick={() => inputRef.current?.click()}
                  disabled={isAuditing}
                  className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap cursor-pointer disabled:opacity-40"
                >
                  Đổi file khác
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 font-mono-tabular">
                <span>Dung lượng: {formatFileSize(dataset.fileSize)}</span>
                <span aria-hidden="true">·</span>
                <span>Sheet: {dataset.sheetName || '-'}</span>
                <span aria-hidden="true">·</span>
                <span>Số dòng: {dataset.totalRows.toLocaleString('vi-VN')}</span>
                <span aria-hidden="true">·</span>
                <span>Số cột: {dataset.columns.length}</span>
              </div>
            </div>

            {/* Structure validation */}
            {dataset.parseError ? (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3.5 flex items-start gap-2.5 text-red-800 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <div>
                  <p className="font-semibold">Lỗi đọc file Excel</p>
                  <p className="mt-0.5">{dataset.parseError}</p>
                </div>
              </div>
            ) : dataset.missingRequiredColumns.length > 0 ? (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3.5 flex items-start gap-2.5 text-red-800 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <div>
                  <p className="font-semibold">Thiếu trường bắt buộc theo cấu trúc BHYT</p>
                  <p className="mt-1 font-mono-tabular">
                    Thiếu: {dataset.missingRequiredColumns.join(', ')}
                  </p>
                </div>
              </div>
            ) : (
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3.5 flex items-start gap-2.5 text-emerald-800 text-xs">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                <div>
                  <p className="font-semibold">Cấu trúc hợp lệ – Đủ các trường bắt buộc</p>
                  {dataset.missingRecommendedColumns.length > 0 && (
                    <p className="mt-1 text-amber-800">
                      Lưu ý các trường bổ sung chưa có trong file:{' '}
                      <span className="font-mono-tabular">
                        {dataset.missingRecommendedColumns.join(', ')}
                      </span>
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Detected Columns List */}
            {dataset.columns.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-slate-600">
                  Danh sách cột phát hiện ({dataset.columns.length} cột):
                </p>
                <div className="max-h-28 overflow-y-auto bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs font-mono-tabular text-slate-700 leading-relaxed">
                  {dataset.columns.join(', ')}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Tải lên dữ liệu XML1 và XML3 từ Excel
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Hỗ trợ định dạng .xlsx và .xls. Dữ liệu được xử lý hoàn toàn tại máy người dùng.
          </p>
        </div>
        <button
          onClick={onDownloadTemplates}
          className="inline-flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          <span>Tải file mẫu giả lập (XML1 &amp; XML3)</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {renderFileCard(
          'File 1: XML1 – Thông tin chung người bệnh',
          'Yêu cầu các cột: MA_LK, HO_TEN, MA_KHOA, NGAY_VAO, NGAY_RA (hỗ trợ MA_BN, NGAY_VAO_NOI_TRU, MA_CSKCB)',
          xml1Dataset,
          isParsingXml1,
          xml1InputRef,
          onUploadXml1,
          onClearXml1
        )}
        {renderFileCard(
          'File 2: XML3 – Danh mục dịch vụ kỹ thuật',
          'Yêu cầu các cột: MA_LK, TEN_DICH_VU, MA_KHOA, NGAY_YL, NGAY_TH_YL, NGAY_KQ (hỗ trợ STT, MA_DICH_VU, MA_GIUONG, MA_MAY, MA_MAY_3176, MA_BAC_SI, NGUOI_THUC_HIEN, TEN_VAT_TU)',
          xml3Dataset,
          isParsingXml3,
          xml3InputRef,
          onUploadXml3,
          onClearXml3
        )}
      </div>

      {/* Audit execution bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Tiến hành đối chiếu và kiểm tra toàn diện
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Liên kết theo MA_LK, kiểm tra 10 cặp thời gian, mã máy, trùng y lệnh, trùng thời điểm, trùng giường và ngưỡng 4 giờ.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {isAuditing && (
              <button
                onClick={onCancelAudit}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-red-50 text-red-700 border border-red-300 text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <X className="w-4 h-4" />
                <span>Hủy thao tác</span>
              </button>
            )}
            <button
              onClick={onStartAudit}
              disabled={!canStartAudit}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4" />
              <span>{isAuditing ? 'Đang kiểm tra...' : 'BẮT ĐẦU KIỂM TRA'}</span>
            </button>
          </div>
        </div>

        {(isAuditing || progress.percent > 0) && (
          <div className="space-y-2 pt-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700">{progress.stage}</span>
              <span className="font-mono-tabular font-semibold text-blue-700">
                {progress.percent}%
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 rounded-full transition-all duration-200"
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
