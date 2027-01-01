import { useEffect, useState } from 'react';
import TaskDetail from './TaskDetail';
import { BASE_URL } from '../../config';

const CATEGORIES = [
  { label: '全部', type: '' },
  { label: '代取快递', type: '代取快递' },
  { label: '拼车拼单', type: '拼车拼单' },
  { label: '问卷/实验', type: '问卷/实验' },
  { label: '其他求助', type: '其他求助' },
];

const TASK_COLOR_MAP = {
  '代取快递': 'bg-blue-100 text-blue-600',
  '拼车拼单': 'bg-green-100 text-green-600',
  '问卷/实验': 'bg-purple-100 text-purple-600',
  '其他求助': 'bg-gray-100 text-gray-600',
  'default': 'bg-orange-100 text-orange-600'
};

const API_URL = `${BASE_URL}/api/tasks`;

export default function CommunityHome({ currentUserId }) {
  const [activeCategory, setActiveCategory] = useState('全部');
  const [selectedTask, setSelectedTask] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const fetchTasks = async () => {
      try {
        setLoading(true);
        setError('');

        const current = CATEGORIES.find((cat) => cat.label === activeCategory);
        const params = new URLSearchParams();
        if (current?.type) params.set('type', current.type);
        if (currentUserId) params.set('userId', String(currentUserId));
        const query = params.toString();
        const url = query ? `${API_URL}?${query}` : API_URL;

        const res = await fetch(url);
        if (!res.ok) {
          throw new Error(`请求失败（${res.status}）`);
        }

        const json = await res.json();
        if (!cancelled) {
          setTasks(Array.isArray(json.data) ? json.data : []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || '网络异常，请检查后端服务是否启动');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchTasks();

    return () => {
      cancelled = true;
    };
  }, [activeCategory, currentUserId, refreshKey]);

  if (selectedTask) {
    return (
      <TaskDetail
        task={selectedTask}
        currentUserId={currentUserId}
        onBack={() => {
          setSelectedTask(null);
          setRefreshKey((k) => k + 1);
        }}
      />
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="bg-white px-4 py-3 border-b border-gray-100 sticky top-0 z-10 shrink-0">
        <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.label}
              type="button"
              onClick={() => setActiveCategory(cat.label)}
              className={`px-4 py-1.5 rounded-full text-sm whitespace-nowrap transition-colors ${
                activeCategory === cat.label
                  ? 'bg-[#D96C4A] text-white font-medium shadow-sm'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {loading ? (
          <div className="flex flex-col items-center justify-center mt-20 gap-3 text-gray-400">
            <span className="w-7 h-7 rounded-full border-2 border-gray-200 border-t-[#D96C4A] animate-spin" />
            <span className="text-sm">加载中...</span>
          </div>
        ) : error ? (
          <div className="text-center mt-20">
            <p className="text-sm text-red-500">{error}</p>
            <p className="text-xs text-gray-400 mt-2">请确认后端服务已启动（{BASE_URL || '当前域名'}）</p>
          </div>
        ) : tasks.length === 0 ? (
          <div className="text-center text-gray-400 mt-10">暂无该分类的任务哦~</div>
        ) : (
          tasks.map((task) => {
            const unreadCount = Number(task.unread_count) || 0;
            return (
              <article
                key={task.id}
                onClick={() => setSelectedTask(task)}
                className="bg-white rounded-xl shadow-sm border border-gray-100 px-3 py-3 flex items-center gap-3 cursor-pointer hover:shadow-md transition-shadow"
              >
                <span className={`shrink-0 text-xs font-medium px-2 py-1 rounded-lg ${TASK_COLOR_MAP[task.type] || TASK_COLOR_MAP['default']}`}>
                  {task.type}
                </span>

                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-gray-800 truncate">{task.title}</h3>
                  <p className="text-xs text-gray-500 mt-1 truncate">
                    {task.publisher_name || task.publisher || '未知'}
                    {task.publisher_dorm ? ` · ${task.publisher_dorm}` : ''}
                  </p>
                </div>

                <div className="shrink-0 flex flex-col items-end gap-1">
                  {unreadCount > 0 && (
                    <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center shadow-sm">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                  <p className="text-sm font-bold text-[#D96C4A]">{task.reward}</p>
                  <p
                    className={`text-[11px] ${
                      task.status === '待接单'
                        ? 'text-amber-600'
                        : task.status === '已拒绝'
                          ? 'text-red-500'
                          : task.status === '申诉中'
                            ? 'text-orange-500'
                            : 'text-emerald-600'
                    }`}
                  >
                    {task.status}
                  </p>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}