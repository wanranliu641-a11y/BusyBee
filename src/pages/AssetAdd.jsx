import { useState } from 'react';
import { BASE_URL } from '../config';

export default function AssetAdd({ onBack, currentUserId }) {
  const [formData, setFormData] = useState({
    title: '',
    price: '',
    category: '日用品',
    condition: '九成新',
    description: '',
    img: '📦',
    publishOption: '闲置',
  });

  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) {
      alert('图片不能超过 5MB');
      return;
    }
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const handleSubmit = (e) => {
    if (e) e.preventDefault();

    if (!formData.title || !formData.price) {
      alert('请填写物品名称和价格！');
      return;
    }

    const uid = currentUserId || Number(localStorage.getItem('currentUserId') || 1);

    const formDataToSend = new FormData();
    formDataToSend.append('title', formData.title);
    formDataToSend.append('price', formData.price);
    formDataToSend.append('category', formData.category);
    formDataToSend.append('item_condition', formData.condition);
    formDataToSend.append('publishOption', formData.publishOption);
    formDataToSend.append('description', formData.description);
    formDataToSend.append('userId', uid);

    if (file) {
      formDataToSend.append('image', file);
    } else {
      formDataToSend.append('img', formData.img || '📦');
    }

    fetch(`${BASE_URL}/api/assets`, {
      method: 'POST',
      body: formDataToSend
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          alert('🎉 保存成功！');
          onBack();
        } else {
          alert('保存失败: ' + (data.error || data.message || '未知错误'));
        }
      })
      .catch(err => {
        console.error(err);
        alert('网络请求失败，请检查后端是否启动');
      });
  };

  return (
    <div className="flex flex-col h-full bg-[#FDFBF7]">
      <div className="flex items-center p-4 bg-white border-b border-gray-100 shrink-0">
        <button onClick={onBack} className="text-gray-600 text-sm font-bold flex items-center gap-1 hover:text-[#D96C4A]">
          <span className="text-lg">←</span> 取消
        </button>
        <h2 className="flex-1 text-center font-bold text-gray-800 mr-10">录入新物品</h2>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
        <label className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center justify-center h-40 border-dashed border-2 border-gray-200 hover:border-[#D96C4A] transition-colors cursor-pointer overflow-hidden">
          {preview ? (
            <img src={preview} alt="预览" className="w-full h-full object-cover rounded-lg" />
          ) : (
            <>
              <span className="text-4xl mb-2">{formData.img}</span>
              <p className="text-sm text-gray-500">点击上传物品图片</p>
            </>
          )}
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col gap-2">
          <label className="text-sm font-bold text-gray-700">物品名称 <span className="text-red-500">*</span></label>
          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleChange}
            placeholder="例如：宜家小台灯"
            className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2 text-sm outline-none focus:border-[#D96C4A] focus:ring-1 focus:ring-[#D96C4A]/20"
          />
        </div>

        <div className="flex gap-4">
          <div className="flex-1 bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col gap-2">
            <label className="text-sm font-bold text-gray-700">出售价格 (¥) <span className="text-red-500">*</span></label>
            <input
              type="number"
              step="0.01"
              min="0"
              name="price"
              value={formData.price}
              onChange={handleChange}
              placeholder="0.00"
              className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2 text-sm outline-none focus:border-[#D96C4A] focus:ring-1 focus:ring-[#D96C4A]/20 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
          </div>

          <div className="flex-1 bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col gap-2">
            <label className="text-sm font-bold text-gray-700">物品分类</label>
            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2 text-sm outline-none focus:border-[#D96C4A]"
            >
              <option value="日用品">日用品</option>
              <option value="衣物">衣物</option>
              <option value="书籍">书籍</option>
              <option value="电子">电子</option>
              <option value="周边">周边</option>
              <option value="体育用品">体育用品</option>
              <option value="食品">食品</option>
              <option value="美妆">美妆</option>
              <option value="其他">其他</option>
            </select>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col gap-2">
          <label className="text-sm font-bold text-gray-700">新旧程度</label>
          <div className="flex gap-2 flex-wrap">
            {['全新', '九成新', '八成新', '七成新及以下'].map((cond) => (
              <button
                key={cond}
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, condition: cond }))}
                className={`px-4 py-1.5 rounded-full text-sm border transition-colors ${
                  formData.condition === cond
                    ? 'bg-[#D96C4A] text-white border-[#D96C4A]'
                    : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                }`}
              >
                {cond}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col gap-3">
          <label className="text-sm font-bold text-gray-700">发布去向</label>
          <div className="flex flex-col gap-2">
            <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
              <input
                type="radio"
                name="publishOption"
                value="闲置"
                checked={formData.publishOption === '闲置'}
                onChange={handleChange}
                className="w-4 h-4 text-[#D96C4A] focus:ring-[#D96C4A]"
              />
              仅存入资产库 (不公开)
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
              <input
                type="radio"
                name="publishOption"
                value="已发布"
                checked={formData.publishOption === '已发布'}
                onChange={handleChange}
                className="w-4 h-4 text-[#D96C4A] focus:ring-[#D96C4A]"
              />
              直接发布到广场
            </label>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col gap-2">
          <label className="text-sm font-bold text-gray-700">物品描述</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            placeholder="补充物品的具体情况，比如购买时间、使用感受、瑕疵等..."
            rows={4}
            className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2 text-sm outline-none focus:border-[#D96C4A] focus:ring-1 focus:ring-[#D96C4A]/20 resize-none"
          />
        </div>
      </form>

      <div className="p-4 bg-white border-t border-gray-100 shrink-0">
        <button
          onClick={handleSubmit}
          className="w-full bg-[#D96C4A] text-white font-bold py-3 rounded-full shadow-lg hover:bg-[#c45a3b] transition-colors"
        >
          保存到我的资产库
        </button>
      </div>
    </div>
  );
}