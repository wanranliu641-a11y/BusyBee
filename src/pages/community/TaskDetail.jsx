import { useState } from 'react';
import TaskConfirm from './TaskConfirm';
import TaskChat from './TaskChat';

const STATUS_STYLE = {
  '待接单': 'bg-amber-50 text-amber-600 border-amber-100',
  '进行中': 'bg-emerald-50 text-emerald-600 border-emerald-100',
  '已完成': 'bg-gray-100 text-gray-500 border-gray-200',
};

const DEFAULT_STATUS_STYLE = 'bg-gray-50 text-gray-500 border-gray-200';

function formatDateTime(value) {
  if (!value) return '暂无时间';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '暂无时间';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function isImagePath(value) {
  return typeof value === 'string' && (/^\/uploads\//.test(value) || /^https?:\/\//.test(value));
}

export default function TaskDetail({ task, onBack, currentUserId }) {
  const [showConfirm, setShowConfirm] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [taking, setTaking] = useState(false);

  if (!task) {
    return (
      <div className="flex flex-col h-full bg-[#FDFBF7]">
        <div className="grid grid-cols-3 items-center px-4 py-3.5 bg-white border-b border-gray-100 shrink-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="justify-self-start text-gray-600 text-sm font-bold flex items-center gap-1 hover:text-[#D96C4A] transition-colors"
            >
              <span className="text-lg leading-none">←</span> 返回
            </button>
          )}
          <h2 className="text-center text-base font-bold text-gray-800">任务详情</h2>
          <span />
        </div>
        <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
          <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center text-2xl text-gray-300">?</div>
          <p className="text-sm text-gray-500 mt-4">暂无任务数据</p>
        </div>
      </div>
    );
  }

  if (showConfirm) {
    return <TaskConfirm task={task} onClose={() => setShowConfirm(false)} />;
  }

  if (showChat) {
    return <TaskChat task={task} currentUserId={currentUserId} onBack={() => setShowChat(false)} />;
  }

  const status = task.status || '待接单';
  const isTaken = status !== '待接单' || task.taker_id != null;
  const isMine = isTaken && Boolean(currentUserId) && Number(task.taker_id) === Number(currentUserId);
  const actionLabel = status === '已完成' ? '任务已完成' : isMine ? '已接单（我的接单）' : '已接单';

  const isPublisher = Boolean(currentUserId) && Number(task.publisher_id) === Number(currentUserId);
  const isTaker = Boolean(currentUserId) && task.taker_id != null && Number(task.taker_id) === Number(currentUserId);
  const canChat = isTaken && (isPublisher || isTaker);

  const rawImages = task.images ?? task.image ?? task.img;
  const taskImages = rawImages ? (Array.isArray(rawImages) ? rawImages.filter(Boolean) : [rawImages]) : [];

  const handleTakeTask = async () => {
    if (isTaken || taking) return;
    if (!currentUserId) {
      alert('请先在“我的”页面登录');
      return;
    }
    if (!window.confirm('确定要接下这个任务吗？')) return;

    setTaking(true);
    try {
      const res = await fetch(`http://localhost:3000/api/tasks/${task.id}/take`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taker_id: currentUserId }),
      });
      const data = await res.json();

      if (data.success) {
        alert('🎉 接单成功！请去“我的” -> “我的记录”中查看。');
        onBack();
      } else {
        alert('接单失败，请重试');
      }
    } catch {
      alert('网络请求失败，请检查后端');
    } finally {
      setTaking(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#FDFBF7]">
      {/* 顶部导航 */}
      <div className="grid grid-cols-3 items-center px-4 py-3.5 bg-white border-b border-gray-100 shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="justify-self-start text-gray-600 text-sm font-bold flex items-center gap-1 hover:text-[#D96C4A] transition-colors"
        >
          <span className="text-lg leading-none">←</span> 返回
        </button>
        <h2 className="text-center text-base font-bold text-gray-800">任务详情</h2>
        <span />
      </div>

      {/* 内容区 */}
      <main className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {/* 任务概览：类型标签 / 状态 / 标题 / 悬赏 / 发布者 / 时间 */}
        <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="bg-orange-50 text-[#D96C4A] text-xs font-medium px-2.5 py-1 rounded-lg">
              {task.type || '其他求助'}
            </span>
            <span
              className={`text-xs font-medium px-2.5 py-1 rounded-full border ${
                STATUS_STYLE[status] || DEFAULT_STATUS_STYLE
              }`}
            >
              {status}
            </span>
          </div>

          <h1 className="mt-3 text-base font-semibold text-gray-800 leading-relaxed break-words">
            {task.title}
          </h1>

          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-orange-50/60 px-4 py-3">
            <span className="shrink-0 text-xs text-gray-500">悬赏报酬</span>
            <span className="text-2xl font-bold text-[#D96C4A] leading-none text-right break-all">
              {task.reward || '面议'}
            </span>
          </div>

          <div className="mt-4 pt-4 border-t border-gray-100 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 shrink-0 rounded-full bg-[#D96C4A] text-white text-sm font-bold flex items-center justify-center">
                B
              </div>
              <div className="min-w-0">
                <p className="text-xs text-gray-400">发布者</p>
                <p className="text-sm font-medium text-gray-700 mt-0.5 truncate">{task.publisher || '未知'}</p>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="shrink-0 text-gray-400">发布时间</span>
              <span className="text-gray-600 text-right">{formatDateTime(task.createdAt)}</span>
            </div>
          </div>
        </section>

        {/* 任务描述 */}
        <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <h2 className="text-sm font-bold text-gray-800 mb-2">任务描述</h2>
          <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-wrap break-words">
            {task.description || '暂无任务描述'}
          </p>
        </section>

        {/* 任务图片（没有图片时不显示该区域） */}
        {taskImages.length > 0 && (
          <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-bold text-gray-800">任务图片</h2>
              <span className="text-xs text-gray-400">{taskImages.length} 张</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {taskImages.map((img, index) => (
                <div
                  key={index}
                  className="aspect-square rounded-xl overflow-hidden bg-gray-50 border border-gray-100 flex items-center justify-center"
                >
                  {isImagePath(img) ? (
                    <img
                      src={img.startsWith('/uploads/') ? `http://localhost:3000${img}` : img}
                      alt={`任务图片 ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-3xl">{img}</span>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* 底部操作区 */}
      <footer className="shrink-0 bg-white border-t border-gray-100 px-4 pt-3 pb-4">
        {isTaken ? (
          <>
            <div className="mb-2 flex items-center justify-between gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-4 py-2">
              <span className="text-xs font-medium text-emerald-600">✓ {actionLabel}</span>
              {canChat && (
                <span className="text-[11px] text-emerald-600/80">仅发布者与接单者可私聊</span>
              )}
            </div>

            {canChat ? (
              <button
                type="button"
                onClick={() => setShowChat(true)}
                className="w-full rounded-full py-3.5 text-base font-bold bg-[#D96C4A] text-white shadow-lg shadow-[#D96C4A]/20 hover:bg-[#c45a3b] active:bg-[#b34f33] transition-colors flex items-center justify-center gap-2"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                私聊{isPublisher ? '接单者' : '发布者'}
              </button>
            ) : (
              <p className="text-center text-[11px] text-gray-400 leading-relaxed">
                该任务已被接单，仅发布者与接单者可查看私聊
              </p>
            )}
          </>
        ) : (
          <button
            type="button"
            onClick={handleTakeTask}
            disabled={taking}
            className="w-full rounded-full py-3.5 text-base font-bold bg-[#D96C4A] text-white shadow-lg shadow-[#D96C4A]/20 hover:bg-[#c45a3b] active:bg-[#b34f33] transition-colors disabled:opacity-70"
          >
            {taking ? '接单中...' : '立即接单'}
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowConfirm(true)}
          className="mt-2.5 w-full text-center text-xs text-gray-400 hover:text-[#D96C4A] underline underline-offset-2 transition-colors"
        >
          去任务确认中心（演示）
        </button>
      </footer>
    </div>
  );
}
