import React, { useState } from 'react';
import { CheckCircle2, Play, XCircle } from 'lucide-react';
import { runAll25TestCases, TestCaseResult } from '../engine/testSuite';

export const TestSuiteScreen: React.FC = () => {
  const [results, setResults] = useState<TestCaseResult[] | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const handleRunTests = async () => {
    setIsRunning(true);
    try {
      const res = await runAll25TestCases();
      setResults(res);
    } finally {
      setIsRunning(false);
    }
  };

  const passedCount = results ? results.filter((r) => r.passed).length : 0;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">
            Kiểm thử 30 kịch bản nghiệp vụ với dữ liệu giả lập
          </h2>
          <p className="text-xs text-slate-500">
            Chạy kiểm tra tự động toàn bộ các tình huống nghiệp vụ (mã máy 13 nhóm, 10 cặp thời gian, trùng y lệnh bác sĩ XML3 / XML2 / chéo XML2+XML3 kèm NGAY_RA, trùng thời điểm người thực hiện kèm NGAY_RA, trùng giường, giờ rời giường nội khoa ngày xuất viện &gt; 4 giờ, lọc vật tư găng tay/khẩu trang, bỏ qua bơm tiêm/kim tiêm và miễn NGAY_KQ/TEN_DICH_VU cho dòng vật tư, thiếu dữ liệu, lỗi liên kết).
          </p>
        </div>
        <button
          onClick={handleRunTests}
          disabled={isRunning}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-sky-700 hover:bg-sky-800 disabled:bg-slate-400 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Play className="w-4 h-4" />
          <span>{isRunning ? 'Đang chạy kiểm thử...' : 'Chạy tất cả 30 kịch bản'}</span>
        </button>
      </div>

      {results && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold text-slate-900">
                Kết quả kiểm thử:
              </span>
              <span
                className={`text-sm font-bold font-mono-tabular ${
                  passedCount === results.length
                    ? 'text-emerald-700'
                    : 'text-red-700'
                }`}
              >
                {passedCount} / {results.length} Đạt
              </span>
            </div>
            <span className="text-xs text-slate-500 font-mono-tabular">
              Tổng thời gian:{' '}
              {results.reduce((acc, r) => acc + r.durationMs, 0).toFixed(2)} ms
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                <tr>
                  <th className="py-3 px-4 w-12 text-center">STT</th>
                  <th className="py-3 px-4">Kịch bản kiểm thử</th>
                  <th className="py-3 px-4">Kỳ vọng</th>
                  <th className="py-3 px-4">Thực tế hệ thống trả về</th>
                  <th className="py-3 px-4 text-center">Kết quả</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {results.map((r) => (
                  <tr key={r.index} className="hover:bg-slate-50">
                    <td className="py-3 px-4 text-center font-mono-tabular text-slate-500">
                      {r.index}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{r.name}</div>
                      <div className="text-slate-500 mt-0.5">{r.description}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{r.expected}</td>
                    <td className="py-3 px-4 font-mono-tabular text-slate-700">
                      {r.actual}
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      {r.passed ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Đạt</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-red-700 font-semibold">
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Không đạt</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
