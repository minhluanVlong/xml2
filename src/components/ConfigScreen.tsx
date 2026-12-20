import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Edit2,
  FileUp,
  ListPlus,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { parseMachineCatalogExcel } from '../engine/excelParser';
import { DEFAULT_AUDIT_CONFIG } from '../engine/auditEngine';
import { AuditConfig, MachineServiceRule } from '../types/bhyt';

interface ConfigScreenProps {
  config: AuditConfig;
  onChangeConfig: (next: AuditConfig) => void;
  onSaveToStorage: (next: AuditConfig) => void;
  savedNotice: string | null;
}

export const ConfigScreen: React.FC<ConfigScreenProps> = ({
  config,
  onChangeConfig,
  onSaveToStorage,
  savedNotice,
}) => {
  const [newName, setNewName] = useState('');
  const [newMatchType, setNewMatchType] = useState<'exact' | 'prefix' | 'keyword'>('prefix');
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [bulkMatchType, setBulkMatchType] = useState<'exact' | 'prefix' | 'keyword'>('prefix');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editMatchType, setEditMatchType] = useState<'exact' | 'prefix' | 'keyword'>('prefix');
  const [importError, setImportError] = useState<string | null>(null);
  const excelImportRef = useRef<HTMLInputElement>(null);

  const filteredRules = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return config.machineRules;
    return config.machineRules.filter((r) =>
      r.serviceName.toLowerCase().includes(q)
    );
  }, [config.machineRules, catalogSearch]);

  const updateConfig = (partial: Partial<AuditConfig>) => {
    onChangeConfig({ ...config, ...partial });
  };

  const handleAddSingle = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const exists = config.machineRules.some(
      (r) =>
        r.serviceName.toLowerCase() === trimmed.toLowerCase() &&
        r.matchType === newMatchType
    );
    if (exists) {
      setNewName('');
      return;
    }
    const nextRule: MachineServiceRule = {
      id: `rule_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      serviceName: trimmed,
      matchType: newMatchType,
    };
    const next = {
      ...config,
      machineRules: [nextRule, ...config.machineRules],
    };
    onChangeConfig(next);
    setNewName('');
  };

  const handleAddBulk = () => {
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const existingKeys = new Set(
      config.machineRules.map(
        (r) => `${r.serviceName.toLowerCase()}||${r.matchType}`
      )
    );
    const added: MachineServiceRule[] = [];
    lines.forEach((line, idx) => {
      const k = `${line.toLowerCase()}||${bulkMatchType}`;
      if (!existingKeys.has(k)) {
        existingKeys.add(k);
        added.push({
          id: `rule_${Date.now()}_${idx}`,
          serviceName: line,
          matchType: bulkMatchType,
        });
      }
    });

    if (added.length > 0) {
      onChangeConfig({
        ...config,
        machineRules: [...added, ...config.machineRules],
      });
    }
    setBulkText('');
    setBulkOpen(false);
  };

  const handleExcelImport = async (file: File) => {
    setImportError(null);
    try {
      const buffer = await file.arrayBuffer();
      const imported = parseMachineCatalogExcel(buffer);
      if (imported.length === 0) {
        setImportError(
          'Không tìm thấy tên dịch vụ nào trong file Excel đã chọn.'
        );
        return;
      }
      const existingKeys = new Set(
        config.machineRules.map((r) => r.serviceName.toLowerCase())
      );
      const uniqueNew = imported.filter(
        (r) => !existingKeys.has(r.serviceName.toLowerCase())
      );
      onChangeConfig({
        ...config,
        machineRules: [...uniqueNew, ...config.machineRules],
      });
    } catch (err) {
      setImportError(
        err instanceof Error
          ? err.message
          : 'Không thể đọc file Excel danh mục dịch vụ.'
      );
    }
  };

  const handleSaveEdit = (id: string) => {
    const trimmed = editName.trim();
    if (!trimmed) return;
    onChangeConfig({
      ...config,
      machineRules: config.machineRules.map((r) =>
        r.id === id
          ? { ...r, serviceName: trimmed, matchType: editMatchType }
          : r
      ),
    });
    setEditingId(null);
  };

  const handleDeleteRule = (id: string) => {
    onChangeConfig({
      ...config,
      machineRules: config.machineRules.filter((r) => r.id !== id),
    });
  };

  const handleClearAllRules = () => {
    onChangeConfig({ ...config, machineRules: [] });
  };

  return (
    <div className="space-y-6">
      {/* Save Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Cấu hình kiểm tra và danh mục dịch vụ bắt buộc mã máy
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Cấu hình được lưu cục bộ trên trình duyệt của bạn, tuyệt đối không lưu dữ liệu bệnh nhân.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {savedNotice && (
            <span className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
              {savedNotice}
            </span>
          )}
          <button
            onClick={() => {
              onChangeConfig(DEFAULT_AUDIT_CONFIG);
              onSaveToStorage(DEFAULT_AUDIT_CONFIG);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Khôi phục mặc định</span>
          </button>
          <button
            onClick={() => onSaveToStorage(config)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Lưu cấu hình</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Machine Service Catalog Management (7 cols) */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Quản lý danh mục dịch vụ bắt buộc có mã máy
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Phần mềm chỉ kiểm tra trường MA_MAY đối với các dịch vụ nằm trong danh mục
                do bạn tự khai báo tại đây (mặc định gồm 13 nhóm dịch vụ phổ biến).
              </p>
            </div>
            <span className="text-xs font-mono-tabular font-semibold text-sky-800 shrink-0">
              {config.machineRules.length} dịch vụ
            </span>
          </div>

          {/* Add Single Service Form */}
          <form onSubmit={handleAddSingle} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nhập tên dịch vụ hoặc từ khóa (vd: Siêu âm ổ bụng)..."
              className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
            />
            <select
              value={newMatchType}
              onChange={(e) =>
                setNewMatchType(
                  e.target.value as 'exact' | 'prefix' | 'keyword'
                )
              }
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
            >
              <option value="prefix">Bắt đầu bằng</option>
              <option value="exact">Khớp chính xác tên</option>
              <option value="keyword">Chứa từ khóa</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-sky-700 hover:bg-sky-800 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm</span>
            </button>
          </form>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setBulkOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <ListPlus className="w-3.5 h-3.5" />
                <span>Thêm nhiều dịch vụ</span>
              </button>

              <input
                ref={excelImportRef}
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleExcelImport(file);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => excelImportRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <FileUp className="w-3.5 h-3.5" />
                <span>Nhập từ Excel</span>
              </button>
            </div>

            {config.machineRules.length > 0 && (
              <button
                type="button"
                onClick={handleClearAllRules}
                className="text-xs font-medium text-red-600 hover:text-red-700 cursor-pointer"
              >
                Xóa toàn bộ danh mục
              </button>
            )}
          </div>

          {importError && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
              {importError}
            </p>
          )}

          {/* Bulk Add Drawer */}
          {bulkOpen && (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800">
                  Dán danh sách tên dịch vụ (mỗi dòng một dịch vụ)
                </span>
                <select
                  value={bulkMatchType}
                  onChange={(e) =>
                    setBulkMatchType(
                      e.target.value as 'exact' | 'prefix' | 'keyword'
                    )
                  }
                  className="px-2.5 py-1 text-xs border border-slate-300 rounded bg-white"
                >
                  <option value="prefix">Bắt đầu bằng</option>
                  <option value="exact">Khớp chính xác</option>
                  <option value="keyword">Chứa từ khóa</option>
                </select>
              </div>
              <textarea
                rows={4}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={'Siêu âm ổ bụng\nX-quang ngực thẳng\nChụp CT Scanner\nĐiện tim thường'}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setBulkOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={handleAddBulk}
                  className="px-3.5 py-1.5 text-xs font-semibold bg-sky-700 hover:bg-sky-800 text-white rounded-lg cursor-pointer"
                >
                  Thêm vào danh mục
                </button>
              </div>
            </div>
          )}

          {/* Catalog Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={catalogSearch}
              onChange={(e) => setCatalogSearch(e.target.value)}
              placeholder="Tìm kiếm dịch vụ trong danh mục..."
              className="w-full pl-9 pr-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
            />
          </div>

          {/* Catalog Table */}
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            {filteredRules.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                {config.machineRules.length === 0
                  ? 'Chưa có dịch vụ nào trong danh mục bắt buộc mã máy. Hãy thêm dịch vụ hoặc nhập từ Excel ở trên.'
                  : 'Không tìm thấy dịch vụ nào khớp với từ khóa tìm kiếm.'}
              </div>
            ) : (
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {filteredRules.map((rule, idx) => (
                  <div
                    key={rule.id}
                    className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 text-sm"
                  >
                    {editingId === rule.id ? (
                      <div className="flex-1 flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="flex-1 min-w-[180px] px-2.5 py-1 text-sm border border-sky-500 rounded focus:outline-none"
                        />
                        <select
                          value={editMatchType}
                          onChange={(e) =>
                            setEditMatchType(
                              e.target.value as 'exact' | 'prefix' | 'keyword'
                            )
                          }
                          className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                        >
                          <option value="prefix">Bắt đầu bằng</option>
                          <option value="exact">Khớp chính xác</option>
                          <option value="keyword">Chứa từ khóa</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(rule.id)}
                          className="p-1 text-emerald-600 hover:bg-emerald-50 rounded cursor-pointer"
                          title="Lưu"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="p-1 text-slate-400 hover:bg-slate-100 rounded cursor-pointer"
                          title="Hủy"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="text-xs font-mono-tabular text-slate-400 w-6 shrink-0">
                            {idx + 1}
                          </span>
                          <span className="font-medium text-slate-800 truncate">
                            {rule.serviceName}
                          </span>
                          <span className="text-xs text-slate-500 shrink-0">
                            ·{' '}
                            {rule.matchType === 'prefix'
                              ? 'Bắt đầu bằng'
                              : rule.matchType === 'exact'
                                ? 'Khớp chính xác'
                                : 'Từ khóa'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(rule.id);
                              setEditName(rule.serviceName);
                              setEditMatchType(rule.matchType);
                            }}
                            className="p-1.5 text-slate-400 hover:text-sky-700 hover:bg-sky-50 rounded cursor-pointer"
                            title="Chỉnh sửa"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRule(rule.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded cursor-pointer"
                            title="Xóa"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Business Rules & Thresholds (5 cols) */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <h3 className="text-base font-semibold text-slate-900">
            Quy tắc và ngưỡng kiểm tra nghiệp vụ
          </h3>

          <div className="space-y-4">
            {/* Machine Code Options */}
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={config.enableMachineCodeCheck}
                onChange={(e) =>
                  updateConfig({ enableMachineCodeCheck: e.target.checked })
                }
                className="mt-1 h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-600"
              />
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Kiểm tra trường MA_MAY theo danh mục
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Báo lỗi Nhóm 1 nếu dịch vụ thuộc danh mục cấu hình nhưng MA_MAY trống hoặc chỉ chứa khoảng trắng.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer pt-2 border-t border-slate-100">
              <input
                type="checkbox"
                checked={config.enableMaMay3176Check}
                onChange={(e) =>
                  updateConfig({ enableMaMay3176Check: e.target.checked })
                }
                className="mt-1 h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-600"
              />
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Kiểm tra bổ sung trường MA_MAY_3176 riêng biệt
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Mặc định tắt. Không tự động thay thế MA_MAY bằng MA_MAY_3176; nếu bật sẽ cảnh báo riêng nếu MA_MAY_3176 bị trống.
                </p>
              </div>
            </label>

            {/* Time pairs */}
            <label className="flex items-start gap-3 cursor-pointer pt-2 border-t border-slate-100">
              <input
                type="checkbox"
                checked={config.enableTimeOrderCheck}
                onChange={(e) =>
                  updateConfig({ enableTimeOrderCheck: e.target.checked })
                }
                className="mt-1 h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-600"
              />
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Kiểm tra 10 cặp trình tự thời gian
                </p>
                <p className="text-xs text-slate-500 mt-0.5 font-mono-tabular">
                  NGAY_VAO &lt;= NGAY_YL &lt;= NGAY_TH_YL &lt; NGAY_KQ &lt;= NGAY_RA
                </p>
              </div>
            </label>

            {/* Duplicate Order */}
            <label className="flex items-start gap-3 cursor-pointer pt-2 border-t border-slate-100">
              <input
                type="checkbox"
                checked={config.enableDuplicateOrderCheck}
                onChange={(e) =>
                  updateConfig({ enableDuplicateOrderCheck: e.target.checked })
                }
                className="mt-1 h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-600"
              />
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Kiểm tra trùng y lệnh bác sĩ (MA_BAC_SI + NGAY_YL)
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Đối chiếu XML2 (Thuốc) và XML3 (DVKT) cùng MA_BAC_SI và NGAY_YL cho từ 2 bệnh nhân trở lên (loại trừ Giường và Khí dung).
                </p>
              </div>
            </label>

            {/* Simultaneous execution */}
            <label className="flex items-start gap-3 cursor-pointer pt-2 border-t border-slate-100">
              <input
                type="checkbox"
                checked={config.enableSimultaneousExecutionCheck}
                onChange={(e) =>
                  updateConfig({
                    enableSimultaneousExecutionCheck: e.target.checked,
                  })
                }
                className="mt-1 h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-600"
              />
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Kiểm tra trùng thời điểm người thực hiện (NGUOI_THUC_HIEN + NGAY_TH_YL)
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Cùng NGUOI_THUC_HIEN và cùng NGAY_TH_YL cho từ 2 bệnh nhân trở lên (loại trừ dịch vụ Giường).
                </p>
              </div>
            </label>

            {/* Duplicate Bed */}
            <label className="flex items-start gap-3 cursor-pointer pt-2 border-t border-slate-100">
              <input
                type="checkbox"
                checked={config.enableDuplicateBedCheck}
                onChange={(e) =>
                  updateConfig({ enableDuplicateBedCheck: e.target.checked })
                }
                className="mt-1 h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-600"
              />
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Kiểm tra trùng giường bệnh cùng khoa
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Lọc TEN_DICH_VU chứa &quot;Giường&quot;, khóa MA_KHOA + MA_GIUONG, giao nhau [NGAY_VAO, NGAY_RA].
                </p>
              </div>
            </label>

            {/* 4-hour threshold */}
            <div className="pt-2 border-t border-slate-100 space-y-2.5">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.enableMaxResultToDischargeCheck}
                  onChange={(e) =>
                    updateConfig({
                      enableMaxResultToDischargeCheck: e.target.checked,
                    })
                  }
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-600"
                />
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    Kiểm tra giờ rời giường nội khoa ngày xuất viện đến giờ ra viện
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Chỉ so sánh NGAY_KQ của dịch vụ &quot;Giường nội khoa&quot; trong ngày xuất viện với NGAY_RA ở XML1 (không so sánh dịch vụ khác, mặc định 4 giờ).
                  </p>
                </div>
              </label>

              <div className="pl-7 flex items-center gap-3">
                <span className="text-xs font-medium text-slate-700">
                  Ngưỡng tối đa (giờ):
                </span>
                <input
                  type="number"
                  min={0.5}
                  max={72}
                  step={0.5}
                  value={config.maxResultToDischargeHours}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    if (Number.isFinite(val) && val > 0) {
                      updateConfig({ maxResultToDischargeHours: val });
                    }
                  }}
                  className="w-24 px-2.5 py-1.5 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
                />
              </div>
            </div>

            {/* Medical Supply Filter Read-only Rule Summary */}
            <div className="pt-3 border-t border-slate-200">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1">
                <p className="text-xs font-semibold text-slate-900">
                  Quy tắc kiểm tra vật tư y tế (TEN_VAT_TU)
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Chỉ cảnh báo <strong className="text-slate-900">Găng tay</strong> và{' '}
                  <strong className="text-slate-900">Khẩu trang</strong>. Tự động bỏ qua{' '}
                  <strong className="text-slate-900">Bơm tiêm, Kim tiêm</strong> và các vật tư thông thường khác. Dòng vật tư y tế không bắt buộc <strong className="text-slate-900">NGAY_KQ</strong> và được phép để trống <strong className="text-slate-900">TEN_DICH_VU</strong>.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
