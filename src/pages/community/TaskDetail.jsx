import { useState } from 'react';
import TaskConfirm from './TaskConfirm';

export default function TaskDetail({ task, onBack, currentUserId }) {
  const [showConfirm, setShowConfirm] = useState(false);

  const handleTakeTask = async () => {
    if (!currentUserId) {
      alert('请先在“我的”页面登录');
      return;
    }
    if (!window.confirm('确定要接下这个任务吗？')) return;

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
    } catch (err) {
      alert('网络请求失败，请检查后端');
    }
  };

  if (!task) {
    return (
      <div className="flex flex-col h-full bg-[#FDFBF7]">
        <div className="flex items-center p-4 bg-white border-b border-gray-100 shrink-0">
          {onBack && (
            <button type="button" onClick={onBack} className="text-gray-600 text-sm font-bold flex items-center gap-1 hover:text-[#D96C4A]">
              <span className="text-lg">←</span> 返回
            </button>
          )}
          <h2 className="flex-1 text-center font-bold text-gray-800 mr-10">任务详情</h2>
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

  return (
    <div className="flex flex-col h-full bg-[#FDFBF7]">
      <div className="flex items-center p-4 bg-white border-b border-gray-100 shrink-0">
        <button type="button" onClick={onBack} className="text-gray-600 text-sm font-bold flex items-center gap-1 hover:text-[#D96C4A]">
          <span className="text-lg">←</span> 返回
        </button>
        <h2 className="flex-1 text-center font-bold text-gray-800 mr-10">任务详情</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-xl font-bold text-gray-800 leading-snug">{task.title}</h1>
            <span className={`shrink-0 text-xs font-medium px-2 py-1 rounded-full ${task.status === '待接单' ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'}`}>
              {task.status}
            </span>
          </div>

          <div className="flex items-center gap-2 mt-2">
            <span className="bg-orange-50 text-[#D96C4A] text-xs font-medium px-2 py-1 rounded-lg">
              {task.type || '其他求助'}
            </span>
          </div>

          <p className="text-3xl font-bold text-[#D96C4A] mt-3">{task.reward}</p>

          <div className="flex items-center gap-3 mt-4 pt-4 border-t border-gray-100">
            <div className="w-10 h-10 rounded-full bg-[#D96C4A] text-white font-bold flex items-center justify-center">B</div>
            <div>
              <p className="text-sm font-bold text-gray-800">发布者</p>
              <p className="text-xs text-gray-500 mt-0.5">{task.publisher || '未知'}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
          <h3 className="text-sm font-bold text-gray-800 mb-2">任务描述</h3>
          <p className="text-sm text-gray-600 leading-relaxed">{task.description || '暂无任务描述'}</p>
        </div>
      </div>

      <div className="p-4 bg-white border-t border-gray-100 shrink-0">
        <button
          type="button"
          onClick={handleTakeTask}
          className="w-full bg-[#D96C4A] text-white text-lg font-bold py-4 rounded-full shadow-lg hover:bg-[#c45a3b] transition-colors"
        >
          立即接单
        </button>
        <button
          type="button"
          onClick={() => setShowConfirm(true)}
          className="mt-3 w-full text-center text-xs text-gray-400 hover:text-gray-600 underline underline-offset-2 transition-colors"
        >
          去任务确认中心（演示）
        </button>
      </div>
    </div>
  );
}