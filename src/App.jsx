// src/App.jsx
import { useState } from 'react';
import BottomNav from './components/BottomNav';
import Mine from './pages/Mine';
import Plaza from './pages/Plaza';
import ItemDetail from './pages/ItemDetail';
import AssetAdd from './pages/AssetAdd';
import CommunityHome from './pages/community/CommunityHome';
import PublishTask from './pages/community/PublishTask';

export default function App() {
  const [activeTab, setActiveTab] = useState('square');
  const [selectedItem, setSelectedItem] = useState(null);
  const [isAddingAsset, setIsAddingAsset] = useState(false);

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('currentUser') || 'null');
    } catch {
      return null;
    }
  });

  const handleLogin = (user) => {
    localStorage.setItem('currentUser', JSON.stringify(user));
    setCurrentUser(user);
  };

  const handleLogout = () => {
    localStorage.removeItem('currentUser');
    setCurrentUser(null);
    setSelectedItem(null);
  };

  const currentUserId = currentUser?.id || 0;

  return (
    <div className="min-h-screen bg-gray-200 flex items-center justify-center p-4">
      <div className="w-full max-w-[400px] h-[800px] bg-[#FDFBF7] flex flex-col shadow-2xl rounded-2xl overflow-hidden relative">

        {isAddingAsset ? (
          <AssetAdd
            currentUserId={currentUserId}
            onBack={() => setIsAddingAsset(false)}
            onSave={() => setIsAddingAsset(false)}
          />
        ) : selectedItem ? (
          <ItemDetail
            item={selectedItem}
            currentUserId={currentUserId}
            onBack={() => setSelectedItem(null)}
          />
        ) : (
          <>
            <header className="text-center py-4 text-[#D96C4A] font-bold text-lg border-b border-gray-200 shrink-0 bg-white">
              校园互助平台
            </header>

            <main className="flex-1 overflow-y-auto">
              {activeTab === 'square' && <Plaza onItemClick={setSelectedItem} />}
              {activeTab === 'community' && <CommunityHome currentUserId={currentUserId} />}
              {activeTab === 'publish' && <PublishTask currentUserId={currentUserId} />}
              {activeTab === 'profile' && (
                <Mine
                  currentUser={currentUser}
                  onLogin={handleLogin}
                  onLogout={handleLogout}
                  onAddClick={() => setIsAddingAsset(true)}
                />
              )}
            </main>

            <BottomNav activeKey={activeTab} onChange={setActiveTab} />
          </>
        )}
      </div>
    </div>
  );
}