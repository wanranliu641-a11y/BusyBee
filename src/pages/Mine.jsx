// src/pages/Mine.jsx
import { useState, useEffect } from 'react';
import TaskDetail from './community/TaskDetail';
import { AppealDialog } from './community/TaskAppeal';
import { BASE_URL } from '../config';

const TASK_COLOR_MAP = {
  '代取快递': 'bg-blue-100 text-blue-600',
  '拼车拼单': 'bg-green-100 text-green-600',
  '问卷/实验': 'bg-purple-100 text-purple-600',
  '其他求助': 'bg-gray-100 text-gray-600',
  'default': 'bg-orange-100 text-orange-600'
};

const STATUS_TEXT_CLASS = {
  '已完成': 'text-gray-400',
  '已过期': 'text-gray-400',
  '已拒绝': 'text-red-500',
  '申诉中': 'text-orange-500',
};

export default function Mine({ onAddClick, currentUser, onLogin, onLogout }) {
  const [activeSubTab, setActiveSubTab] = useState('assets');
  const [userInfo, setUserInfo] = useState(null);
  const [assets, setAssets] = useState([]);
  const [records, setRecords] = useState({ published: [], taken: [] });
  const [errorMsg, setErrorMsg] = useState('');
  const [detailTask, setDetailTask] = useState(null);
  const [appealTask, setAppealTask] = useState(null);

  const [studentId, setStudentId] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const currentUserId = currentUser?.id || 0;

  const fetchRecords = () => {
    if (!currentUserId) return;
    fetch(`${BASE_URL}/api/my/records?userId=${currentUserId}`)
      .then(res => res.json())
      .then(data => {
        if (data && Array.isArray(data.published) && Array.isArray(data.taken)) {
          setRecords(data);
        } else {
          setRecords({ published: [], taken: [] });
        }
      })
      .catch(() => setErrorMsg('获取任务记录失败，请检查后端是否重启。'));
  };

  useEffect(() => {
    if (!currentUserId) {
      setUserInfo(null);
      setAssets([]);
      setRecords({ published: [], taken: [] });
      return;
    }

    fetch(`${BASE_URL}/api/user/info?userId=${currentUserId}`)
      .then(res => res.json())
      .then(data => setUserInfo(data))
      .catch(console.error);

    fetch(`${BASE_URL}/api/assets?userId=${currentUserId}`)
      .then(res => res.json())
      .then(data => setAssets(Array.isArray(data) ? data : []))
      .catch(console.error);

    fetchRecords();
  }, [currentUserId]);

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    setLoginError('');

    if (!studentId.trim() || !password.trim()) {
      setLoginError('请输入学号和密码');
      return;
    }

    fetch(`${BASE_URL}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ student_id: studentId.trim(), password: password.trim() })
    })
      .then(res => res.json().then(data => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) {
          setLoginError(data.message || '登录失败');
          return;
        }
        onLogin(data.user);
        setStudentId('');
        setPassword('');
      })
      .catch(() => setLoginError('网络错误，请检查后端是否启动'));
  };

  if (!currentUser) {
    return (
      <div className="p-6 flex flex-col gap-4">
        <h2 className="text-lg font-bold text-gray-800 text-center">登录 BusyBee</h2>
        <form onSubmit={handleLoginSubmit} className="flex flex-col gap-3">
          <input
            type="text"
            value={studentId}
            onChange={e => setStudentId(e.target.value)}
            placeholder="学号"
            className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2 text-sm outline-none focus:border-[#D96C4A]"
          />
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="密码"
            className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2 text-sm outline-none focus:border-[#D96C4A]"
          />
          {loginError && <p className="text-xs text-red-500">{loginError}</p>}
          <button
            type="submit"
            className="w-full bg-[#D96C4A] text-white font-bold py-2.5 rounded-lg shadow-sm hover:bg-[#c45a3b]"
          >
            登录
          </button>
        </form>

        <div className="text-xs text-gray-400 text-center leading-relaxed">
          测试账号（密码都是 123456）：<br />
          2026000001（A）<br />
          2026000002（B）<br />
          2026000003（C）
        </div>
      </div>
    );
  }

  if (!userInfo) {
    return <div className="p-6 text-sm text-gray-400">加载中...</div>;
  }

  if (detailTask) {
    return (
      <TaskDetail
        task={detailTask}
        currentUserId={currentUserId}
        onBack={() => {
          setDetailTask(null);
          fetchRecords();
        }}
      />
    );
  }

  const handleEditNickname = () => {
    const newName = window.prompt('请输入新的昵称：', userInfo.nickname);
    if (!newName || newName === userInfo.nickname) return;
    fetch(`${BASE_URL}/api/user/info`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nickname: newName, userId: currentUserId })
    }).then(() => {
      fetch(`${BASE_URL}/api/user/info?userId=${currentUserId}`)
        .then(res => res.json())
        .then(setUserInfo);
    });
  };

  const handleStatusChange = (id, newStatus) => {
    fetch(`${BASE_URL}/api/assets/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus })
    }).then(() => {
      fetch(`${BASE_URL}/api/assets?userId=${currentUserId}`)
        .then(res => res.json())
        .then(setAssets);
    });
  };

  const handleDelete = (id) => {
    if (!window.confirm('确定要彻底删除这个物品吗？')) return;
    fetch(`${BASE_URL}/api/assets/${id}`, { method: 'DELETE' })
      .then(() => {
        fetch(`${BASE_URL}/api/assets?userId=${currentUserId}`)
          .then(res => res.json())
          .then(setAssets);
      });
  };

  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="flex items-center gap-4 bg-white p-4 rounded-xl shadow-sm border border-gray-100">
        <div className="w-16 h-16 bg-[#D96C4A] rounded-full flex items-center justify-center text-white text-2xl font-bold">
          {userInfo.nickname?.[0] || 'A'}
        </div>
        <div className="flex-1">
          <h2
            className="text-lg font-bold text-gray-800 flex items-center gap-2 cursor-pointer"
            onClick={handleEditNickname}
          >
            {userInfo.nickname}
            <span className="text-xs font-normal text-gray-400 border px-1 rounded">修改</span>
          </h2>
          <p className="text-sm text-gray-500">
            {userInfo.dorm} | 信用分: {userInfo.credit_score}
          </p>
        </div>
        <button
          onClick={onLogout}
          className="text-xs text-gray-400 border px-2 py-1 rounded hover:bg-gray-50"
        >
          登出
        </button>
      </div>

      <div className="flex bg-gray-200/60 p-1 rounded-lg">
        <button
          onClick={() => setActiveSubTab('assets')}
          className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-all ${
            activeSubTab === 'assets' ? 'bg-white text-[#D96C4A] shadow-sm' : 'text-gray-500'
          }`}
        >
          我的资产
        </button>
        <button
          onClick={() => setActiveSubTab('records')}
          className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-all ${
            activeSubTab === 'records' ? 'bg-white text-[#D96C4A] shadow-sm' : 'text-gray-500'
          }`}
        >
          我的记录
        </button>
      </div>

      {activeSubTab === 'assets' && (
        <div>
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-base font-bold text-gray-800">📦 物品列表</h3>
            <button
              onClick={onAddClick}
              className="text-xs text-[#D96C4A] bg-orange-50 px-3 py-1.5 rounded-full border border-orange-200"
            >
              + 录入
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {assets.map((item) => (
              <div
                key={item.id}
                className="bg-white p-3 rounded-xl shadow-sm border border-gray-100 flex flex-col"
              >
                <div className="h-20 bg-gray-50 rounded-lg flex items-center justify-center text-3xl overflow-hidden">
                  {item.img && item.img.startsWith('/uploads/') ? (
                    <img
                      src={`${BASE_URL}${item.img}`}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    item.img !== '?' ? item.img : '📦'
                  )}
                </div>
                <div className="mt-2">
                  <h4 className="text-sm font-bold text-gray-700 truncate">{item.title}</h4>
                  <p className="text-xs text-[#D96C4A] font-bold mt-1">¥{item.price}</p>
                </div>
                <div className="mt-3 pt-2 flex justify-between items-center border-t border-gray-100">
                  <select
                    value={item.status}
                    onChange={(e) => handleStatusChange(item.id, e.target.value)}
                    className="text-[10px] bg-gray-50 border border-gray-200 rounded px-1 py-0.5 outline-none"
                  >
                    <option value="使用中">使用中</option>
                    <option value="闲置">闲置</option>
                    <option value="已发布">已发布</option>
                    <option value="已出">已出</option>
                  </select>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="text-[10px] text-red-500 bg-red-50 px-2 py-0.5 rounded"
                  >
                    删除
                  </button>
                </div>
              </div>
            ))}
            {assets.length === 0 && (
              <p className="text-xs text-gray-400 col-span-2 text-center mt-4">暂无资产</p>
            )}
          </div>
        </div>
      )}

      {activeSubTab === 'records' && (
        <div className="flex flex-col gap-6">
          {errorMsg && <p className="text-sm text-red-500 bg-red-50 p-2 rounded">{errorMsg}</p>}

          <div>
            <h3 className="text-base font-bold text-gray-800 mb-3">📤 我发布的单</h3>
            <div className="flex flex-col gap-3">
              {records.published.length === 0 ? (
                <p className="text-xs text-gray-400">暂无发布记录</p>
              ) : (
                records.published.map((rec) => {
                  const unreadCount = Number(rec.unread_count) || 0;
                  return (
                    <div
                      role="button"
                      tabIndex={0}
                      key={rec.id}
                      onClick={() => setDetailTask(rec)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setDetailTask(rec);
                        }
                      }}
                      className="w-full text-left bg-white p-3 rounded-xl border border-gray-100 flex justify-between items-center shadow-sm cursor-pointer hover:shadow-md transition-shadow"
                    >
                      <div className="flex gap-3 items-center min-w-0">
                        <span
                          className={`shrink-0 text-xs px-2 py-1 rounded font-medium ${
                            TASK_COLOR_MAP[rec.type] || TASK_COLOR_MAP['default']
                          }`}
                        >
                          {rec.type}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-gray-800 truncate">{rec.title}</p>
                          <p className="text-xs text-gray-400 mt-0.5">悬赏: ¥{rec.reward}</p>
                          {rec.reject_reason && (
                            <p className="text-[11px] text-red-500 mt-1 truncate">
                              拒绝原因：{rec.reject_reason}
                            </p>
                          )}
                          {rec.appeal_reason && (
                            <p className="text-[11px] text-orange-500 mt-1 truncate">
                              申诉说明：{rec.appeal_reason}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        {unreadCount > 0 && (
                          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center shadow-sm">
                            {unreadCount > 99 ? '99+' : unreadCount}
                          </span>
                        )}
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-xs font-bold ${
                              STATUS_TEXT_CLASS[rec.status] || 'text-[#D96C4A]'
                            }`}
                          >
                            {rec.status}
                          </span>
                          <span className="text-gray-300 text-sm">›</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div>
            <h3 className="text-base font-bold text-gray-800 mb-3">📥 我接的单</h3>
            <div className="flex flex-col gap-3">
              {records.taken.length === 0 ? (
                <p className="text-xs text-gray-400">暂无接单记录</p>
              ) : (
                records.taken.map((rec) => {
                  const unreadCount = Number(rec.unread_count) || 0;
                  return (
                    <div
                      role="button"
                      tabIndex={0}
                      key={rec.id}
                      onClick={() => setDetailTask(rec)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setDetailTask(rec);
                        }
                      }}
                      className="w-full text-left bg-white p-3 rounded-xl border border-gray-100 flex justify-between items-center shadow-sm cursor-pointer hover:shadow-md transition-shadow"
                    >
                      <div className="flex gap-3 items-center min-w-0">
                        <span
                          className={`shrink-0 text-xs px-2 py-1 rounded font-medium ${
                            TASK_COLOR_MAP[rec.type] || TASK_COLOR_MAP['default']
                          }`}
                        >
                          {rec.type}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-gray-800 truncate">{rec.title}</p>
                          <p className="text-xs text-gray-400 mt-0.5">报酬: ¥{rec.reward}</p>
                          {rec.reject_reason && (
                            <p className="text-[11px] text-red-500 mt-1 truncate">
                              拒绝原因：{rec.reject_reason}
                            </p>
                          )}
                          {rec.appeal_reason && (
                            <p className="text-[11px] text-orange-500 mt-1 truncate">
                              申诉说明：{rec.appeal_reason}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        {unreadCount > 0 && (
                          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center shadow-sm">
                            {unreadCount > 99 ? '99+' : unreadCount}
                          </span>
                        )}
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-xs font-bold ${
                              STATUS_TEXT_CLASS[rec.status] || 'text-[#D96C4A]'
                            }`}
                          >
                            {rec.status}
                          </span>
                          {rec.status === '已拒绝' &&
                            (rec.confirm_status || '') === '已拒绝' &&
                            !rec.appeal_reason && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setAppealTask(rec);
                                }}
                                className="h-8 px-3 rounded-full bg-[#D96C4A] text-white text-xs font-bold shadow-sm hover:bg-[#c45a3b] transition-colors"
                              >
                                申诉
                              </button>
                            )}
                          <span className="text-gray-300 text-sm">›</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {appealTask && (
        <AppealDialog
          task={appealTask}
          currentUserId={currentUserId}
          onClose={() => setAppealTask(null)}
          onSuccess={() => {
            setAppealTask(null);
            fetchRecords();
          }}
        />
      )}
    </div>
  );
}