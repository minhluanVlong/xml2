import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  HelpCircle,
  Play,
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
        <div className="bg-white border border-slate-200 rounded-xl p-8 md:p-10">
          <div className="max-w-2xl space-y-4">
            <p className="text-xs font-semibold tracking-wider text-blue-700 uppercase">
              Kiểm soát dữ liệu trước gửi cổng giám định BHYT
            </p>
            <h2 className="text-2xl md:text-3xl font-bold text-slate-900 leading-tight text-balance">
              Sẵn sàng kiểm tra và đối chiếu dữ liệu XML1 &amp; XML3
            </h2>
            <p className="text-sm md:text-base text-slate-600 leading-relaxed">
              Mọi phép kiểm tra được xử lý trực tiếp trên trình duyệt máy tính của bạn,
              không gửi dữ liệu người bệnh lên máy chủ bên ngoài. Tải lên hai file Excel
              XML1 và XML3 để bắt đầu phát hiện sai sót thời gian, mã máy, trùng y lệnh,
              trùng giường và liên kết hồ sơ.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              {hasFilesReady ? (
                <button
                  onClick={onRunAudit}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-4 h-4" />
                  <span>Bắt đầu kiểm tra ngay</span>
                </button>
              ) : (
                <button
                  onClick={() => onNavigate('upload')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Tải dữ liệu XML1 &amp; XML3</span>
                </button>
              )}
              <button
                onClick={() => onNavigate('config')}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Cấu hình danh mục mã máy</span>
              </button>
              <button
                onClick={() => onNavigate('tests')}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Chạy 25 kịch bản kiểm thử</span>
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
            <h3 className="text-sm font-semibold text-slate-900">
              01. Chính xác và truy xuất gốc
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Mỗi cảnh báo đều hiển thị đầy đủ họ tên, MA_LK, tên dịch vụ, giá trị thực tế,
              điều kiện vi phạm và số dòng Excel gốc trên XML1/XML3 để đối chiếu trên HIS.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
            <h3 className="text-sm font-semibold text-slate-900">
              02. Không tự suy đoán dữ liệu
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Không tự điền 00:00:00 hay ngày hiện tại cho ô trống. Không tự thay thế MA_MAY
              bằng MA_MAY_3176. Các trường hợp thiếu căn cứ được tách riêng vào nhóm Thiếu dữ liệu.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
            <h3 className="text-sm font-semibold text-slate-900">
              03. Phân loại 4 nhóm mức độ rõ ràng
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Tách bạch Lỗi xác định (Đỏ), Cảnh báo cần rà soát (Vàng cam), Thiếu dữ liệu (Xám)
              và Hợp lệ (Xanh lá), tránh cộng trùng giữa số lượt lỗi và số bản ghi duy nhất.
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
      iconTone: 'text-blue-600 bg-blue-50',
    },
    {
      label: 'Tổng số dòng XML1',
      value: summary.totalXml1Rows,
      sub: 'Thông tin chung người bệnh',
      icon: Database,
      tone: 'text-slate-900',
      iconTone: 'text-blue-600 bg-blue-50',
    },
    {
      label: 'Tổng số dòng XML3',
      value: summary.totalXml3Rows,
      sub: 'Danh mục dịch vụ kỹ thuật',
      icon: FileSpreadsheet,
      tone: 'text-slate-900',
      iconTone: 'text-blue-600 bg-blue-50',
    },
    {
      label: 'Tổng số lượt dịch vụ',
      value: summary.totalServiceRecords,
      sub: 'Bản ghi XML3 đối chiếu',
      icon: FileSpreadsheet,
      tone: 'text-slate-900',
      iconTone: 'text-slate-600 bg-slate-100',
    },
    {
      label: 'Tổng số lỗi xác định',
      value: summary.totalConfirmedErrors,
      sub: `${summary.uniqueConfirmedErrorRecords.toLocaleString('vi-VN')} bản ghi duy nhất`,
      icon: AlertCircle,
      tone: 'text-red-700',
      iconTone: 'text-red-600 bg-red-50',
    },
    {
      label: 'Tổng số cảnh báo',
      value: summary.totalWarnings,
      sub: `${summary.uniqueWarningRecords.toLocaleString('vi-VN')} bản ghi duy nhất`,
      icon: AlertTriangle,
      tone: 'text-amber-700',
      iconTone: 'text-amber-600 bg-amber-50',
    },
    {
      label: 'Tổng số thiếu dữ liệu',
      value: summary.totalMissingData,
      sub: `${summary.uniqueMissingDataRecords.toLocaleString('vi-VN')} bản ghi duy nhất`,
      icon: HelpCircle,
      tone: 'text-slate-700',
      iconTone: 'text-slate-600 bg-slate-100',
    },
    {
      label: 'Trường hợp hợp lệ',
      value: summary.totalValidRecords,
      sub: 'Dòng XML3 đạt toàn bộ kiểm tra',
      icon: CheckCircle2,
      tone: 'text-emerald-700',
      iconTone: 'text-emerald-600 bg-emerald-50',
    },
  ];

  const categories: Array<{
    key: AuditCategory;
    barColor: string;
    groupLabel: string;
  }> = [
    { key: 'LOI_MA_MAY', barColor: 'bg-red-600', groupLabel: 'Lỗi xác định' },
    { key: 'LOI_THOI_GIAN', barColor: 'bg-red-600', groupLabel: 'Lỗi xác định' },
    { key: 'BAT_THUONG_LIEN_KET', barColor: 'bg-red-500', groupLabel: 'Liên kết XML1-XML3' },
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
      {/* 8 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-xs font-medium text-slate-600">
                  {card.label}
                </span>
                <span className={`p-2 rounded-lg shrink-0 ${card.iconTone}`}>
                  <Icon className="w-4 h-4" />
                </span>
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

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Bar Chart by Category */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Biểu đồ phân loại lỗi và cảnh báo theo nhóm nghiệp vụ
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Nhấn vào từng dòng để mở danh sách chi tiết tương ứng
              </p>
            </div>
            <span className="text-xs text-slate-500 font-mono-tabular">
              Tổng cộng: {totalIssues.toLocaleString('vi-VN')} lượt phát hiện
            </span>
          </div>

          <div className="space-y-3">
            {categories.map((cat) => {
              const count = summary.categoryCounts[cat.key];
              const widthPct = Math.round((count / maxCategoryCount) * 100);
              return (
                <button
                  key={cat.key}
                  onClick={() => onNavigate('results', cat.key)}
                  className="w-full text-left group hover:bg-slate-50 p-2 -mx-2 rounded-lg transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-medium text-slate-800 group-hover:text-blue-700 truncate">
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
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 transition-colors" />
                    </div>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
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

        {/* Severity Distribution & Summary Notes */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-slate-900">
              Tỷ trọng phân loại 4 nhóm mức độ
            </h3>

            <div className="space-y-3 pt-1">
              {[
                {
                  title: 'Nhóm 1 – Lỗi xác định',
                  count: summary.totalConfirmedErrors,
                  unique: summary.uniqueConfirmedErrorRecords,
                  color: 'text-red-700',
                  bar: 'bg-red-600',
                  desc: 'Vi phạm trình tự thời gian, thiếu mã máy bắt buộc, sai liên kết MA_LK.',
                },
                {
                  title: 'Nhóm 2 – Cảnh báo',
                  count: summary.totalWarnings,
                  unique: summary.uniqueWarningRecords,
                  color: 'text-amber-700',
                  bar: 'bg-amber-500',
                  desc: 'Nghi ngờ trùng y lệnh, trùng thời điểm, trùng giường, vượt ngưỡng giờ.',
                },
                {
                  title: 'Nhóm 3 – Thiếu dữ liệu',
                  count: summary.totalMissingData,
                  unique: summary.uniqueMissingDataRecords,
                  color: 'text-slate-700',
                  bar: 'bg-slate-500',
                  desc: 'Thiếu trường thời gian, mã giường hoặc định dạng không xác định.',
                },
                {
                  title: 'Nhóm 4 – Hợp lệ',
                  count: summary.totalValidRecords,
                  unique: summary.totalValidRecords,
                  color: 'text-emerald-700',
                  bar: 'bg-emerald-600',
                  desc: 'Bản ghi dịch vụ XML3 đạt đủ các quy tắc kiểm tra đã kích hoạt.',
                },
              ].map((grp) => (
                <div
                  key={grp.title}
                  className="border border-slate-100 rounded-lg p-3.5 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-semibold ${grp.color}`}>
                      {grp.title}
                    </span>
                    <span className="text-sm font-bold font-mono-tabular text-slate-900">
                      {grp.count.toLocaleString('vi-VN')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">{grp.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Hoàn tất lúc {summary.auditedAt}</span>
            <span className="font-mono-tabular">{summary.durationMs} ms</span>
          </div>
        </div>
      </div>
    </div>
  );
};
