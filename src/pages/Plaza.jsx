// src/pages/Plaza.jsx
import { useState, useEffect } from 'react';
import { BASE_URL } from '../config';

const CATEGORIES = ['全部', '衣物', '日用品', '周边', '书籍', '电子', '体育用品', '食品', '美妆', '其他'];

export default function Plaza({ onItemClick }) {
  const [activeCategory, setActiveCategory] = useState('全部');
  const [keyword, setKeyword] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    let url = `${BASE_URL}/api/plaza?category=${activeCategory}`;
    if (keyword) {
      url += `&keyword=${keyword}`;
    }

    fetch(url)
      .then(res => res.json())
      .then(data => {
        setItems(data);
        setLoading(false);
      })
      .catch(err => {
        console.error("获取数据失败", err);
        setLoading(false);
      });
  }, [activeCategory, keyword]);

  const handleSearchChange = (e) => {
    setKeyword(e.target.value);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="bg-white p-4 border-b border-gray-100 sticky top-0 z-10 shrink-0">
        <div className="relative mb-4">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
          <input
            type="text"
            value={keyword}
            onChange={handleSearchChange}
            placeholder="搜索校园闲置好物..."
            className="w-full bg-gray-100/80 rounded-full py-2 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-[#D96C4A]/20 transition-all"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-sm whitespace-nowrap transition-colors ${
                activeCategory === cat
                  ? 'bg-[#D96C4A] text-white font-medium shadow-sm'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {loading ? (
          <div className="text-center text-gray-400 mt-10">加载中...</div>
        ) : items.length === 0 ? (
          <div className="text-center text-gray-400 mt-10">
            {keyword ? '没有找到相关物品哦~' : '暂无该分类的物品哦~'}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {items.map((item) => (
              <div
                key={item.post_id || item.asset_id}
                onClick={() => onItemClick(item)}
                className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col cursor-pointer hover:shadow-md transition-shadow"
              >
                <div className="h-32 bg-gray-50 flex items-center justify-center text-5xl relative overflow-hidden">
                  {item.img && item.img.startsWith('/uploads/') ? (
                    <img
                      src={`${BASE_URL}${item.img}`}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-5xl">
                      {item.img && item.img !== '?' ? item.img : '📦'}
                    </span>
                  )}
                  <span className="absolute top-2 left-2 bg-black/50 text-white text-[10px] px-2 py-0.5 rounded-full backdrop-blur-sm">
                    {item.owner_name || '同学'}
                  </span>
                </div>

                <div className="p-3 flex flex-col flex-1">
                  <h4 className="text-sm font-bold text-gray-800 line-clamp-1">{item.title}</h4>
                  <div className="flex items-center gap-1 mt-1 text-xs text-gray-500">
                    <span className="bg-orange-50 text-orange-600 px-1 rounded text-[10px]">{item.condition}</span>
                    <span className="truncate">{item.location}</span>
                  </div>
                  <div className="mt-auto pt-2 flex justify-between items-end">
                    <span className="text-[#D96C4A] font-bold text-lg leading-none">¥{item.price}</span>
                    <button className="text-xs text-gray-400 hover:text-[#D96C4A]">
                      我想要 &gt;
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}