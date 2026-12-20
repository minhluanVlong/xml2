/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  FlaskConical,
  Menu,
  Play,
  Settings,
  Upload,
  X,
} from 'lucide-react';
import { ConfigScreen } from './components/ConfigScreen';
import { ExportScreen } from './components/ExportScreen';
import { OverviewScreen } from './components/OverviewScreen';
import { ResultsScreen } from './components/ResultsScreen';
import { TestSuiteScreen } from './components/TestSuiteScreen';
import { UploadScreen } from './components/UploadScreen';
import { DEFAULT_AUDIT_CONFIG, runBhytAudit } from './engine/auditEngine';
import {
  downloadSampleTemplateFiles,
  exportAuditReportToExcel,
} from './engine/excelExporter';
import {
  parseXml1Buffer,
  parseXml2Buffer,
  parseXml3Buffer,
} from './engine/excelParser';
import {
  AuditConfig,
  AuditProgress,
  AuditReport,
  ParsedExcelDataset,
  ResultTabKey,
  ScreenKey,
  Xml1Row,
  Xml2Row,
  Xml3Row,
} from './types/bhyt';

const CONFIG_STORAGE_KEY = 'bhyt_xml_audit_config_v3';

function loadSavedConfig(): AuditConfig {
  try {
    const rawV3 = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (rawV3) {
      const parsed = JSON.parse(rawV3) as Partial<AuditConfig>;
      return {
        ...DEFAULT_AUDIT_CONFIG,
        ...parsed,
        machineRules: Array.isArray(parsed.machineRules)
          ? parsed.machineRules
          : DEFAULT_AUDIT_CONFIG.machineRules,
      };
    }

    const rawV2 = localStorage.getItem('bhyt_xml_audit_config_v2');
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<AuditConfig>;
      const prevRules = Array.isArray(parsed.machineRules)
        ? parsed.machineRules
        : [...DEFAULT_AUDIT_CONFIG.machineRules];
      const hasGhiDienTim = prevRules.some(
        (r) => r.serviceName.trim().toLowerCase() === 'ghi điện tim'
      );
      const mergedRules = hasGhiDienTim
        ? prevRules
        : [
            ...prevRules,
            {
              id: 'def_13',
              serviceName: 'Ghi điện tim',
              matchType: 'prefix' as const,
            },
          ];
      return {
        ...DEFAULT_AUDIT_CONFIG,
        ...parsed,
        machineRules: mergedRules,
      };
    }

    return DEFAULT_AUDIT_CONFIG;
  } catch {
    return DEFAULT_AUDIT_CONFIG;
  }
}

const SCREEN_TITLES: Record<ScreenKey, string> = {
  overview: 'Tổng quan kiểm tra dữ liệu',
  upload: 'Tải dữ liệu XML1, XML2 & XML3',
  config: 'Cấu hình kiểm tra và danh mục mã máy',
  results: 'Chi tiết kết quả kiểm tra',
  export: 'Xuất báo cáo Excel',
  tests: 'Kiểm thử 30 kịch bản nghiệp vụ',
};

