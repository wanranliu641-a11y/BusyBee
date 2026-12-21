import { useEffect, useRef, useState } from 'react';

const API_BASE = 'http://localhost:3000';

const STATUS_STYLE = {
  '待接单': 'bg-amber-50 text-amber-600 border-amber-100',
  '进行中': 'bg-emerald-50 text-emerald-600 border-emerald-100',
  '已完成': 'bg-gray-100 text-gray-500 border-gray-200',
  '已拒绝': 'bg-red-50 text-red-600 border-red-100',
  '申诉中': 'bg-orange-50 text-orange-600 border-orange-100',
};
const DEFAULT_STATUS_STYLE = 'bg-gray-50 text-gray-500 border-gray-200';

function formatTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function TaskChat({ task, currentUserId, onBack }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  const taskId = task?.id;
  const blockedMessage = !currentUserId
    ? '请先登录后再查看私聊'
    : !taskId
      ? '缺少任务信息，无法查看私聊'
      : '';
  const displayError = blockedMessage || error;

  // 加载该任务的私聊消息
  useEffect(() => {
    if (!taskId || !currentUserId) return;
    let cancelled = false;

    fetch(`${API_BASE}/api/tasks/${taskId}/chats?viewerId=${currentUserId}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || `请求失败（${res.status}）`);
        return data;
      })
      .then((data) => {
        if (cancelled) return;
        setMessages(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || '加载私聊失败');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [taskId, currentUserId]);

  // 新消息出现时滚动到底部
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    const content = input.trim();
    if (!content || sending || displayError || !taskId || !currentUserId) return;

    setSending(true);
    try {
      const res = await fetch(`${API_BASE}/api/tasks/${taskId}/chats`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ senderId: currentUserId, content }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || `发送失败（${res.status}）`);

      if (data.chat) {
        setMessages((list) => [...list, data.chat]);
      }
      setInput('');
    } catch (err) {
      alert(`发送失败：${err.message || '请检查后端是否启动'}`);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#FDFBF7] text-left">
      {/* 顶部：返回 + 页面标题 */}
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
        <div className="min-w-0 flex-1 text-center">
          <h2 className="text-base font-bold text-gray-800 whitespace-nowrap truncate">任务私聊</h2>
          <p className="text-[11px] text-gray-400 mt-0.5 whitespace-nowrap">仅发布者与接单者可见</p>
        </div>
        <span className="w-16 shrink-0" aria-hidden="true" />
      </div>

      {/* 消息列表 */}
      <main className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {task && (
          <section className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="bg-orange-50 text-[#D96C4A] text-xs font-medium px-2.5 py-1 rounded-full">
                {task.type || '其他求助'}
              </span>
              {task.status && (
                <span
                  className={`text-xs font-medium px-2.5 py-1 rounded-full border ${
                    STATUS_STYLE[task.status] || DEFAULT_STATUS_STYLE
                  }`}
                >
                  {task.status}
                </span>
              )}
            </div>
            <h1 className="mt-2.5 text-lg font-bold text-gray-800 leading-snug break-words">
              {task.title}
            </h1>
            <div className="mt-3 flex items-center justify-between gap-3 text-xs text-gray-400">
              <span className="truncate">发布者：{task.publisher || '未知'}</span>
              {task.reward && (
                <span className="shrink-0 font-bold text-[#D96C4A]">悬赏 {task.reward}</span>
              )}
            </div>
          </section>
        )}

        {loading && !displayError ? (
          <div className="flex flex-col items-center justify-center mt-20 gap-3 text-gray-400">
            <span className="w-7 h-7 rounded-full border-2 border-gray-200 border-t-[#D96C4A] animate-spin" />
            <span className="text-sm">加载中...</span>
          </div>
        ) : displayError ? (
          <div className="mt-20 px-4 text-center">
            <p className="text-sm text-red-500 break-words">{displayError}</p>
            <p className="text-xs text-gray-400 mt-2">仅任务发布者和接单者可以查看与发送私聊</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="mt-20 text-center">
            <p className="text-sm text-gray-400">暂无私聊消息</p>
            <p className="text-xs text-gray-300 mt-1">发送第一条消息，沟通任务细节吧～</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = Number(msg.sender_id) === Number(currentUserId);
            return (
              <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[78%] min-w-0 flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`px-3.5 py-2.5 text-sm leading-relaxed break-words whitespace-pre-wrap shadow-sm ${
                      isMine
                        ? 'bg-[#D96C4A] text-white rounded-2xl rounded-br-md'
                        : 'bg-white text-gray-700 border border-gray-100 rounded-2xl rounded-bl-md'
                    }`}
                  >
                    {msg.content}
                  </div>
                  {msg.createdAt && (
                    <span className="mt-1 px-1 text-[10px] text-gray-400">{formatTime(msg.createdAt)}</span>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </main>

      {/* 底部输入 */}
      <footer className="shrink-0 bg-white border-t border-gray-100 px-3 py-3 flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleSend();
            }
          }}
          placeholder={displayError ? '暂不可发送消息' : '输入消息...'}
          disabled={Boolean(displayError) || sending}
          className="flex-1 min-w-0 h-10 bg-gray-100 rounded-full px-4 text-sm outline-none focus:ring-2 focus:ring-[#D96C4A]/20 transition-all disabled:opacity-50"
        />
        <button
          type="button"
          onClick={handleSend}
          disabled={Boolean(displayError) || sending || !input.trim()}
          className="shrink-0 h-10 bg-[#D96C4A] text-white text-sm font-bold px-5 rounded-full shadow-sm hover:bg-[#c45a3b] active:bg-[#b34f33] transition-colors disabled:bg-[#e6b8a8] disabled:cursor-not-allowed disabled:shadow-none"
        >
          {sending ? '发送中' : '发送'}
        </button>
      </footer>
    </div>
  );
}
