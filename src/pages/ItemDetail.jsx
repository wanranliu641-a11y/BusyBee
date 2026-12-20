// src/pages/ItemDetail.jsx
import { useState, useEffect } from 'react';

export default function ItemDetail({ item, onBack, currentUserId }) {
  if (!item) return null;

  const assetId = item.asset_id || item.id;

  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');

  const fetchMessages = () => {
    if (!currentUserId) return;
    fetch(`http://localhost:3000/api/messages/${assetId}?viewerId=${currentUserId}`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setMessages(data);
      })
      .catch(err => console.error('获取留言失败', err));
  };

  useEffect(() => {
    if (!currentUserId) {
      setMessages([]);
      return;
    }
    fetchMessages();
  }, [assetId, currentUserId]);

  const handleSendMessage = () => {
    if (!currentUserId) {
      alert('请先登录');
      return;
    }
    if (!inputText.trim()) return;

    fetch('http://localhost:3000/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        asset_id: assetId,
        content: inputText,
        sender_id: currentUserId
      })
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setInputText('');
          fetchMessages();
        } else {
          alert(data.message || '发送失败');
        }
      })
      .catch(err => console.error('发送失败', err));
  };

  return (
    <div className="flex flex-col h-full bg-[#FDFBF7]">
      {/* 顶部导航 */}
      <div className="flex items-center p-4 bg-white border-b border-gray-100 shrink-0 sticky top-0 z-10">
        <button
          onClick={onBack}
          className="text-gray-600 text-sm font-bold flex items-center gap-1 hover:text-[#D96C4A]"
        >
          <span className="text-lg">←</span> 返回
        </button>
        <h2 className="flex-1 text-center font-bold text-gray-800 mr-10">物品详情</h2>
      </div>

      {/* 主体 */}
      <div className="flex-1 overflow-y-auto pb-24">
        {/* 大图 */}
        <div className="h-72 bg-gray-50 flex items-center justify-center text-[120px] shadow-sm border-b border-gray-100 overflow-hidden">
          {item.img && item.img.startsWith('/uploads/') ? (
            <img
              src={`http://localhost:3000${item.img}`}
              alt={item.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <span>{item.img && item.img !== '?' ? item.img : '📦'}</span>
          )}
        </div>

        {/* 价格与标题 */}
        <div className="bg-white p-4 rounded-b-2xl shadow-sm mb-3">
          <div className="text-[#D96C4A] text-3xl font-bold mb-1">¥{item.price}</div>
          <h1 className="text-xl font-bold text-gray-800 mb-3">{item.title}</h1>

          <div className="flex gap-2 flex-wrap">
            <span className="bg-orange-50 text-orange-600 px-2 py-1 rounded text-xs font-medium border border-orange-100">
              {item.condition}
            </span>
            <span className="bg-gray-100 text-gray-600 px-2 py-1 rounded text-xs font-medium border border-gray-200">
              来自我的资产库
            </span>
            <span className="bg-green-50 text-green-600 px-2 py-1 rounded text-xs font-medium border border-green-100">
              支持线下交易
            </span>
          </div>
        </div>

        {/* 卖家信息 */}
        <div className="bg-white p-4 rounded-2xl shadow-sm mb-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-[#D96C4A] rounded-full flex items-center justify-center text-white font-bold text-xl">
              A
            </div>
            <div>
              <p className="text-sm font-bold text-gray-800">同学A (小蜜蜂)</p>
              <p className="text-xs text-gray-500 mt-0.5">📍 {item.location} | 信用分 98</p>
            </div>
          </div>
        </div>

        {/* 物品描述 */}
        <div className="bg-white p-4 rounded-2xl shadow-sm mb-3">
          <h3 className="font-bold text-gray-800 mb-2 text-sm">物品描述</h3>
          <p className="text-sm text-gray-600 leading-relaxed">
            毕业清仓，用不上了，便宜出给有需要的同学。物品成色很好，可以当面交易验货。非诚勿扰，谢谢~
          </p>
        </div>

        {/* 留言区 */}
        <div className="bg-white p-4 rounded-2xl shadow-sm">
          <h3 className="font-bold text-gray-800 mb-3 text-sm flex justify-between">
            留言问询 <span className="text-xs text-gray-400 font-normal">共 {messages.length} 条</span>
          </h3>

          <div className="flex flex-col gap-3">
            {!currentUserId ? (
              <p className="text-xs text-gray-400 py-2">请先登录后查看留言</p>
            ) : messages.length === 0 ? (
              <p className="text-xs text-gray-400 py-2">暂无留言，有疑问可以问问楼主哦~</p>
            ) : (
              messages.map(msg => (
                <div key={msg.id} className="text-sm border-b border-gray-50 pb-2">
                  <span className="text-[#D96C4A] font-bold mr-2">
                    {msg.sender_name || '用户'}:
                  </span>
                  <span className="text-gray-700">{msg.content}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* 底部输入 */}
      <div className="p-3 bg-white border-t border-gray-100 shrink-0 flex gap-2 items-center">
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
          placeholder={currentUserId ? '问问楼主：东西还在吗？' : '请先登录'}
          disabled={!currentUserId}
          className="flex-1 bg-gray-100 rounded-full px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-[#D96C4A]/20 transition-all disabled:opacity-50"
        />
        <button
          onClick={handleSendMessage}
          disabled={!currentUserId}
          className="bg-[#D96C4A] text-white font-bold px-5 py-2 rounded-full shadow-md hover:bg-[#c45a3b] transition-colors whitespace-nowrap disabled:opacity-50"
        >
          发送
        </button>
      </div>
    </div>
  );
}