export default function App() {
  const [activeScreen, setActiveScreen] = useState<ScreenKey>('overview');
  const [activeResultTab, setActiveResultTab] = useState<ResultTabKey>('TAT_CA');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [config, setConfig] = useState<AuditConfig>(() => loadSavedConfig());
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const [xml1Dataset, setXml1Dataset] =
    useState<ParsedExcelDataset<Xml1Row> | null>(null);
  const [xml2Dataset, setXml2Dataset] =
    useState<ParsedExcelDataset<Xml2Row> | null>(null);
  const [xml3Dataset, setXml3Dataset] =
    useState<ParsedExcelDataset<Xml3Row> | null>(null);
  const [isParsingXml1, setIsParsingXml1] = useState(false);
  const [isParsingXml2, setIsParsingXml2] = useState(false);
  const [isParsingXml3, setIsParsingXml3] = useState(false);

  const [isAuditing, setIsAuditing] = useState(false);
  const [progress, setProgress] = useState<AuditProgress>({
    percent: 0,
    stage: '',
  });
  const [auditError, setAuditError] = useState<string | null>(null);
  const [report, setReport] = useState<AuditReport | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!savedNotice) return;
    const t = setTimeout(() => setSavedNotice(null), 3500);
    return () => clearTimeout(t);
  }, [savedNotice]);

  const handleSaveConfig = (next: AuditConfig) => {
    setConfig(next);
    try {
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(next));
      setSavedNotice('Đã lưu cấu hình trên thiết bị');
    } catch {
      setSavedNotice('Không thể lưu vào localStorage của trình duyệt');
    }
  };

  const handleUploadXml1 = async (file: File) => {
    setIsParsingXml1(true);
    setAuditError(null);
    setReport(null);
    setProgress({ percent: 0, stage: '' });
    try {
      const buffer = await file.arrayBuffer();
      await new Promise((r) => setTimeout(r, 0));
      const parsed = parseXml1Buffer(buffer, file.name, file.size);
      setXml1Dataset(parsed);
    } finally {
      setIsParsingXml1(false);
    }
  };

  const handleUploadXml2 = async (file: File) => {
    setIsParsingXml2(true);
    setAuditError(null);
    setReport(null);
    setProgress({ percent: 0, stage: '' });
    try {
      const buffer = await file.arrayBuffer();
      await new Promise((r) => setTimeout(r, 0));
      const parsed = parseXml2Buffer(buffer, file.name, file.size);
      setXml2Dataset(parsed);
    } finally {
      setIsParsingXml2(false);
    }
  };

  const handleUploadXml3 = async (file: File) => {
    setIsParsingXml3(true);
    setAuditError(null);
    setReport(null);
    setProgress({ percent: 0, stage: '' });
    try {
      const buffer = await file.arrayBuffer();
      await new Promise((r) => setTimeout(r, 0));
      const parsed = parseXml3Buffer(buffer, file.name, file.size);
      setXml3Dataset(parsed);
    } finally {
      setIsParsingXml3(false);
    }
  };

  const hasFilesReady = Boolean(
    xml1Dataset &&
      !xml1Dataset.parseError &&
      xml1Dataset.missingRequiredColumns.length === 0 &&
      (xml2Dataset || xml3Dataset) &&
      (!xml2Dataset ||
        (!xml2Dataset.parseError &&
          xml2Dataset.missingRequiredColumns.length === 0)) &&
      (!xml3Dataset ||
        (!xml3Dataset.parseError &&
          xml3Dataset.missingRequiredColumns.length === 0))
  );

  const handleStartAudit = async () => {
    if (!hasFilesReady || !xml1Dataset) {
      setActiveScreen('upload');
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsAuditing(true);
    setAuditError(null);
    setProgress({ percent: 2, stage: 'Đang khởi tạo quá trình kiểm tra...' });

    try {
      const result = await runBhytAudit(
        xml1Dataset.rows,
        xml3Dataset ? xml3Dataset.rows : [],
        config,
        (prog) => setProgress(prog),
        controller.signal,
        xml2Dataset ? xml2Dataset.rows : []
      );
      setReport(result);
      setActiveScreen('overview');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setAuditError('Quá trình kiểm tra đã được hủy theo yêu cầu của người dùng.');
        setProgress({ percent: 0, stage: '' });
      } else {
        setAuditError(
          err instanceof Error
            ? err.message
            : 'Đã xảy ra lỗi khi phân tích dữ liệu.'
        );
      }
    } finally {
      setIsAuditing(false);
      abortControllerRef.current = null;
    }
  };

  const handleCancelAudit = () => {
    abortControllerRef.current?.abort();
  };

  const navItems: Array<{
    key: ScreenKey;
    step: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
  }> = [
    { key: 'overview', step: '1', label: 'Tổng quan', icon: BarChart3 },
    { key: 'upload', step: '2', label: 'Tải dữ liệu', icon: Upload },
    {
      key: 'config',
      step: '3',
      label: 'Cấu hình kiểm tra',
      icon: Settings,
      badge:
        config.machineRules.length > 0
          ? String(config.machineRules.length)
          : undefined,
    },
    {
      key: 'results',
      step: '4',
      label: 'Kết quả kiểm tra',
      icon: ClipboardCheck,
      badge: report ? report.issues.length.toLocaleString('vi-VN') : undefined,
    },
    { key: 'export', step: '5', label: 'Xuất báo cáo', icon: FileSpreadsheet },
    { key: 'tests', step: '6', label: 'Kiểm thử nghiệp vụ', icon: FlaskConical },
  ];

  const handleNavigate = (screen: ScreenKey, resultTab?: ResultTabKey) => {
    setActiveScreen(screen);
    if (resultTab) {
      setActiveResultTab(resultTab);
    }
    setMobileMenuOpen(false);
  };

  const renderPrimaryTopAction = () => {
    if (report && activeScreen !== 'upload') {
      return (
        <button
          onClick={() =>
            exportAuditReportToExcel(
              report,
              config,
              xml1Dataset?.fileName,
              xml3Dataset?.fileName,
              xml2Dataset?.fileName
            )
          }
          className="inline-flex items-center gap-2 px-4 py-2 bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Xuất báo cáo Excel</span>
        </button>
      );
    }
    if (hasFilesReady) {
      return (
        <button
          onClick={handleStartAudit}
          disabled={isAuditing}
          className="inline-flex items-center gap-2 px-4 py-2 bg-sky-700 hover:bg-sky-800 disabled:bg-slate-400 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Play className="w-3.5 h-3.5" />
          <span>{isAuditing ? 'Đang kiểm tra...' : 'Bắt đầu kiểm tra'}</span>
        </button>
      );
    }
    return (
      <button
        onClick={() => handleNavigate('upload')}
        className="inline-flex items-center gap-2 px-4 py-2 bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        <Upload className="w-3.5 h-3.5" />
        <span>Tải file XML1 / XML2 / XML3</span>
      </button>
    );
  };

  return (
    <div className="min-h-screen flex bg-[#f4f7fa] text-slate-900">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Clinical Navigation Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-slate-100 flex flex-col justify-between transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 shrink-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Single-Line Brand Header */}
          <div className="h-16 px-5 border-b border-slate-800 flex items-center justify-between">
            <span className="text-[15px] font-bold tracking-tight text-white whitespace-nowrap shrink-0">
              Kiểm Tra XML BHYT
            </span>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Workflow Navigation Menu */}
          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeScreen === item.key;
              return (
                <button
                  key={item.key}
                  onClick={() => handleNavigate(item.key)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-sky-700 text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-5 text-[11px] font-mono-tabular shrink-0 ${
                        active ? 'text-sky-100' : 'text-slate-500'
                      }`}
                    >
                      0{item.step}
                    </span>
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-white' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`text-[11px] font-mono-tabular shrink-0 ${
                        active ? 'text-sky-100 font-semibold' : 'text-slate-400'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Loaded Files Summary */}
        <div className="p-5 border-t border-slate-800 space-y-3 text-xs">
          <div className="font-semibold text-slate-200 tracking-tight">
            Dữ liệu đang nạp
          </div>
          <div className="space-y-2 text-slate-400">
            <div className="flex items-center justify-between gap-2">
              <span>XML1 (Hồ sơ)</span>
              <span
                className={`font-mono-tabular ${
                  xml1Dataset ? 'text-emerald-400 font-medium' : 'text-slate-500'
                }`}
              >
                {xml1Dataset
                  ? `${xml1Dataset.totalRows.toLocaleString('vi-VN')} dòng`
                  : 'Chưa tải'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span>XML2 (Thuốc)</span>
              <span
                className={`font-mono-tabular ${
                  xml2Dataset ? 'text-emerald-400 font-medium' : 'text-slate-500'
                }`}
              >
                {xml2Dataset
                  ? `${xml2Dataset.totalRows.toLocaleString('vi-VN')} dòng`
                  : 'Tùy chọn'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span>XML3 (DVKT)</span>
              <span
                className={`font-mono-tabular ${
                  xml3Dataset ? 'text-emerald-400 font-medium' : 'text-slate-500'
                }`}
              >
                {xml3Dataset
                  ? `${xml3Dataset.totalRows.toLocaleString('vi-VN')} dòng`
                  : 'Chưa tải'}
              </span>
            </div>
          </div>
          <p className="pt-2 border-t border-slate-800 text-[11px] leading-relaxed text-slate-500">
            Xử lý hoàn toàn trên trình duyệt · Không gửi dữ liệu ra ngoài
          </p>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-400 min-w-0">
              <span className="hidden sm:inline whitespace-nowrap">
                Đối chiếu BHYT
              </span>
              <span className="hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="text-sm sm:text-base font-semibold text-slate-900 truncate">
                {SCREEN_TITLES[activeScreen]}
              </h1>
            </div>
          </div>

          <div className="shrink-0">{renderPrimaryTopAction()}</div>
        </header>

        {/* Active Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          {activeScreen === 'overview' && (
            <OverviewScreen
              report={report}
              hasFilesReady={hasFilesReady}
              onNavigate={(scr, tab) => handleNavigate(scr, tab)}
              onRunAudit={handleStartAudit}
            />
          )}

          {activeScreen === 'upload' && (
            <UploadScreen
              xml1Dataset={xml1Dataset}
              xml2Dataset={xml2Dataset}
              xml3Dataset={xml3Dataset}
              isParsingXml1={isParsingXml1}
              isParsingXml2={isParsingXml2}
              isParsingXml3={isParsingXml3}
              isAuditing={isAuditing}
              progress={progress}
              auditError={auditError}
              onUploadXml1={handleUploadXml1}
              onUploadXml2={handleUploadXml2}
              onUploadXml3={handleUploadXml3}
              onClearXml1={() => {
                setXml1Dataset(null);
                setReport(null);
              }}
              onClearXml2={() => {
                setXml2Dataset(null);
                setReport(null);
              }}
              onClearXml3={() => {
                setXml3Dataset(null);
                setReport(null);
              }}
              onStartAudit={handleStartAudit}
              onCancelAudit={handleCancelAudit}
              onDownloadTemplates={downloadSampleTemplateFiles}
            />
          )}

          {activeScreen === 'config' && (
            <ConfigScreen
              config={config}
              onChangeConfig={setConfig}
              onSaveToStorage={handleSaveConfig}
              savedNotice={savedNotice}
            />
          )}

          {activeScreen === 'results' && (
            <ResultsScreen
              report={report}
              activeTab={activeResultTab}
              onChangeTab={setActiveResultTab}
              onNavigateUpload={() => handleNavigate('upload')}
            />
          )}

          {activeScreen === 'export' && (
            <ExportScreen
              report={report}
              config={config}
              xml1FileName={xml1Dataset?.fileName}
              xml2FileName={xml2Dataset?.fileName}
              xml3FileName={xml3Dataset?.fileName}
              onNavigateUpload={() => handleNavigate('upload')}
            />
          )}

          {activeScreen === 'tests' && <TestSuiteScreen />}
        </main>
      </div>
    </div>
  );
}
