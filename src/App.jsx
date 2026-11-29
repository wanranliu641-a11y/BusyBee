// src/App.jsx
import { useState } from 'react';
import BottomNav from './components/BottomNav';

export default function App() {
  // 默认选中的 Tab
  const [activeTab, setActiveTab] = useState('square');

  return (
    // 外层背景（深灰色），用于衬托中间的手机框
    <div className="min-h-screen bg-gray-200 flex items-center justify-center p-4">
      
      {/* 手机外壳容器：限制宽度、加阴影、圆角 */}
      <div className="w-full max-w-[400px] h-[800px] bg-[#FDFBF7] flex flex-col shadow-2xl rounded-2xl overflow-hidden relative">
        
        {/* 顶部标题栏 */}
        <header className="text-center py-4 text-[#D96C4A] font-bold text-lg border-b border-gray-200 shrink-0 bg-white">
          校园互助平台
        </header>

        {/* 中间内容区：根据 activeTab 渲染不同内容 */}
        <main className="flex-1 overflow-y-auto p-4">
          {activeTab === 'square' && (
            <div>
              <h1 className="text-2xl font-bold text-gray-800 mb-4">广场 (同学 A 负责)</h1>
              <p className="text-gray-500">这里将展示瀑布流物品列表。</p>
            </div>
          )}
          {activeTab === 'community' && (
            <div>
              <h1 className="text-2xl font-bold text-gray-800 mb-4">社区 (同学 B 负责)</h1>
              <p className="text-gray-500">这里将展示任务和求助列表。</p>
            </div>
          )}
          {activeTab === 'publish' && (
            <div>
              <h1 className="text-2xl font-bold text-gray-800 mb-4">发布 (公共页)</h1>
              <p className="text-gray-500">这里是发布闲置或任务的入口。</p>
            </div>
          )}
          {activeTab === 'profile' && (
            <div>
              <h1 className="text-2xl font-bold text-gray-800 mb-4">我的 (同学 A 负责)</h1>
              <p className="text-gray-500">这里将展示个人资产库和个人信息。</p>
            </div>
          )}
        </main>

        {/* 底部导航栏：放在手机壳内部，不会跑出去了 */}
        <BottomNav activeKey={activeTab} onChange={setActiveTab} />
      </div>
    </div>
  );
}