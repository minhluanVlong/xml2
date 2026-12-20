import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  FilterX,
  Search,
  X,
} from 'lucide-react';
import {
  AuditIssue,
  AuditReport,
  ResultTabKey,
  SeverityGroup,
} from '../types/bhyt';

interface ResultsScreenProps {
  report: AuditReport | null;
  activeTab: ResultTabKey;
  onChangeTab: (tab: ResultTabKey) => void;
  onNavigateUpload: () => void;
}

const TABS: Array<{ key: ResultTabKey; label: string }> = [
  { key: 'TAT_CA', label: 'Tất cả kết quả' },
  { key: 'LOI_MA_MAY', label: 'Lỗi mã máy' },
  { key: 'LOI_THOI_GIAN', label: 'Lỗi thời gian' },
  { key: 'TRUNG_Y_LENH', label: 'Trùng y lệnh' },
  { key: 'TRUNG_THOI_DIEM', label: 'Trùng thời điểm thực hiện' },
  { key: 'TRUNG_GIUONG', label: 'Trùng giường' },
  { key: 'VUOT_4_GIO', label: 'Vượt quá 4 giờ' },
  { key: 'THIEU_DU_LIEU', label: 'Thiếu dữ liệu' },
  { key: 'BAT_THUONG_LIEN_KET', label: 'Bất thường liên kết' },
  { key: 'CAN_XAC_MINH', label: 'Cần xác minh' },
];

type SortField =
  | 'HO_TEN'
  | 'NGAY_RA'
  | 'MUC_DO'
  | 'NGUON_DU_LIEU'
  | 'MA_LK'
  | 'MA_BN'
  | 'MA_KHOA'
  | 'LOAI_LOI'
  | 'TRUNG_NHUNG_GI'
  | 'CHO_NAO'
  | 'TEN_DICH_VU'
  | 'TEN_VAT_TU'
  | 'MA_MAY'
  | 'MA_GIUONG'
  | 'MA_BAC_SI'
  | 'NGUOI_THUC_HIEN'
  | 'NGAY_VAO'
  | 'NGAY_YL'
  | 'NGAY_TH_YL'
  | 'NGAY_KQ'
  | 'GIA_TRI_THUC_TE'
  | 'DONG_XML1'
  | 'DONG_XML2'
  | 'DONG_XML3';

interface ColumnFilters {
  HO_TEN: string;
  NGAY_RA: string;
  MUC_DO: string;
  NGUON_DU_LIEU: string;
  MA_LK: string;
  MA_BN: string;
  MA_KHOA: string;
  LOAI_LOI: string;
  TRUNG_NHUNG_GI: string;
  CHO_NAO: string;
  TEN_DICH_VU: string;
  TEN_VAT_TU: string;
  MA_MAY: string;
  MA_GIUONG: string;
  MA_BAC_SI: string;
  NGUOI_THUC_HIEN: string;
  NGAY_VAO: string;
  NGAY_YL: string;
  NGAY_TH_YL: string;
  NGAY_KQ: string;
  GIA_TRI_THUC_TE: string;
  DONG_XML1: string;
  DONG_XML2: string;
  DONG_XML3: string;
}

const EMPTY_FILTERS: ColumnFilters = {
  HO_TEN: '',
  NGAY_RA: '',
  MUC_DO: '',
  NGUON_DU_LIEU: '',
  MA_LK: '',
  MA_BN: '',
  MA_KHOA: '',
  LOAI_LOI: '',
  TRUNG_NHUNG_GI: '',
  CHO_NAO: '',
  TEN_DICH_VU: '',
  TEN_VAT_TU: '',
  MA_MAY: '',
  MA_GIUONG: '',
  MA_BAC_SI: '',
  NGUOI_THUC_HIEN: '',
  NGAY_VAO: '',
  NGAY_YL: '',
  NGAY_TH_YL: '',
  NGAY_KQ: '',
  GIA_TRI_THUC_TE: '',
  DONG_XML1: '',
  DONG_XML2: '',
  DONG_XML3: '',
};

function getSeverityTextClass(severity: SeverityGroup): string {
  switch (severity) {
    case 'NHOM_1_LOI':
      return 'text-red-700';
    case 'NHOM_2_CANH_BAO':
      return 'text-amber-700';
    case 'NHOM_3_THIEU_DU_LIEU':
      return 'text-slate-700';
    case 'NHOM_4_HOP_LE':
      return 'text-emerald-700';
  }
}

