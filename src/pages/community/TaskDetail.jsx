import { useEffect, useState } from 'react';
import TaskConfirm from './TaskConfirm';
import TaskChat from './TaskChat';
import TaskAppealPanel from './TaskAppeal';
import { BASE_URL } from '../../config';

const STATUS_STYLE = {
  '待接单': 'bg-amber-50 text-amber-600 border-amber-100',
  '进行中': 'bg-emerald-50 text-emerald-600 border-emerald-100',
  '已完成': 'bg-gray-100 text-gray-500 border-gray-200',
  '已过期': 'bg-gray-100 text-gray-400 border-gray-200',
  '已拒绝': 'bg-red-50 text-red-600 border-red-100',
  '申诉中': 'bg-orange-50 text-orange-600 border-orange-100',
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

export default function TaskDetail({ task: initialTask, onBack, currentUserId }) {
  const [showConfirm, setShowConfirm] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [taking, setTaking] = useState(false);
  const [takerInfo, setTakerInfo] = useState(null);
  const [latestTask, setLatestTask] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const task = latestTask || initialTask;
  const takerId = task?.taker_id != null ? Number(task.taker_id) : null;

  // 拉取最新任务状态（确认 / 拒绝 / 申诉结果）
  useEffect(() => {
    const id = initialTask?.id;
    if (!id) return;
    let cancelled = false;
    const params = currentUserId ? `?userId=${currentUserId}` : '';
    fetch(`${BASE_URL}/api/tasks/${id}${params}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (cancelled || !json) return;
        const detail = json.data ?? json;
        if (detail) setLatestTask(detail);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [initialTask?.id, currentUserId, refreshKey]);

  useEffect(() => {
    if (!takerId) return;
    let cancelled = false;
    fetch(`${BASE_URL}/api/user/info?userId=${takerId}`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setTakerInfo(data && data.nickname ? data : null);
      })
      .catch(() => {
        if (!cancelled) setTakerInfo(null);
      });
    return () => {
      cancelled = true;
    };
  }, [takerId]);

  if (!task) {
    return (
      <div className="flex flex-col h-full bg-[#FDFBF7]">
        <div className="flex items-center gap-2 px-4 py-3 bg-white border-b border-gray-100 shrink-0">
          <div className="w-16 shrink-0">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="text-gray-600 text-sm font-medium flex items-center gap-1 whitespace-nowrap hover:text-[#D96C4A] transition-colors"
              >
                <span className="text-base leading-none">←</span> 返回
              </button>
            )}
          </div>
          <h2 className="flex-1 min-w-0 text-center text-base font-bold text-gray-800 whitespace-nowrap truncate">
            任务详情
          </h2>
          <span className="w-16 shrink-0" aria-hidden="true" />
        </div>
        <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
          <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center text-2xl text-gray-300">?</div>
          <p className="text-sm text-gray-500 mt-4">暂无任务数据</p>
        </div>
      </div>
    );
  }

  if (showConfirm) {
    return (
      <TaskConfirm
        task={task}
        currentUserId={currentUserId}
        onClose={() => {
          setShowConfirm(false);
          setRefreshKey((k) => k + 1);
        }}
      />
    );
  }

  if (showChat) {
    return (
      <TaskChat
        task={task}
        currentUserId={currentUserId}
        onBack={() => {
          setShowChat(false);
          setRefreshKey((k) => k + 1);
        }}
      />
    );
  }

  const status = task.status || '待接单';
  // 后端对超过 deadline 且未完成接单流程的任务动态返回「已过期」
  const isExpired = status === '已过期';
  const isTaken = !isExpired && (status !== '待接单' || task.taker_id != null);
  const isMine = isTaken && Boolean(currentUserId) && Number(task.taker_id) === Number(currentUserId);
  const actionLabel =
    status === '已完成'
      ? '任务已完成'
      : status === '已拒绝'
        ? '凭证已被拒绝'
        : status === '申诉中'
          ? '申诉处理中'
          : isMine
            ? '已接单（我的接单）'
            : '已接单';

  const isPublisher = Boolean(currentUserId) && Number(task.publisher_id) === Number(currentUserId);
  const isTaker = Boolean(currentUserId) && task.taker_id != null && Number(task.taker_id) === Number(currentUserId);
  const canChat = isTaken && (isPublisher || isTaker);
  const canCancelAccept = isTaker && status === '进行中';
  // 与后端一致：进行中 / 申诉中的任务不允许删除
  const canDelete = isPublisher && (isExpired || status === '待接单' || status === '已完成' || status === '已拒绝');
  const unreadCount = Number(task.unread_count) || 0;

  const rawImages = task.images ?? task.image ?? task.img;
  const taskImages = rawImages ? (Array.isArray(rawImages) ? rawImages.filter(Boolean) : [rawImages]) : [];

  const handleTakeTask = async () => {
    if (isExpired || isTaken || taking) return;
    if (!currentUserId) {
      alert('请先在“我的”页面登录');
      return;
    }
    if (!window.confirm('确定要接下这个任务吗？')) return;

    setTaking(true);
    try {
      const res = await fetch(`${BASE_URL}/api/tasks/${task.id}/take`, {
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

  // 发布者删除任务：二次确认，成功后返回列表（列表返回时会重新拉取）
  const handleDeleteTask = async () => {
    if (!canDelete) return;
    if (!window.confirm('确定删除该任务吗？相关私聊与图片将一并清除，且不可恢复。')) return;
    try {
      const res = await fetch(`${BASE_URL}/api/tasks/${task.id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUserId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(data.message || '删除失败');
        return;
      }
      alert('删除成功');
      onBack();
    } catch {
      alert('网络请求失败，请检查后端');
    }
  };

  // 接单者取消接单：二次确认，成功后返回列表，任务恢复待接单
  const handleCancelAccept = async () => {
    if (!window.confirm('确定取消接单吗？任务将恢复为待接单，本次接单的完成凭证会被清空。')) return;
    try {
      const res = await fetch(`${BASE_URL}/api/tasks/${task.id}/cancel-accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUserId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(data.message || '取消接单失败');
        return;
      }
      alert('已取消接单');
      onBack();
    } catch {
      alert('网络请求失败，请检查后端');
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#FDFBF7]">
      {/* 顶部导航 */}
      <div className="flex items-center gap-2 px-4 py-3 bg-white border-b border-gray-100 shrink-0">
        <div className="w-16 shrink-0">
          <button
            type="button"
            onClick={onBack}
            className="text-gray-600 text-sm font-medium flex items-center gap-1 whitespace-nowrap hover:text-[#D96C4A] transition-colors"
          >
            <span className="text-base leading-none">←</span> 返回
          </button>
        </div>
        <h2 className="flex-1 min-w-0 text-center text-base font-bold text-gray-800 whitespace-nowrap truncate">
          任务详情
        </h2>
        <span className="w-16 shrink-0" aria-hidden="true" />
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

          <h1 className="mt-3 text-lg font-bold text-gray-800 leading-snug break-words">
            {task.title}
          </h1>

          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-orange-50/60 px-4 py-3">
            <span className="shrink-0 text-xs text-gray-500">悬赏报酬</span>
            <span className="text-xl font-bold text-[#D96C4A] leading-none text-right break-all">
              {task.reward || '面议'}
            </span>
          </div>

          <div className="mt-4 pt-4 border-t border-gray-100 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 shrink-0 rounded-full bg-[#D96C4A] text-white text-sm font-bold flex items-center justify-center">
                {task.publisher?.[0] || '发'}
              </div>
              <div className="min-w-0">
                <p className="text-xs text-gray-400">发布者</p>
                <p className="text-sm font-medium text-gray-700 mt-0.5 truncate">{task.publisher || '未知'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 shrink-0 rounded-full bg-emerald-500 text-white text-sm font-bold flex items-center justify-center">
                {takerInfo?.nickname?.[0] || '接'}
              </div>
              <div className="min-w-0">
                <p className="text-xs text-gray-400">接单者</p>
                <p className="text-sm font-medium text-gray-700 mt-0.5 truncate">
                  {takerId
                    ? `${takerInfo?.nickname || `用户#${takerId}`}${takerInfo?.dorm ? `（${takerInfo.dorm}）` : ''}`
                    : '暂无人接单'}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="shrink-0 text-gray-400">任务状态</span>
              <span className="text-gray-600 text-right">{status}</span>
            </div>
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="shrink-0 text-gray-400">发布时间</span>
              <span className="text-gray-600 text-right">{formatDateTime(task.createdAt)}</span>
            </div>
            {task.deadline && (
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="shrink-0 text-gray-400">截止时间</span>
                <span className={`text-right ${isExpired ? 'text-red-500' : 'text-gray-600'}`}>
                  {formatDateTime(task.deadline)}{isExpired ? '（已过期）' : ''}
                </span>
              </div>
            )}
          </div>
        </section>

        {/* 任务描述 */}
        <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <h2 className="text-sm font-bold text-gray-800 mb-2">任务描述</h2>
          <p className="text-sm text-gray-600 leading-6 whitespace-pre-wrap break-words">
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
                      src={img.startsWith('/uploads/') ? `${BASE_URL}${img}` : img}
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

        {/* 拒绝 / 申诉记录与操作 */}
        <TaskAppealPanel
          task={task}
          currentUserId={currentUserId}
          onTaskUpdate={(updated) => setLatestTask(updated)}
        />
      </main>

      {/* 底部操作区 */}
      <footer className="shrink-0 bg-white border-t border-gray-100 px-4 pt-3 pb-4">
        {isExpired ? (
          <button
            type="button"
            disabled
            className="w-full h-12 rounded-full text-sm font-bold bg-gray-200 text-gray-400 cursor-not-allowed"
          >
            任务已过期，无法接单
          </button>
        ) : isTaken ? (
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
                className="w-full h-12 rounded-full text-sm font-bold bg-[#D96C4A] text-white shadow-sm hover:bg-[#c45a3b] active:bg-[#b34f33] transition-colors flex items-center justify-center gap-2"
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
                {unreadCount > 0 && (
                  <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-white text-[#D96C4A] text-[11px] font-bold flex items-center justify-center">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>
            ) : (
              <p className="text-center text-[11px] text-gray-400 leading-relaxed">
                该任务已被接单，仅发布者与接单者可查看私聊
              </p>
            )}
          </>
        ) : isPublisher ? (
          <p className="flex items-center justify-center h-12 text-center text-xs text-amber-600 bg-amber-50 border border-amber-100 rounded-full">
            我发布的任务，等待其他同学接单
          </p>
        ) : (
          <button
            type="button"
            onClick={handleTakeTask}
            disabled={taking}
            className="w-full h-12 rounded-full text-sm font-bold bg-[#D96C4A] text-white shadow-sm hover:bg-[#c45a3b] active:bg-[#b34f33] transition-colors disabled:opacity-70"
          >
            {taking ? '接单中...' : '立即接单'}
          </button>
        )}

        {canCancelAccept && (
          <button
            type="button"
            onClick={handleCancelAccept}
            className="mt-2 w-full h-10 rounded-full border border-gray-200 text-xs font-medium text-gray-500 hover:bg-gray-50 transition-colors"
          >
            取消接单（任务将恢复为待接单）
          </button>
        )}

        {isPublisher && (
          <button
            type="button"
            onClick={handleDeleteTask}
            disabled={!canDelete}
            title={canDelete ? '' : '进行中或申诉中的任务不能删除'}
            className="mt-2 w-full h-10 rounded-full border border-red-100 text-xs font-medium text-red-400 hover:bg-red-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            删除任务
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowConfirm(true)}
          disabled={isExpired}
          className="mt-2 w-full py-1 text-center text-xs text-gray-400 hover:text-[#D96C4A] transition-colors disabled:opacity-40 disabled:hover:text-gray-400"
        >
          去任务确认中心（演示）
        </button>
      </footer>
    </div>
  );
}
