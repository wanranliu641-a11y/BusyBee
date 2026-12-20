import { useState } from 'react';

const DEFAULT_TASK = {
  title: '帮拿菜鸟驿站大件',
  publisher: '2号楼-101',
  reward: '5元',
};

export default function TaskConfirm({ task = DEFAULT_TASK, onClose }) {
  // 'taker' = 状态A（接单者视角），'publisher' = 状态B（发布者视角）
  const [view, setView] = useState('taker');

  return (
    <div className="flex flex-col h-full bg-[#FDFBF7] text-left">
      <div className="flex items-center p-4 bg-white border-b border-gray-100 shrink-0">
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="text-gray-600 text-sm font-bold flex items-center gap-1 hover:text-[#D96C4A] transition-colors"
          >
            <span className="text-lg">←</span> 返回
          </button>
        ) : (
          <span className="w-12" />
        )}
        <h2 className="flex-1 text-center font-bold text-gray-800 mr-10">任务确认中心</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* 演示用视角切换 */}
        <div className="flex gap-2 bg-white p-1 rounded-full border border-gray-100 shadow-sm">
          <button
            type="button"
            onClick={() => setView('taker')}
            className={`flex-1 rounded-full py-2 text-xs font-medium transition-colors ${
              view === 'taker' ? 'bg-blue-500 text-white shadow-sm' : 'text-gray-500 hover:bg-gray-50'
            }`}
          >
            接单者视角
          </button>
          <button
            type="button"
            onClick={() => setView('publisher')}
            className={`flex-1 rounded-full py-2 text-xs font-medium transition-colors ${
              view === 'publisher'
                ? 'bg-blue-500 text-white shadow-sm'
                : 'text-gray-500 hover:bg-gray-50'
            }`}
          >
            发布者视角
          </button>
        </div>

        {/* 任务信息卡片 */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
          <h1 className="text-lg font-bold text-gray-800 leading-snug">{task.title}</h1>
          <div className="flex items-end justify-between mt-3">
            <div>
              <p className="text-xs text-gray-400">发布者</p>
              <p className="text-sm text-gray-700 mt-0.5">{task.publisher}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-400">报酬</p>
              <p className="text-3xl font-bold text-red-500 leading-none mt-1">{task.reward}</p>
            </div>
          </div>
        </div>

        {/* 状态A：接单者视角 */}
        {view === 'taker' && (
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="text-sm font-bold text-gray-800">请完成任务后上传凭证</h3>
            <p className="text-xs text-gray-400 mt-1">上传完成截图，方便发布者核验</p>

            <button
              type="button"
              onClick={() => alert('上传功能演示：这里将支持上传截图')}
              className="mt-4 w-full rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50 py-10 flex flex-col items-center justify-center gap-2 transition-colors hover:border-blue-300 hover:bg-blue-50/40"
            >
              <svg
                viewBox="0 0 24 24"
                className="w-8 h-8 text-gray-300"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <path d="M21 15l-5-5L5 21" />
              </svg>
              <span className="text-sm text-gray-500">上传截图</span>
              <span className="text-[11px] text-gray-400">点击选择图片（演示）</span>
            </button>

            <button
              type="button"
              onClick={() => alert('已提交，等待发布者确认')}
              className="mt-4 w-full rounded-xl bg-blue-500 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-600 active:bg-blue-700"
            >
              我已按要求完成，提交确认
            </button>
          </div>
        )}

        {/* 状态B：发布者视角 */}
        {view === 'publisher' && (
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="text-sm font-bold text-gray-800">等待接单者完成</h3>
            <p className="text-xs text-gray-400 mt-1">接单者提交凭证后，可在此核验并发放报酬</p>

            <div className="mt-4 w-full rounded-2xl border border-gray-200 bg-gradient-to-br from-gray-50 to-gray-100 py-10 flex flex-col items-center justify-center gap-2">
              <svg
                viewBox="0 0 24 24"
                className="w-9 h-9 text-gray-300"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="M2 16l5-5 4 4 3-3 8 8" />
                <circle cx="8" cy="9" r="1.3" />
              </svg>
              <span className="text-sm text-gray-400">接单者上传的凭证截图</span>
              <span className="text-[11px] text-gray-300">（模拟占位）</span>
            </div>

            <div className="mt-4 flex gap-3">
              <button
                type="button"
                onClick={() => alert('已确认无误，报酬已发放')}
                className="flex-1 rounded-xl bg-emerald-500 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-600 active:bg-emerald-700"
              >
                确认无误，发放报酬
              </button>
              <button
                type="button"
                onClick={() => alert('已拒绝并提交申诉')}
                className="flex-1 rounded-xl bg-gray-200 py-3.5 text-sm font-semibold text-gray-600 shadow-sm transition-colors hover:bg-gray-300 active:bg-gray-400"
              >
                拒绝并申诉
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
