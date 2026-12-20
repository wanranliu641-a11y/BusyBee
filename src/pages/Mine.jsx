// src/pages/Mine.jsx
import { useState, useEffect } from 'react';
import TaskChat from './community/TaskChat';

const TASK_COLOR_MAP = {
  '代取快递': 'bg-blue-100 text-blue-600',
  '拼车拼单': 'bg-green-100 text-green-600',
  '问卷/实验': 'bg-purple-100 text-purple-600',
  '其他求助': 'bg-gray-100 text-gray-600',
  'default': 'bg-orange-100 text-orange-600'
};

export default function Mine({ onAddClick, currentUser, onLogin, onLogout }) {
  const [activeSubTab, setActiveSubTab] = useState('assets');
  const [userInfo, setUserInfo] = useState(null);
  const [assets, setAssets] = useState([]);
  const [records, setRecords] = useState({ published: [], taken: [] });
  const [errorMsg, setErrorMsg] = useState('');
  const [chatTask, setChatTask] = useState(null);

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const currentUserId = currentUser?.id || 0;

  useEffect(() => {
    if (!currentUserId) {
      setUserInfo(null);
      setAssets([]);
      setRecords({ published: [], taken: [] });
      return;
    }

    fetch(`http://localhost:3000/api/user/info?userId=${currentUserId}`)
      .then(res => res.json())
      .then(data => setUserInfo(data))
      .catch(console.error);

    fetch(`http://localhost:3000/api/assets?userId=${currentUserId}`)
      .then(res => res.json())
      .then(data => setAssets(Array.isArray(data) ? data : []))
      .catch(console.error);

    fetch(`http://localhost:3000/api/my/records?userId=${currentUserId}`)
      .then(res => res.json())
      .then(data => {
        if (data && Array.isArray(data.published) && Array.isArray(data.taken)) {
          setRecords(data);
        } else {
          setRecords({ published: [], taken: [] });
        }
      })
      .catch(() => setErrorMsg('获取任务记录失败，请检查后端是否重启。'));
  }, [currentUserId]);

  const handleLoginSubmit = (e) => {
    e.preventDefault();
    setLoginError('');

    if (!phone.trim() || !password.trim()) {
      setLoginError('请输入手机号和密码');
      return;
    }

    fetch('http://localhost:3000/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: phone.trim(), password: password.trim() })
    })
      .then(res => res.json().then(data => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) {
          setLoginError(data.message || '登录失败');
          return;
        }
        onLogin(data.user);
        setPhone('');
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
            type="tel"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            placeholder="手机号"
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
          13800000001（A）<br />
          13800000002（B）<br />
          13800000003（C）
        </div>
      </div>
    );
  }

  if (!userInfo) {
    return <div className="p-6 text-sm text-gray-400">加载中...</div>;
  }

  if (chatTask) {
    return <TaskChat task={chatTask} currentUserId={currentUserId} onBack={() => setChatTask(null)} />;
  }

  const handleEditNickname = () => {
    const newName = window.prompt('请输入新的昵称：', userInfo.nickname);
    if (!newName || newName === userInfo.nickname) return;
    fetch('http://localhost:3000/api/user/info', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nickname: newName, userId: currentUserId })
    }).then(() => {
      fetch(`http://localhost:3000/api/user/info?userId=${currentUserId}`)
        .then(res => res.json())
        .then(setUserInfo);
    });
  };

  const handleStatusChange = (id, newStatus) => {
    fetch(`http://localhost:3000/api/assets/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus })
    }).then(() => {
      fetch(`http://localhost:3000/api/assets?userId=${currentUserId}`)
        .then(res => res.json())
        .then(setAssets);
    });
  };

  const handleDelete = (id) => {
    if (!window.confirm('确定要彻底删除这个物品吗？')) return;
    fetch(`http://localhost:3000/api/assets/${id}`, { method: 'DELETE' })
      .then(() => {
        fetch(`http://localhost:3000/api/assets?userId=${currentUserId}`)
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
                      src={`http://localhost:3000${item.img}`}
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
                records.published.map((rec) => (
                  <div
                    key={rec.id}
                    className="bg-white p-3 rounded-xl border border-gray-100 flex justify-between items-center shadow-sm"
                  >
                    <div className="flex gap-3 items-center">
                      <span
                        className={`text-xs px-2 py-1 rounded font-medium ${
                          TASK_COLOR_MAP[rec.type] || TASK_COLOR_MAP['default']
                        }`}
                      >
                        {rec.type}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-gray-800 truncate">{rec.title}</p>
                        <p className="text-xs text-gray-400 mt-0.5">悬赏: ¥{rec.reward}</p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {rec.taker_id != null && (
                        <button
                          type="button"
                          onClick={() => setChatTask(rec)}
                          className="text-[10px] text-[#D96C4A] bg-orange-50 border border-orange-200 px-2 py-1 rounded-full"
                        >
                          私聊
                        </button>
                      )}
                      <span
                        className={`text-xs font-bold ${
                          rec.status === '已完成' ? 'text-gray-400' : 'text-[#D96C4A]'
                        }`}
                      >
                        {rec.status}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div>
            <h3 className="text-base font-bold text-gray-800 mb-3">📥 我接的单</h3>
            <div className="flex flex-col gap-3">
              {records.taken.length === 0 ? (
                <p className="text-xs text-gray-400">暂无接单记录</p>
              ) : (
                records.taken.map((rec) => (
                  <div
                    key={rec.id}
                    className="bg-white p-3 rounded-xl border border-gray-100 flex justify-between items-center shadow-sm"
                  >
                    <div className="flex gap-3 items-center">
                      <span
                        className={`text-xs px-2 py-1 rounded font-medium ${
                          TASK_COLOR_MAP[rec.type] || TASK_COLOR_MAP['default']
                        }`}
                      >
                        {rec.type}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-gray-800 truncate">{rec.title}</p>
                        <p className="text-xs text-gray-400 mt-0.5">报酬: ¥{rec.reward}</p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setChatTask(rec)}
                        className="text-[10px] text-[#D96C4A] bg-orange-50 border border-orange-200 px-2 py-1 rounded-full"
                      >
                        私聊
                      </button>
                      <span className="text-xs font-bold text-blue-500">{rec.status}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}