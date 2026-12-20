import React, { useState } from 'react';
import { CheckCircle2, Download, FileSpreadsheet } from 'lucide-react';
import { exportAuditReportToExcel } from '../engine/excelExporter';
import { AuditConfig, AuditReport } from '../types/bhyt';

interface ExportScreenProps {
  report: AuditReport | null;
  config: AuditConfig;
  xml1FileName?: string;
  xml2FileName?: string;
  xml3FileName?: string;
  onNavigateUpload: () => void;
}

export const ExportScreen: React.FC<ExportScreenProps> = ({
  report,
  config,
  xml1FileName,
  xml2FileName,
  xml3FileName,
  onNavigateUpload,
}) => {
  const [isExporting, setIsExporting] = useState(false);
  const [exportDone, setExportDone] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  if (!report) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
        <p className="text-base font-semibold text-slate-900">
          Chưa có dữ liệu báo cáo để xuất Excel
        </p>
        <p className="text-sm text-slate-500">
          Vui lòng tải file XML1 và XML3 và thực hiện kiểm tra trước khi xuất báo cáo.
        </p>
        <button
          onClick={onNavigateUpload}
          className="inline-flex items-center px-5 py-2.5 bg-sky-700 hover:bg-sky-800 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
        >
          Đi tới màn hình Tải dữ liệu
        </button>
      </div>
    );
  }

  const sheetsPreview = [
    {
      index: 1,
      sheet: 'TONG_HOP',
      desc: 'Tổng hợp thống kê người bệnh, số dòng XML1/XML2/XML3, phân loại 4 nhóm mức độ và từng nhóm lỗi',
      count: 17,
    },
    {
      index: 2,
      sheet: 'TAT_CA_LOI',
      desc: 'Danh sách đầy đủ tất cả lỗi xác định, cảnh báo, thiếu dữ liệu và trường hợp cần xác minh',
      count: report.issues.length,
    },
    {
      index: 3,
      sheet: 'LOI_MA_MAY',
      desc: 'Dịch vụ thuộc danh mục bắt buộc nhưng thiếu MA_MAY (kèm cột MA_MAY_3176 để đối chiếu)',
      count: report.summary.categoryCounts.LOI_MA_MAY,
    },
    {
      index: 4,
      sheet: 'LOI_THOI_GIAN',
      desc: 'Vi phạm 10 cặp trình tự thời gian (NGAY_VAO, NGAY_YL, NGAY_TH_YL, NGAY_KQ, NGAY_RA)',
      count: report.summary.categoryCounts.LOI_THOI_GIAN,
    },
    {
      index: 5,
      sheet: 'TRUNG_Y_LENH',
      desc: 'Cùng MA_BAC_SI và NGAY_YL trên XML2 (Thuốc) và/hoặc XML3 (DVKT) cho >= 2 bệnh nhân (kèm NGAY_RA, trùng gì, chỗ nào)',
      count: report.summary.categoryCounts.TRUNG_Y_LENH,
    },
    {
      index: 6,
      sheet: 'TRUNG_THOI_DIEM',
      desc: 'Cùng NGUOI_THUC_HIEN và NGAY_TH_YL cho từ 2 bệnh nhân khác nhau (loại trừ Giường)',
      count: report.summary.categoryCounts.TRUNG_THOI_DIEM,
    },
    {
      index: 7,
      sheet: 'TRUNG_GIUONG',
      desc: 'Cùng MA_KHOA + MA_GIUONG có thời gian nằm viện giao nhau',
      count: report.summary.categoryCounts.TRUNG_GIUONG,
    },
    {
      index: 8,
      sheet: 'VUOT_4_GIO',
      desc: `Chỉ kiểm tra NGAY_KQ dịch vụ "Giường nội khoa" ngày xuất viện so với NGAY_RA vượt quá ${config.maxResultToDischargeHours} giờ`,
      count: report.summary.categoryCounts.VUOT_4_GIO,
    },
    {
      index: 9,
      sheet: 'THIEU_DU_LIEU',
      desc: 'Thiếu trường bắt buộc, sai định dạng ngày giờ hoặc TEN_VAT_TU chứa Găng tay / Khẩu trang (bỏ qua Bơm tiêm, Kim tiêm)',
      count: report.summary.categoryCounts.THIEU_DU_LIEU,
    },
    {
      index: 10,
      sheet: 'CAN_XAC_MINH',
      desc: 'Bất thường liên kết, trùng MA_LK XML1, khác biệt MA_KHOA, tiếp xúc mốc bàn giao giường',
      count:
        report.summary.categoryCounts.CAN_XAC_MINH +
        report.summary.categoryCounts.BAT_THUONG_LIEN_KET,
    },
  ];

  const handleExport = async () => {
    setIsExporting(true);
    setExportDone(false);
    setExportError(null);
    try {
      await exportAuditReportToExcel(
        report,
        config,
        xml1FileName,
        xml3FileName,
        xml2FileName
      );
      setExportDone(true);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : 'Không thể xuất file báo cáo Excel.'
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">
            Xuất báo cáo kiểm tra chi tiết ra Excel (.xlsx)
          </h2>
          <p className="text-xs text-slate-500">
            File xuất gồm 10 sheet chuẩn hóa, ưu tiên hiển thị <strong className="text-slate-700">HO_TEN</strong> và <strong className="text-slate-700">NGAY_RA</strong> ngay đầu mỗi sheet, cố định dòng tiêu đề, bộ lọc AutoFilter, tự động giãn độ rộng cột, tô màu mức độ lỗi và giữ nguyên số dòng Excel gốc XML1/XML2/XML3. Không thay đổi dữ liệu đầu vào.
          </p>
        </div>
        <button
          onClick={handleExport}
          disabled={isExporting}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-sky-700 hover:bg-sky-800 disabled:bg-slate-400 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          <span>{isExporting ? 'Đang tạo file Excel...' : 'Xuất báo cáo Excel'}</span>
        </button>
      </div>

      {exportDone && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center gap-2.5 text-sm text-emerald-800">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>
            Đã xuất báo cáo Excel gồm 10 sheet thành công! Vui lòng kiểm tra thư mục tải xuống của trình duyệt.
          </span>
        </div>
      )}

      {exportError && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-800">
          {exportError}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">
            Cấu trúc 10 sheet trong file báo cáo
          </h3>
          <span className="text-xs text-slate-500">
            Định dạng: Microsoft Excel (.xlsx)
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
              <tr>
                <th className="py-3 px-4 w-14 text-center">STT</th>
                <th className="py-3 px-4">Tên Sheet</th>
                <th className="py-3 px-4">Nội dung báo cáo</th>
                <th className="py-3 px-4 text-right">Số dòng dữ liệu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sheetsPreview.map((s) => (
                <tr key={s.sheet} className="hover:bg-slate-50">
                  <td className="py-3 px-4 text-center font-mono-tabular text-slate-500">
                    {s.index}
                  </td>
                  <td className="py-3 px-4 font-mono-tabular font-semibold text-sky-800 flex items-center gap-2">
                    <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
                    <span>{s.sheet}</span>
                  </td>
                  <td className="py-3 px-4 text-slate-700">{s.desc}</td>
                  <td className="py-3 px-4 text-right font-mono-tabular font-semibold text-slate-900">
                    {s.count.toLocaleString('vi-VN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