function getSeverityBarClass(severity: SeverityGroup): string {
  switch (severity) {
    case 'NHOM_1_LOI':
      return 'bg-red-600';
    case 'NHOM_2_CANH_BAO':
      return 'bg-amber-500';
    case 'NHOM_3_THIEU_DU_LIEU':
      return 'bg-slate-400';
    case 'NHOM_4_HOP_LE':
      return 'bg-emerald-600';
  }
}

export const ResultsScreen: React.FC<ResultsScreenProps> = ({
  report,
  activeTab,
  onChangeTab,
  onNavigateUpload,
}) => {
  const [colFilters, setColFilters] = useState<ColumnFilters>(EMPTY_FILTERS);
  const [quickSearch, setQuickSearch] = useState('');
  const [sortField, setSortField] = useState<SortField>('DONG_XML3');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [selectedIssue, setSelectedIssue] = useState<AuditIssue | null>(null);

  const setFilter = (field: keyof ColumnFilters, value: string) => {
    setColFilters((prev) => ({ ...prev, [field]: value }));
    setPage(1);
  };

  const hasActiveFilters = useMemo(() => {
    if (quickSearch.trim() !== '') return true;
    return Object.values(colFilters).some((v) => v.trim() !== '');
  }, [colFilters, quickSearch]);

  const clearAllFilters = () => {
    setColFilters(EMPTY_FILTERS);
    setQuickSearch('');
    setPage(1);
  };

  const tabCount = (tabKey: ResultTabKey): number => {
    if (!report) return 0;
    if (tabKey === 'TAT_CA') return report.issues.length;
    return report.summary.categoryCounts[tabKey];
  };

  const filteredIssues = useMemo(() => {
    if (!report) return [];
    const qAll = quickSearch.trim().toLowerCase();

    const fPairs = (
      Object.entries(colFilters) as Array<[keyof ColumnFilters, string]>
    )
      .map(([k, v]) => [k, v.trim().toLowerCase()] as const)
      .filter(([, v]) => v !== '');

    const list = report.issues.filter((iss) => {
      if (activeTab !== 'TAT_CA' && iss.category !== activeTab) return false;

      if (qAll) {
        const hay = `${iss.NGUON_DU_LIEU || ''} ${iss.HO_TEN} ${iss.NGAY_RA} ${iss.MA_BN} ${iss.MA_LK} ${iss.MA_KHOA} ${iss.TEN_DICH_VU} ${iss.TEN_VAT_TU} ${iss.MA_BAC_SI} ${iss.NGUOI_THUC_HIEN} ${iss.TRUNG_NHUNG_GI || ''} ${iss.CHO_NAO || ''} ${iss.LOAI_LOI} ${iss.NOI_DUNG_LOI}`.toLowerCase();
        if (!hay.includes(qAll)) return false;
      }

      for (const [key, filterVal] of fPairs) {
        if (key === 'MUC_DO') {
          if (iss.severity !== filterVal && iss.MUC_DO.toLowerCase() !== filterVal)
            return false;
        } else if (key === 'MA_KHOA') {
          if (!iss.MA_KHOA.toLowerCase().includes(filterVal)) return false;
        } else if (key === 'LOAI_LOI') {
          const combined = `${iss.LOAI_LOI} ${iss.NOI_DUNG_LOI}`.toLowerCase();
          if (!combined.includes(filterVal)) return false;
        } else if (key === 'NGUON_DU_LIEU') {
          const cellVal = String(iss.NGUON_DU_LIEU || 'XML3 (DVKT)').toLowerCase();
          if (!cellVal.includes(filterVal)) return false;
        } else {
          const cellVal = String(iss[key] || '').toLowerCase();
          if (!cellVal.includes(filterVal)) return false;
        }
      }

      return true;
    });

    list.sort((a, b) => {
      if (
        sortField === 'DONG_XML3' ||
        sortField === 'DONG_XML2' ||
        sortField === 'DONG_XML1'
      ) {
        const na = parseInt(a[sortField] || '', 10) || 0;
        const nb = parseInt(b[sortField] || '', 10) || 0;
        return sortAsc ? na - nb : nb - na;
      }
      const va = String(a[sortField] || '');
      const vb = String(b[sortField] || '');
      return sortAsc ? va.localeCompare(vb, 'vi') : vb.localeCompare(va, 'vi');
    });

    return list;
  }, [report, activeTab, quickSearch, colFilters, sortField, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredIssues.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedIssues = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredIssues.slice(start, start + pageSize);
  }, [filteredIssues, safePage, pageSize]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((v) => !v);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
    setPage(1);
  };

  if (!report) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
        <p className="text-base font-semibold text-slate-900">
          Chưa có kết quả kiểm tra
        </p>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          Hãy tải file Excel XML1 và XML3 (kèm XML2 nếu có) rồi bấm Bắt đầu kiểm tra để xem chi tiết từng lỗi.
        </p>
        <div className="pt-2">
          <button
            onClick={onNavigateUpload}
            className="inline-flex items-center px-5 py-2.5 bg-sky-700 hover:bg-sky-800 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Đi tới màn hình Tải dữ liệu
          </button>
        </div>
      </div>
    );
  }

  // HO_TEN & NGAY_RA are pinned right at the front on EVERY tab for instant traceability
  const columns: Array<{
    field: SortField;
    label: string;
    minWidth: string;
    filterType: 'text' | 'severity' | 'khoa';
    placeholder?: string;
    stickyClass?: string;
  }> = [
    {
      field: 'HO_TEN',
      label: 'Tên bệnh nhân (HO_TEN)',
      minWidth: 'w-[190px] min-w-[190px] max-w-[190px]',
      filterType: 'text',
      placeholder: 'Lọc họ tên...',
      stickyClass:
        'sticky left-[52px] z-20 shadow-[2px_0_6px_-2px_rgba(15,23,42,0.08)]',
    },
    {
      field: 'NGAY_RA',
      label: 'Ngày ra viện (NGAY_RA)',
      minWidth: 'min-w-[200px]',
      filterType: 'text',
      placeholder: 'Lọc ngày ra...',
    },
    { field: 'MUC_DO', label: 'Mức độ', minWidth: 'min-w-[160px]', filterType: 'severity' },
    { field: 'NGUON_DU_LIEU', label: 'Nguồn', minWidth: 'min-w-[125px]', filterType: 'text', placeholder: 'XML2/XML3...' },
    { field: 'MA_LK', label: 'MA_LK', minWidth: 'min-w-[130px]', filterType: 'text', placeholder: 'Lọc MA_LK...' },
    { field: 'MA_BN', label: 'MA_BN', minWidth: 'min-w-[110px]', filterType: 'text', placeholder: 'Lọc MA_BN...' },
    { field: 'MA_KHOA', label: 'MA_KHOA', minWidth: 'min-w-[115px]', filterType: 'khoa' },
    { field: 'LOAI_LOI', label: 'Loại lỗi / Nội dung', minWidth: 'min-w-[240px]', filterType: 'text', placeholder: 'Lọc loại lỗi...' },
    { field: 'TRUNG_NHUNG_GI', label: 'Trùng những gì', minWidth: 'min-w-[230px]', filterType: 'text', placeholder: 'Lọc mục trùng...' },
    { field: 'CHO_NAO', label: 'Trùng chỗ nào', minWidth: 'min-w-[240px]', filterType: 'text', placeholder: 'Lọc vị trí...' },
    { field: 'TEN_DICH_VU', label: 'Tên thuốc / Dịch vụ', minWidth: 'min-w-[210px]', filterType: 'text', placeholder: 'Lọc thuốc/DV...' },
    { field: 'TEN_VAT_TU', label: 'TEN_VAT_TU', minWidth: 'min-w-[160px]', filterType: 'text', placeholder: 'Lọc vật tư...' },
    { field: 'MA_MAY', label: 'MA_MAY', minWidth: 'min-w-[110px]', filterType: 'text', placeholder: 'Lọc mã máy...' },
    { field: 'MA_GIUONG', label: 'MA_GIUONG', minWidth: 'min-w-[105px]', filterType: 'text', placeholder: 'Lọc giường...' },
    { field: 'MA_BAC_SI', label: 'MA_BAC_SI', minWidth: 'min-w-[115px]', filterType: 'text', placeholder: 'Lọc bác sĩ...' },
    { field: 'NGUOI_THUC_HIEN', label: 'NGUOI_THUC_HIEN', minWidth: 'min-w-[145px]', filterType: 'text', placeholder: 'Lọc người TH...' },
    { field: 'NGAY_VAO', label: 'NGAY_VAO', minWidth: 'min-w-[145px]', filterType: 'text', placeholder: 'Lọc ngày vào...' },
    { field: 'NGAY_YL', label: 'NGAY_YL', minWidth: 'min-w-[145px]', filterType: 'text', placeholder: 'Lọc ngày YL...' },
    { field: 'NGAY_TH_YL', label: 'NGAY_TH_YL', minWidth: 'min-w-[145px]', filterType: 'text', placeholder: 'Lọc ngày TH...' },
    { field: 'NGAY_KQ', label: 'NGAY_KQ', minWidth: 'min-w-[145px]', filterType: 'text', placeholder: 'Lọc ngày KQ...' },
    { field: 'GIA_TRI_THUC_TE', label: 'Giá trị thực tế', minWidth: 'min-w-[205px]', filterType: 'text', placeholder: 'Lọc giá trị...' },
    { field: 'DONG_XML1', label: 'Dòng X1', minWidth: 'min-w-[85px]', filterType: 'text', placeholder: 'Dòng X1...' },
    { field: 'DONG_XML2', label: 'Dòng X2', minWidth: 'min-w-[85px]', filterType: 'text', placeholder: 'Dòng X2...' },
    { field: 'DONG_XML3', label: 'Dòng X3', minWidth: 'min-w-[85px]', filterType: 'text', placeholder: 'Dòng X3...' },
  ];

  return (
    <div className="space-y-4">
      {/* 10 Tabs Navigation - Clean Underline Style */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="flex overflow-x-auto border-b border-slate-200 px-2">
          {TABS.map((t) => {
            const count = tabCount(t.key);
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                onClick={() => {
                  onChangeTab(t.key);
                  setPage(1);
                }}
                className={`relative px-3.5 py-3 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 border-b-2 -mb-px ${
                  active
                    ? 'border-sky-700 text-sky-800 font-semibold'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`font-mono-tabular text-[11px] ${
                    active ? 'text-sky-700' : 'text-slate-400'
                  }`}
                >
                  {count.toLocaleString('vi-VN')}
                </span>
              </button>
            );
          })}
        </div>

        {/* Quick Search & Filter Controls Bar */}
        <div className="p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-50/40">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative flex-1 min-w-[240px] max-w-md">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={quickSearch}
                onChange={(e) => {
                  setQuickSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Tìm nhanh theo tên BN, ngày ra, MA_LK, thuốc/DV, bác sĩ..."
                className="w-full pl-8 pr-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
              />
            </div>

            <select
              value={colFilters.TEN_DICH_VU}
              onChange={(e) => setFilter('TEN_DICH_VU', e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-700 max-w-[210px] focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
            >
              <option value="">Chọn nhanh dịch vụ</option>
              {report.summary.services.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={colFilters.LOAI_LOI}
              onChange={(e) => setFilter('LOAI_LOI', e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-700 max-w-[210px] focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
            >
              <option value="">Chọn nhanh loại lỗi</option>
              {report.summary.errorTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500 shrink-0">
            <span>
              Hiển thị{' '}
              <strong className="text-slate-900 font-mono-tabular">
                {filteredIssues.length.toLocaleString('vi-VN')}
              </strong>{' '}
              kết quả
            </span>
            {hasActiveFilters && (
              <button
                onClick={clearAllFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 border border-red-200 rounded-lg cursor-pointer whitespace-nowrap transition-colors"
              >
                <FilterX className="w-3.5 h-3.5" />
                <span>Xóa bộ lọc</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Data Table with Pinned Patient Name & Discharge Date + Per-Field Filter Row */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              {/* Row 1: Column Sort Headers */}
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                <th className="py-2.5 px-2 font-semibold w-[52px] min-w-[52px] max-w-[52px] text-center sticky left-0 bg-slate-50 z-30">
                  STT
                </th>
                {columns.map((col) => (
                  <th
                    key={col.field}
                    className={`py-2.5 px-2.5 font-semibold bg-slate-50 ${col.minWidth} ${
                      col.stickyClass || ''
                    }`}
                  >
                    <button
                      onClick={() => toggleSort(col.field)}
                      className="inline-flex items-center gap-1 hover:text-sky-700 cursor-pointer whitespace-nowrap"
                    >
                      <span>{col.label}</span>
                      <ArrowUpDown
                        className={`w-3 h-3 shrink-0 ${
                          sortField === col.field ? 'text-sky-700' : 'text-slate-400'
                        }`}
                      />
                    </button>
                  </th>
                ))}
                <th className="py-2.5 px-3 font-semibold text-center whitespace-nowrap bg-slate-50">
                  Chi tiết
                </th>
              </tr>

              {/* Row 2: Per-Column Inline Filters for Every Field */}
              <tr className="bg-slate-50/80 border-b border-slate-200">
                <th className="py-1.5 px-2 text-center text-[10px] text-slate-400 font-normal w-[52px] min-w-[52px] max-w-[52px] sticky left-0 bg-slate-50 z-30">
                  Lọc
                </th>
                {columns.map((col) => (
                  <th
                    key={`filter_${col.field}`}
                    className={`py-1.5 px-2 font-normal bg-slate-50 ${
                      col.stickyClass || ''
                    }`}
                  >
                    {col.filterType === 'severity' ? (
                      <select
                        value={colFilters.MUC_DO}
                        onChange={(e) => setFilter('MUC_DO', e.target.value)}
                        className="w-full px-2 py-1 text-[11px] border border-slate-300 rounded bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-sky-600 focus:border-sky-600"
                      >
                        <option value="">Tất cả mức độ</option>
                        <option value="NHOM_1_LOI">Nhóm 1 – Lỗi xác định</option>
                        <option value="NHOM_2_CANH_BAO">Nhóm 2 – Cảnh báo</option>
                        <option value="NHOM_3_THIEU_DU_LIEU">Nhóm 3 – Thiếu dữ liệu</option>
                      </select>
                    ) : col.filterType === 'khoa' ? (
                      <select
                        value={colFilters.MA_KHOA}
                        onChange={(e) => setFilter('MA_KHOA', e.target.value)}
                        className="w-full px-2 py-1 text-[11px] border border-slate-300 rounded bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-sky-600 focus:border-sky-600"
                      >
                        <option value="">Tất cả khoa</option>
                        {report.summary.departments.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={colFilters[col.field as keyof ColumnFilters]}
                        onChange={(e) =>
                          setFilter(
                            col.field as keyof ColumnFilters,
                            e.target.value
                          )
                        }
                        placeholder={col.placeholder || 'Lọc...'}
                        className="w-full px-2 py-1 text-[11px] border border-slate-300 rounded bg-white text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-sky-600 focus:border-sky-600"
                      />
                    )}
                  </th>
                ))}
                <th className="py-1.5 px-2 bg-slate-50" />
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {pagedIssues.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length + 2}
                    className="py-12 text-center text-sm text-slate-500"
                  >
                    Không có lỗi hoặc cảnh báo nào khớp với điều kiện lọc.
                  </td>
                </tr>
              ) : (
                pagedIssues.map((iss, idx) => (
                  <tr
                    key={iss.id}
                    onClick={() => setSelectedIssue(iss)}
                    className="group hover:bg-sky-50/50 transition-colors cursor-pointer"
                  >
                    <td className="py-2.5 px-2 text-center font-mono-tabular text-slate-500 w-[52px] min-w-[52px] max-w-[52px] sticky left-0 bg-white group-hover:bg-sky-50/50 z-10">
                      {(safePage - 1) * pageSize + idx + 1}
                    </td>

                    {/* Pinned HO_TEN */}
                    <td
                      className="py-2.5 px-2.5 font-semibold text-slate-900 w-[190px] min-w-[190px] max-w-[190px] truncate sticky left-[52px] bg-white group-hover:bg-sky-50/50 z-10 shadow-[2px_0_6px_-2px_rgba(15,23,42,0.08)]"
                      title={iss.HO_TEN}
                    >
                      {iss.HO_TEN || '-'}
                    </td>

                    {/* Prominent NGAY_RA right next to HO_TEN on ALL tabs */}
                    <td
                      className="py-2.5 px-2.5 font-mono-tabular text-sky-900 font-medium max-w-[260px] truncate"
                      title={iss.NGAY_RA}
                    >
                      {iss.NGAY_RA || '-'}
                    </td>

                    {/* Crisp unboxed severity indicator */}
                    <td className="py-2.5 px-2.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-semibold ${getSeverityTextClass(
                          iss.severity
                        )}`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${getSeverityBarClass(
                            iss.severity
                          )}`}
                        />
                        <span>{iss.MUC_DO}</span>
                      </span>
                    </td>

                    <td className="py-2.5 px-2.5 text-slate-700 font-medium whitespace-nowrap">
                      {iss.NGUON_DU_LIEU || 'XML3 (DVKT)'}
                    </td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-slate-700 max-w-[140px] truncate">
                      {iss.MA_LK}
                    </td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-slate-700 whitespace-nowrap">
                      {iss.MA_BN}
                    </td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-slate-700 whitespace-nowrap">
                      {iss.MA_KHOA}
                    </td>
                    <td className="py-2.5 px-2.5 max-w-[260px]">
                      <div className="font-semibold text-slate-900 truncate">
                        {iss.LOAI_LOI}
                      </div>
                      <div className="text-slate-500 truncate mt-0.5">
                        {iss.NOI_DUNG_LOI}
                      </div>
                    </td>
                    <td
                      className="py-2.5 px-2.5 text-slate-800 max-w-[260px] truncate"
                      title={iss.TRUNG_NHUNG_GI || '-'}
                    >
                      {iss.TRUNG_NHUNG_GI || '-'}
                    </td>
                    <td
                      className="py-2.5 px-2.5 text-slate-700 max-w-[260px] truncate"
                      title={iss.CHO_NAO || '-'}
                    >
                      {iss.CHO_NAO || '-'}
                    </td>
                    <td
                      className="py-2.5 px-2.5 text-slate-800 max-w-[220px] truncate"
                      title={iss.TEN_DICH_VU}
                    >
                      {iss.TEN_DICH_VU}
                    </td>
                    <td className="py-2.5 px-2.5 text-slate-800 max-w-[170px] truncate">
                      {iss.TEN_VAT_TU}
                    </td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-slate-700 whitespace-nowrap">
                      {iss.MA_MAY}
                    </td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-slate-700 whitespace-nowrap">
                      {iss.MA_GIUONG}
                    </td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-slate-700 whitespace-nowrap">
                      {iss.MA_BAC_SI}
                    </td>
                    <td className="py-2.5 px-2.5 text-slate-700 max-w-[160px] truncate">
                      {iss.NGUOI_THUC_HIEN}
                    </td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-slate-600 whitespace-nowrap">
                      {iss.NGAY_VAO}
                    </td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-slate-600 whitespace-nowrap">
                      {iss.NGAY_YL}
                    </td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-slate-600 whitespace-nowrap">
                      {iss.NGAY_TH_YL}
                    </td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-slate-600 whitespace-nowrap">
                      {iss.NGAY_KQ}
                    </td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-slate-700 max-w-[210px] truncate">
                      {iss.GIA_TRI_THUC_TE}
                    </td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-slate-600 whitespace-nowrap">
                      {iss.DONG_XML1}
                    </td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-slate-600 whitespace-nowrap">
                      {iss.DONG_XML2 || '-'}
                    </td>
                    <td className="py-2.5 px-2.5 font-mono-tabular text-slate-600 whitespace-nowrap">
                      {iss.DONG_XML3}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedIssue(iss);
                        }}
                        className="p-1.5 text-sky-700 hover:bg-sky-100 rounded cursor-pointer transition-colors"
                        title="Xem chi tiết XML1, XML2 và XML3"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <span>Số dòng/trang:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="px-2 py-1 border border-slate-300 rounded bg-white font-mono-tabular focus:outline-none focus:ring-1 focus:ring-sky-600"
            >
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>

          <div className="flex items-center gap-2 font-mono-tabular">
            <span>
              Trang {safePage} / {totalPages}
            </span>
            <button
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 border border-slate-300 bg-white rounded hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 border border-slate-300 bg-white rounded hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Detail Inspection Modal */}
      {selectedIssue && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setSelectedIssue(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div className="space-y-1.5">
                <div
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${getSeverityTextClass(
                    selectedIssue.severity
                  )}`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${getSeverityBarClass(
                      selectedIssue.severity
                    )}`}
                  />
                  <span>{selectedIssue.MUC_DO}</span>
                </div>
                <h3 className="text-lg font-bold text-slate-900">
                  {selectedIssue.LOAI_LOI}
                </h3>
                {/* Prominent Patient Name & Discharge Date metadata line */}
                <p className="text-xs text-slate-700 font-medium flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span>
                    Bệnh nhân:{' '}
                    <strong className="text-slate-900">
                      {selectedIssue.HO_TEN || '-'}
                    </strong>
                  </span>
                  <span className="text-slate-300">·</span>
                  <span>
                    Ngày ra viện:{' '}
                    <strong className="font-mono-tabular text-sky-900">
                      {selectedIssue.NGAY_RA || '-'}
                    </strong>
                  </span>
                  <span className="text-slate-300">·</span>
                  <span>
                    Nguồn:{' '}
                    <strong className="text-sky-800">
                      {selectedIssue.NGUON_DU_LIEU || 'XML3 (DVKT)'}
                    </strong>
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="font-mono-tabular text-slate-600">
                    Dòng X1: {selectedIssue.DONG_XML1} / X2:{' '}
                    {selectedIssue.DONG_XML2 || '-'} / X3:{' '}
                    {selectedIssue.DONG_XML3}
                  </span>
                </p>
                <p className="text-sm text-slate-600 pt-0.5">
                  {selectedIssue.NOI_DUNG_LOI}
                </p>
              </div>
              <button
                onClick={() => setSelectedIssue(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Duplicate Order Highlight Block */}
            {(selectedIssue.TRUNG_NHUNG_GI || selectedIssue.CHO_NAO) && (
              <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-4 text-xs space-y-1.5">
                {selectedIssue.TRUNG_NHUNG_GI && (
                  <div>
                    <span className="font-semibold text-amber-950">
                      Trùng những gì:{' '}
                    </span>
                    <span className="text-amber-900 font-medium">
                      {selectedIssue.TRUNG_NHUNG_GI}
                    </span>
                  </div>
                )}
                {selectedIssue.CHO_NAO && (
                  <div>
                    <span className="font-semibold text-amber-950">
                      Trùng chỗ nào:{' '}
                    </span>
                    <span className="font-mono-tabular text-slate-900 font-medium">
                      {selectedIssue.CHO_NAO}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Traceability Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="border border-slate-200 rounded-lg p-4 space-y-2">
                <h4 className="font-semibold text-slate-900 text-sm">
                  Thông tin định danh &amp; nhân sự thực hiện
                </h4>
                <div className="grid grid-cols-2 gap-y-1.5 gap-x-2">
                  <span className="text-slate-500">Họ tên bệnh nhân:</span>
                  <span className="font-semibold text-slate-900">
                    {selectedIssue.HO_TEN}
                  </span>
                  <span className="text-slate-500">Ngày ra viện (XML1):</span>
                  <span className="font-mono-tabular font-semibold text-sky-900">
                    {selectedIssue.NGAY_RA}
                  </span>
                  <span className="text-slate-500">MA_BN:</span>
                  <span className="font-mono-tabular text-slate-900">
                    {selectedIssue.MA_BN}
                  </span>
                  <span className="text-slate-500">MA_LK:</span>
                  <span className="font-mono-tabular text-slate-900">
                    {selectedIssue.MA_LK}
                  </span>
                  <span className="text-slate-500">MA_KHOA:</span>
                  <span className="font-mono-tabular text-slate-900">
                    {selectedIssue.MA_KHOA}
                  </span>
                  <span className="text-slate-500">MA_GIUONG:</span>
                  <span className="font-mono-tabular text-slate-900">
                    {selectedIssue.MA_GIUONG}
                  </span>
                  <span className="text-slate-500">MA_BAC_SI:</span>
                  <span className="font-mono-tabular text-slate-900">
                    {selectedIssue.MA_BAC_SI}
                  </span>
                  <span className="text-slate-500">NGUOI_THUC_HIEN:</span>
                  <span className="text-slate-900">
                    {selectedIssue.NGUOI_THUC_HIEN}
                  </span>
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg p-4 space-y-2">
                <h4 className="font-semibold text-slate-900 text-sm">
                  Dịch vụ, Vật tư, Mã máy &amp; Thời gian
                </h4>
                <div className="grid grid-cols-2 gap-y-1.5 gap-x-2">
                  <span className="text-slate-500">TEN_DICH_VU:</span>
                  <span className="font-medium text-slate-900">
                    {selectedIssue.TEN_DICH_VU}
                  </span>
                  <span className="text-slate-500">TEN_VAT_TU:</span>
                  <span className="text-slate-900">
                    {selectedIssue.TEN_VAT_TU}
                  </span>
                  <span className="text-slate-500">MA_MAY / MA_MAY_3176:</span>
                  <span className="font-mono-tabular text-slate-900">
                    {selectedIssue.MA_MAY} / {selectedIssue.MA_MAY_3176}
                  </span>
                  <span className="text-slate-500">NGAY_VAO (XML1):</span>
                  <span className="font-mono-tabular text-slate-900">
                    {selectedIssue.NGAY_VAO}
                  </span>
                  <span className="text-slate-500">NGAY_YL:</span>
                  <span className="font-mono-tabular text-slate-900">
                    {selectedIssue.NGAY_YL}
                  </span>
                  <span className="text-slate-500">NGAY_TH_YL:</span>
                  <span className="font-mono-tabular text-slate-900">
                    {selectedIssue.NGAY_TH_YL}
                  </span>
                  <span className="text-slate-500">NGAY_KQ:</span>
                  <span className="font-mono-tabular text-slate-900">
                    {selectedIssue.NGAY_KQ}
                  </span>
                  <span className="text-slate-500">Nguồn dữ liệu:</span>
                  <span className="font-semibold text-sky-800">
                    {selectedIssue.NGUON_DU_LIEU || 'XML3 (DVKT)'}
                  </span>
                </div>
              </div>
            </div>

            {/* Condition & Actual Value */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs space-y-1.5">
              <div>
                <span className="font-semibold text-slate-700">
                  Điều kiện kiểm tra:{' '}
                </span>
                <span className="font-mono-tabular text-slate-900">
                  {selectedIssue.DIEU_KIEN_KIEM_TRA}
                </span>
              </div>
              <div>
                <span className="font-semibold text-slate-700">
                  Giá trị thực tế:{' '}
                </span>
                <span className="font-mono-tabular text-red-700 font-medium">
                  {selectedIssue.GIA_TRI_THUC_TE}
                </span>
              </div>
            </div>

            {/* Group Members */}
            {selectedIssue.groupMembers && selectedIssue.groupMembers.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-slate-900">
                  Danh sách các dòng / người bệnh liên quan trong nhóm (
                  {selectedIssue.groupMembers.length})
                </h4>
                <div className="border border-slate-200 rounded-lg overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                      <tr>
                        <th className="py-2 px-3">Nguồn</th>
                        <th className="py-2 px-3">Tên BN (HO_TEN)</th>
                        <th className="py-2 px-3">NGAY_RA</th>
                        <th className="py-2 px-3">MA_LK</th>
                        <th className="py-2 px-3">MA_KHOA</th>
                        <th className="py-2 px-3">Tên thuốc / Dịch vụ</th>
                        <th className="py-2 px-3">Bác sĩ / Người TH</th>
                        <th className="py-2 px-3">NGAY_YL / Thời gian</th>
                        <th className="py-2 px-3">Dòng X1 / X2 / X3</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedIssue.groupMembers.map((m, i) => (
                        <tr key={i} className="hover:bg-slate-50">
                          <td className="py-2 px-3 font-mono-tabular font-semibold text-sky-800 whitespace-nowrap">
                            {m.NGUON_DU_LIEU || 'XML3'}
                          </td>
                          <td className="py-2 px-3 font-semibold text-slate-900 whitespace-nowrap">
                            {m.HO_TEN}
                          </td>
                          <td className="py-2 px-3 font-mono-tabular text-sky-900 whitespace-nowrap">
                            {m.NGAY_RA || '-'}
                          </td>
                          <td className="py-2 px-3 font-mono-tabular">
                            {m.MA_LK}
                          </td>
                          <td className="py-2 px-3 font-mono-tabular">
                            {m.MA_KHOA}
                          </td>
                          <td className="py-2 px-3">{m.TEN_DICH_VU || '-'}</td>
                          <td className="py-2 px-3 font-mono-tabular">
                            {m.MA_BAC_SI || m.NGUOI_THUC_HIEN || '-'}
                          </td>
                          <td className="py-2 px-3 font-mono-tabular whitespace-nowrap">
                            {m.NGAY_YL ||
                              (m.NGAY_TH_YL && m.NGAY_TH_YL !== '-'
                                ? m.NGAY_TH_YL
                                : m.NGAY_VAO || '-')}
                          </td>
                          <td className="py-2 px-3 font-mono-tabular whitespace-nowrap">
                            {m.DONG_XML1} / {m.DONG_XML2 || '-'} / {m.DONG_XML3}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Raw XML1, XML2 & XML3 Snapshots */}
            {(selectedIssue.xml1Raw ||
              selectedIssue.xml2Raw ||
              selectedIssue.xml3Raw) && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {selectedIssue.xml1Raw && (
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-semibold text-slate-700">
                      Dữ liệu gốc dòng XML1 (Dòng {selectedIssue.DONG_XML1})
                    </h4>
                    <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-lg p-3 bg-slate-50 text-[11px] font-mono-tabular space-y-1">
                      {Object.entries(selectedIssue.xml1Raw).map(([k, v]) => (
                        <div
                          key={k}
                          className="flex justify-between gap-2 border-b border-slate-100 pb-0.5"
                        >
                          <span className="text-slate-500">{k}:</span>
                          <span className="text-slate-900 text-right break-all">
                            {String(v ?? '')}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedIssue.xml2Raw && (
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-semibold text-slate-700">
                      Dữ liệu gốc dòng XML2 (Dòng{' '}
                      {selectedIssue.DONG_XML2 || '-'})
                    </h4>
                    <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-lg p-3 bg-slate-50 text-[11px] font-mono-tabular space-y-1">
                      {Object.entries(selectedIssue.xml2Raw).map(([k, v]) => (
                        <div
                          key={k}
                          className="flex justify-between gap-2 border-b border-slate-100 pb-0.5"
                        >
                          <span className="text-slate-500">{k}:</span>
                          <span className="text-slate-900 text-right break-all">
                            {String(v ?? '')}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedIssue.xml3Raw && (
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-semibold text-slate-700">
                      Dữ liệu gốc dòng XML3 (Dòng {selectedIssue.DONG_XML3})
                    </h4>
                    <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-lg p-3 bg-slate-50 text-[11px] font-mono-tabular space-y-1">
                      {Object.entries(selectedIssue.xml3Raw).map(([k, v]) => (
                        <div
                          key={k}
                          className="flex justify-between gap-2 border-b border-slate-100 pb-0.5"
                        >
                          <span className="text-slate-500">{k}:</span>
                          <span className="text-slate-900 text-right break-all">
                            {String(v ?? '')}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
