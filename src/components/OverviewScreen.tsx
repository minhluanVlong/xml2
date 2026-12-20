import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Database,
  FileSpreadsheet,
  HelpCircle,
  Play,
  Settings2,
  Upload,
  Users,
} from 'lucide-react';
import { CATEGORY_LABELS } from '../engine/auditEngine';
import { AuditCategory, AuditReport, ScreenKey } from '../types/bhyt';

interface OverviewScreenProps {
  report: AuditReport | null;
  hasFilesReady: boolean;
  onNavigate: (screen: ScreenKey, resultTab?: AuditCategory) => void;
  onRunAudit: () => void;
}

export const OverviewScreen: React.FC<OverviewScreenProps> = ({
  report,
  hasFilesReady,
  onNavigate,
  onRunAudit,
}) => {
  if (!report) {
    return (
      <div className="space-y-6">
        {/* Clean Editorial Welcome Hero */}
        <div className="bg-white border border-slate-200 rounded-xl p-8 lg:p-10">
          <div className="max-w-3xl space-y-5">
            <p className="text-xs font-semibold tracking-wide text-sky-700">
              Hệ thống rà soát dữ liệu trước khi gửi cổng giám định BHYT
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-tight text-balance">
              Kiểm tra, đối chiếu chính xác XML1, XML2 (Thuốc) và XML3 (DVKT)
            </h2>
            <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed max-w-2xl">
              Dữ liệu Excel được phân tích trực tiếp trên trình duyệt tại máy của bạn.
              Mọi cảnh báo đều đính kèm tên bệnh nhân, ngày ra viện, vị trí dòng gốc
              và điều kiện đối chiếu để rà soát nhanh trên phần mềm HIS.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              {hasFilesReady ? (
                <button
                  onClick={onRunAudit}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-sky-700 hover:bg-sky-800 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-4 h-4" />
                  <span>Bắt đầu kiểm tra ngay</span>
                </button>
              ) : (
                <button
                  onClick={() => onNavigate('upload')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-sky-700 hover:bg-sky-800 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-4 h-4" />
                  <span>Tải file Excel XML1 / XML2 / XML3</span>
                </button>
              )}
              <button
                onClick={() => onNavigate('config')}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <Settings2 className="w-4 h-4 text-slate-500" />
                <span>Cấu hình danh mục mã máy</span>
              </button>
              <button
                onClick={() => onNavigate('tests')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Chạy 30 kịch bản kiểm thử</span>
              </button>
            </div>
          </div>
        </div>

        {/* 3-Step Visual Workflow */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          <button
            onClick={() => onNavigate('upload')}
            className="text-left bg-white border border-slate-200 hover:border-sky-300 rounded-xl p-6 space-y-3 transition-colors cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono-tabular font-semibold text-sky-700">
                Bước 01
              </span>
              <Upload className="w-4 h-4 text-slate-400 group-hover:text-sky-700 transition-colors" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">
              Tải lên file XML1, XML2, XML3
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Nhận diện cột tự động theo tên không phụ thuộc thứ tự cột. Hỗ trợ XML2 thuốc tùy chọn để dò trùng y lệnh chéo.
            </p>
          </button>

          <button
            onClick={() => onNavigate('config')}
            className="text-left bg-white border border-slate-200 hover:border-sky-300 rounded-xl p-6 space-y-3 transition-colors cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono-tabular font-semibold text-sky-700">
                Bước 02
              </span>
              <Settings2 className="w-4 h-4 text-slate-400 group-hover:text-sky-700 transition-colors" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">
              Kiểm tra 9 nhóm nghiệp vụ
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Mã máy (13 nhóm mặc định), 10 cặp thời gian, trùng y lệnh bác sĩ, trùng giờ thực hiện, trùng giường và vượt 4 giờ.
            </p>
          </button>

          <button
            onClick={() => onNavigate('results')}
            className="text-left bg-white border border-slate-200 hover:border-sky-300 rounded-xl p-6 space-y-3 transition-colors cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono-tabular font-semibold text-sky-700">
                Bước 03
              </span>
              <ClipboardCheck className="w-4 h-4 text-slate-400 group-hover:text-sky-700 transition-colors" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">
              Tra cứu &amp; xuất Excel 10 sheet
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Luôn hiển thị tên bệnh nhân và ngày ra viện ở đầu bảng. Lọc chi tiết trên từng cột và xuất báo cáo chuẩn HIS.
            </p>
          </button>
        </div>

        {/* Core Audit Principles Strip */}
        <div className="bg-white border border-slate-200 rounded-xl px-6 py-5 grid grid-cols-1 md:grid-cols-3 gap-6 divide-y md:divide-y-0 md:divide-x divide-slate-100">
          <div className="space-y-1">
            <h4 className="text-xs font-semibold text-slate-900">
              Truy xuất nguyên gốc
            </h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              Giữ nguyên số dòng Excel trên XML1, XML2 và XML3; không tự ý ghép theo số thứ tự dòng hay bỏ qua bản ghi trùng.
            </p>
          </div>
          <div className="pt-4 md:pt-0 md:pl-6 space-y-1">
            <h4 className="text-xs font-semibold text-slate-900">
              Không tự suy đoán dữ liệu
            </h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              Không tự điền giờ cho ô trống, không thay thế MA_MAY bằng MA_MAY_3176. Ô thiếu căn cứ được tách riêng rõ ràng.
            </p>
          </div>
          <div className="pt-4 md:pt-0 md:pl-6 space-y-1">
            <h4 className="text-xs font-semibold text-slate-900">
              Lọc vật tư chính xác
            </h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              Cột TEN_VAT_TU chỉ rà soát găng tay và khẩu trang; bỏ qua bơm tiêm, kim tiêm. Dòng vật tư không cần NGAY_KQ và được để trống TEN_DICH_VU.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const { summary } = report;

  const kpiCards = [
    {
      label: 'Tổng số người bệnh',
      value: summary.totalPatients,
      sub: 'Hồ sơ duy nhất XML1',
      icon: Users,
      tone: 'text-slate-900',
      iconColor: 'text-sky-700',
    },
    {
      label: 'Dòng XML1 (Hồ sơ)',
      value: summary.totalXml1Rows,
      sub: 'Thông tin chung người bệnh',
      icon: Database,
      tone: 'text-slate-900',
      iconColor: 'text-sky-700',
    },
    {
      label: 'Dòng XML2 (Thuốc)',
      value: summary.totalXml2Rows,
      sub:
        summary.totalXml2Rows > 0
          ? 'Đã so sánh trùng y lệnh'
          : 'Không tải file XML2',
      icon: FileSpreadsheet,
      tone: 'text-slate-900',
      iconColor: 'text-slate-500',
    },
    {
      label: 'Dòng XML3 (DVKT)',
      value: summary.totalXml3Rows,
      sub: 'Danh mục dịch vụ kỹ thuật',
      icon: FileSpreadsheet,
      tone: 'text-slate-900',
      iconColor: 'text-sky-700',
    },
    {
      label: 'Lỗi xác định (Nhóm 1)',
      value: summary.totalConfirmedErrors,
      sub: `${summary.uniqueConfirmedErrorRecords.toLocaleString('vi-VN')} bản ghi duy nhất`,
      icon: AlertCircle,
      tone: 'text-red-700',
      iconColor: 'text-red-600',
    },
    {
      label: 'Cảnh báo (Nhóm 2)',
      value: summary.totalWarnings,
      sub: `${summary.uniqueWarningRecords.toLocaleString('vi-VN')} bản ghi duy nhất`,
      icon: AlertTriangle,
      tone: 'text-amber-700',
      iconColor: 'text-amber-600',
    },
    {
      label: 'Thiếu dữ liệu / Vật tư',
      value: summary.totalMissingData,
      sub: `${summary.uniqueMissingDataRecords.toLocaleString('vi-VN')} bản ghi duy nhất`,
      icon: HelpCircle,
      tone: 'text-slate-700',
      iconColor: 'text-slate-500',
    },
    {
      label: 'Dòng XML3 hợp lệ',
      value: summary.totalValidRecords,
      sub: 'Đạt toàn bộ kiểm tra',
      icon: CheckCircle2,
      tone: 'text-emerald-700',
      iconColor: 'text-emerald-600',
    },
  ];

  const categories: Array<{
    key: AuditCategory;
    barColor: string;
    groupLabel: string;
  }> = [
    { key: 'LOI_MA_MAY', barColor: 'bg-red-600', groupLabel: 'Lỗi xác định' },
    { key: 'LOI_THOI_GIAN', barColor: 'bg-red-600', groupLabel: 'Lỗi xác định' },
    { key: 'BAT_THUONG_LIEN_KET', barColor: 'bg-red-500', groupLabel: 'Liên kết hồ sơ' },
    { key: 'TRUNG_Y_LENH', barColor: 'bg-amber-500', groupLabel: 'Cảnh báo' },
    { key: 'TRUNG_THOI_DIEM', barColor: 'bg-amber-500', groupLabel: 'Cảnh báo' },
    { key: 'TRUNG_GIUONG', barColor: 'bg-amber-500', groupLabel: 'Cảnh báo' },
    { key: 'VUOT_4_GIO', barColor: 'bg-amber-500', groupLabel: 'Cảnh báo' },
    { key: 'THIEU_DU_LIEU', barColor: 'bg-slate-500', groupLabel: 'Thiếu dữ liệu' },
    { key: 'CAN_XAC_MINH', barColor: 'bg-amber-600', groupLabel: 'Cần xác minh' },
  ];

  const maxCategoryCount = Math.max(
    1,
    ...categories.map((c) => summary.categoryCounts[c.key])
  );

  const totalIssues =
    summary.totalConfirmedErrors + summary.totalWarnings + summary.totalMissingData;

  return (
    <div className="space-y-6">
      {/* 8 KPI Cards — flat, clean, tabular numbers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-slate-500">
                  {card.label}
                </span>
                <Icon className={`w-4 h-4 shrink-0 ${card.iconColor}`} />
              </div>
              <div>
                <div
                  className={`text-2xl font-bold font-mono-tabular ${card.tone}`}
                >
                  {card.value.toLocaleString('vi-VN')}
                </div>
                <p className="text-xs text-slate-500 mt-1">{card.sub}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Category Breakdown & 4-Group Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Phân loại kết quả theo nhóm kiểm tra
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Nhấn vào từng nhóm để xem ngay danh sách kèm tên bệnh nhân và ngày ra viện
              </p>
            </div>
            <span className="text-xs text-slate-500 font-mono-tabular">
              Tổng: {totalIssues.toLocaleString('vi-VN')} lượt
            </span>
          </div>

          <div className="space-y-2.5">
            {categories.map((cat) => {
              const count = summary.categoryCounts[cat.key];
              const widthPct = Math.round((count / maxCategoryCount) * 100);
              return (
                <button
                  key={cat.key}
                  onClick={() => onNavigate('results', cat.key)}
                  className="w-full text-left group hover:bg-slate-50 px-3 py-2 -mx-3 rounded-lg transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-medium text-slate-800 group-hover:text-sky-700 truncate">
                        {CATEGORY_LABELS[cat.key]}
                      </span>
                      <span className="text-xs text-slate-400 shrink-0">
                        · {cat.groupLabel}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-semibold font-mono-tabular text-slate-900">
                        {count.toLocaleString('vi-VN')}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-sky-700 transition-colors" />
                    </div>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${cat.barColor}`}
                      style={{ width: `${count > 0 ? Math.max(widthPct, 2) : 0}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4-Group Distribution with hairline dividers */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-4">
              Tỷ trọng 4 nhóm mức độ
            </h3>

            <div className="divide-y divide-slate-100">
              {[
                {
                  title: 'Nhóm 1 · Lỗi xác định',
                  count: summary.totalConfirmedErrors,
                  color: 'text-red-700',
                  desc: 'Vi phạm trình tự thời gian, thiếu mã máy bắt buộc, sai liên kết MA_LK.',
                },
                {
                  title: 'Nhóm 2 · Cảnh báo',
                  count: summary.totalWarnings,
                  color: 'text-amber-700',
                  desc: 'Trùng y lệnh XML2/XML3, trùng giờ thực hiện, trùng giường, vượt 4 giờ.',
                },
                {
                  title: 'Nhóm 3 · Thiếu dữ liệu',
                  count: summary.totalMissingData,
                  color: 'text-slate-700',
                  desc: 'Thiếu trường bắt buộc, sai định dạng ngày giờ hoặc vật tư Găng tay/Khẩu trang.',
                },
                {
                  title: 'Nhóm 4 · Hợp lệ',
                  count: summary.totalValidRecords,
                  color: 'text-emerald-700',
                  desc: 'Dòng dịch vụ XML3 đạt toàn bộ quy tắc kiểm tra.',
                },
              ].map((grp) => (
                <div key={grp.title} className="py-3 first:pt-0 last:pb-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-semibold ${grp.color}`}>
                      {grp.title}
                    </span>
                    <span className="text-sm font-bold font-mono-tabular text-slate-900">
                      {grp.count.toLocaleString('vi-VN')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {grp.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Cập nhật lúc {summary.auditedAt}</span>
            <span className="font-mono-tabular">{summary.durationMs} ms</span>
          </div>
        </div>
      </div>
    </div>
  );
};
