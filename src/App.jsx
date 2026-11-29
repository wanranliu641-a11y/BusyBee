// src/App.jsx
import { useState } from 'react';
import BottomNav from './components/BottomNav';
import Mine from './pages/Mine';
import Plaza from './pages/Plaza'; 
import ItemDetail from './pages/ItemDetail';
import AssetAdd from './pages/AssetAdd'; // 引入录入页

export default function App() {
  const [activeTab, setActiveTab] = useState('square');
  const [selectedItem, setSelectedItem] = useState(null);
  // 新增状态：是否正在录入物品
  const [isAddingAsset, setIsAddingAsset] = useState(false);

  return (
    <div className="min-h-screen bg-gray-200 flex items-center justify-center p-4">
      <div className="w-full max-w-[400px] h-[800px] bg-[#FDFBF7] flex flex-col shadow-2xl rounded-2xl overflow-hidden relative">
        
        {/* 1. 如果正在录入，显示录入页 */}
        {isAddingAsset ? (
          <AssetAdd 
            onBack={() => setIsAddingAsset(false)} 
            onSave={(newItem) => {
              alert(`成功保存物品：${newItem.title}！\n(后续需要将此数据存入数据库)`);
              setIsAddingAsset(false); // 保存后返回我的页面
            }} 
          />
        ) : selectedItem ? (
          /* 2. 如果选中了物品，显示详情页 */
          <ItemDetail item={selectedItem} onBack={() => setSelectedItem(null)} />
        ) : (
          /* 3. 否则显示正常的 Tab 页面 */
          <>
            <header className="text-center py-4 text-[#D96C4A] font-bold text-lg border-b border-gray-200 shrink-0 bg-white">
              校园互助平台
            </header>

            <main className="flex-1 overflow-y-auto">
              {activeTab === 'square' && <Plaza onItemClick={setSelectedItem} />}
              
              {activeTab === 'community' && (
                <div className="p-4">
                  <h1 className="text-2xl font-bold text-gray-800 mb-4">社区 (同学 B 负责)</h1>
                  <p className="text-gray-500">这里将展示任务和求助列表。</p>
                </div>
              )}

              {activeTab === 'publish' && (
                <div className="p-4">
                  <h1 className="text-2xl font-bold text-gray-800 mb-4">发布 (公共页)</h1>
                  <p className="text-gray-500">这里是发布闲置或任务的入口。</p>
                </div>
              )}
              
              {/* 把 setIsAddingAsset 传给 Mine 页面 */}
              {activeTab === 'profile' && <Mine onAddClick={() => setIsAddingAsset(true)} />}
            </main>

            <BottomNav activeKey={activeTab} onChange={setActiveTab} />
          </>
        )}
      </div>
    </div>
  );
}