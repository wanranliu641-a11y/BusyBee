// src/pages/ItemDetail.jsx

export default function ItemDetail({ item, onBack }) {
    // 防止没传数据时报错
    if (!item) return null;
  
    return (
      <div className="flex flex-col h-full bg-[#FDFBF7]">
        {/* 详情页专属的顶部导航栏 */}
        <div className="flex items-center p-4 bg-white border-b border-gray-100 shrink-0 sticky top-0 z-10">
          <button 
            onClick={onBack} 
            className="text-gray-600 text-sm font-bold flex items-center gap-1 hover:text-[#D96C4A] transition-colors"
          >
            <span className="text-lg">←</span> 返回
          </button>
          <h2 className="flex-1 text-center font-bold text-gray-800 mr-10">物品详情</h2>
        </div>
  
        {/* 详情页主体内容 */}
        <div className="flex-1 overflow-y-auto pb-20">
          {/* 大图占位展示 */}
          <div className="h-72 bg-gray-50 flex items-center justify-center text-[120px] shadow-sm border-b border-gray-100">
            {item.img}
          </div>
  
          {/* 核心信息区 */}
          <div className="bg-white p-4 rounded-b-2xl shadow-sm mb-3">
            <div className="text-[#D96C4A] text-3xl font-bold mb-1">{item.price}</div>
            <h1 className="text-xl font-bold text-gray-800 mb-3">{item.title}</h1>
            
            <div className="flex gap-2">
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
  
          {/* 卖家信息区 */}
          <div className="bg-white p-4 rounded-2xl shadow-sm mb-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-[#D96C4A] rounded-full flex items-center justify-center text-white font-bold text-xl">
                A
              </div>
              <div>
                <p className="text-sm font-bold text-gray-800">同学A (小蜜蜂)</p>
                <p className="text-xs text-gray-500 mt-0.5">📍 {item.location} | 信用分 98</p>
              </div>
            </div>
            <button className="text-xs text-gray-400 border border-gray-200 px-3 py-1.5 rounded-full hover:bg-gray-50">
              查看主页
            </button>
          </div>
  
          {/* 物品描述区 */}
          <div className="bg-white p-4 rounded-2xl shadow-sm">
            <h3 className="font-bold text-gray-800 mb-2 text-sm">物品描述</h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              毕业清仓，用不上了，便宜出给有需要的同学。物品成色很好，可以当面交易验货。非诚勿扰，谢谢~
            </p>
          </div>
        </div>
  
        {/* 底部固定操作栏（模拟 App 底部固定的按钮） */}
        <div className="p-4 bg-white border-t border-gray-100 shrink-0">
          <button 
            onClick={() => alert('微信号已复制：Chaelrin_2026（请去微信添加好友）')}
            className="w-full bg-[#D96C4A] text-white font-bold py-3 rounded-full shadow-lg hover:bg-[#c45a3b] transition-colors flex items-center justify-center gap-2"
          >
            <span>💬</span> 复制微信号，去微信加好友
          </button>
        </div>
      </div>
    );
  }