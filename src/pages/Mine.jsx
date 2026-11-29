// src/pages/Mine.jsx
import { useState } from 'react';

// ==========================================
// 1. 统一的数据结构
// ==========================================

// 我的资产库（闲置物品）
const MOCK_ASSETS = [
  { id: 1, name: '宜家小台灯', price: '¥15', status: '闲置', img: '💡', type: 'sell' },
  { id: 2, name: '高等数学教材', price: '¥10', status: '已出', img: '📘', type: 'sell' },
  { id: 3, name: '蓝牙耳机', price: '¥50', status: '闲置', img: '🎧', type: 'sell' },
  { id: 4, name: '羽毛球拍', price: '¥30', status: '使用中', img: '🏸', type: 'sell' },
];

// 我发布的记录（闲置 + 各种任务）
const MOCK_MY_POSTS = [
  { id: 101, type: 'sell', label: '闲置', title: '出个二手显示器', time: '昨天 14:30', status: '待售' },
  { id: 102, type: 'request', label: '求取', title: '求人帮拿菜鸟驿站大件', time: '今天 09:00', status: '待接单' }, 
  { id: 103, type: 'survey', label: '问卷', title: '毕业论文问卷求助', time: '今天 10:00', status: '招募中' },
];

// 我接的单（我帮别人做的任务）
const MOCK_MY_TAKES = [
  { id: 201, type: 'help', label: '帮取', title: '帮买一杯瑞幸咖啡', time: '昨天 20:15', status: '进行中' },
  { id: 202, type: 'carpool', label: '拼车', title: '明早8点去高铁站', time: '昨天 18:00', status: '已满员' },
];

// ==========================================
// 2. 统一的颜色配置字典
// ==========================================
const TAG_COLORS = {
  sell: 'bg-orange-100 text-orange-600',      // 闲置 - 橙色
  help: 'bg-blue-100 text-blue-600',          // 帮取 - 蓝色
  request: 'bg-sky-100 text-sky-600',         // 求取 - 青蓝色
  carpool: 'bg-green-100 text-green-600',     // 拼车拼单 - 绿色
  survey: 'bg-purple-100 text-purple-600',    // 问卷实验 - 紫色
  other: 'bg-gray-100 text-gray-600',         // 其他求助 - 灰色
};

// 🌟 修改点 1：接收 App.jsx 传进来的 onAddClick 方法
export default function Mine({ onAddClick }) {
  // 用于控制显示“资产库”还是“我的记录”
  const [activeSubTab, setActiveSubTab] = useState('assets');

  return (
    <div className="flex flex-col gap-4 p-4">
      {/* 顶部个人信息区 */}
      <div className="flex items-center gap-4 bg-white p-4 rounded-xl shadow-sm border border-gray-100">
        <div className="w-16 h-16 bg-[#D96C4A] rounded-full flex items-center justify-center text-white text-2xl font-bold">
          A
        </div>
        <div>
          <h2 className="text-lg font-bold text-gray-800">同学A (小蜜蜂)</h2>
          <p className="text-sm text-gray-500">3号楼-402 | 信用分: 98</p>
        </div>
      </div>

      {/* 二级 Tab 切换（资产库 / 我的记录） */}
      <div className="flex bg-gray-200/60 p-1 rounded-lg">
        <button
          onClick={() => setActiveSubTab('assets')}
          className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-all ${
            activeSubTab === 'assets' ? 'bg-white text-[#D96C4A] shadow-sm' : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          我的资产
        </button>
        <button
          onClick={() => setActiveSubTab('records')}
          className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-all ${
            activeSubTab === 'records' ? 'bg-white text-[#D96C4A] shadow-sm' : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          我的记录
        </button>
      </div>

      {/* ================= 内容区域 ================= */}
      
      {/* 1. 我的资产视图 */}
      {activeSubTab === 'assets' && (
        <div>
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-base font-bold text-gray-800">📦 物品列表</h3>
            {/* 🌟 修改点 2：加上 onClick={onAddClick} 点击事件 */}
            <button 
              onClick={onAddClick}
              className="text-xs text-[#D96C4A] bg-orange-50 px-3 py-1.5 rounded-full border border-orange-200 hover:bg-orange-100 transition-colors"
            >
              + 录入新物品
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {MOCK_ASSETS.map((item) => (
              <div key={item.id} className="bg-white p-3 rounded-xl shadow-sm border border-gray-100 flex flex-col gap-2 relative">
                {/* 状态标签 */}
                <span className={`absolute top-2 right-2 text-[10px] px-2 py-0.5 rounded-full ${
                  item.status === '已出' ? 'bg-gray-100 text-gray-500' : 
                  item.status === '闲置' ? 'bg-green-100 text-green-600' : 'bg-blue-100 text-blue-600'
                }`}>
                  {item.status}
                </span>
                
                <div className="h-20 bg-gray-50 rounded-lg flex items-center justify-center text-3xl">
                  {item.img}
                </div>
                
                <div>
                  <h4 className="text-sm font-bold text-gray-700 truncate">{item.name}</h4>
                  <p className="text-xs text-[#D96C4A] font-bold mt-1">{item.price}</p>
                </div>
                
                {/* 一键发布按钮 */}
                {item.status === '闲置' && (
                  <button className="text-[10px] text-center w-full mt-1 border border-gray-200 py-1 rounded text-gray-500 hover:text-[#D96C4A] hover:border-[#D96C4A] transition-colors">
                    一键发布到广场
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. 我的记录视图 */}
      {activeSubTab === 'records' && (
        <div className="flex flex-col gap-6">
          
          {/* 我发布的 */}
          <div>
            <h3 className="text-base font-bold text-gray-800 mb-3">📤 我发布的</h3>
            <div className="flex flex-col gap-3">
              {MOCK_MY_POSTS.map((post) => (
                <div key={post.id} className="bg-white p-3 rounded-xl border border-gray-100 flex justify-between items-center shadow-sm">
                  <div className="flex gap-3 items-center">
                    {/* 使用字典里的颜色 */}
                    <span className={`text-xs px-2 py-1 rounded font-medium ${TAG_COLORS[post.type]}`}>
                      {post.label}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-gray-700">{post.title}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{post.time}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <span className="text-xs text-[#D96C4A] font-bold">{post.status}</span>
                    <button className="text-[10px] bg-gray-50 px-2 py-1 rounded text-gray-500 hover:bg-gray-200 border border-gray-100 transition-colors">
                      标记完成
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 我接的单 */}
          <div>
            <h3 className="text-base font-bold text-gray-800 mb-3">📥 我接的单</h3>
            <div className="flex flex-col gap-3">
              {MOCK_MY_TAKES.map((take) => (
                <div key={take.id} className="bg-white p-3 rounded-xl border border-gray-100 flex justify-between items-center shadow-sm">
                  <div className="flex gap-3 items-center">
                    {/* 使用字典里的颜色 */}
                    <span className={`text-xs px-2 py-1 rounded font-medium ${TAG_COLORS[take.type]}`}>
                      {take.label}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-gray-700">{take.title}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{take.time}</p>
                    </div>
                  </div>
                  <span className="text-xs text-blue-500 font-bold">{take.status}</span>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

    </div>
  );
}