import { useEffect, useRef, useState } from 'react';
import { BASE_URL } from '../../config';

const TYPES = [
  { key: 'pickup', label: '代取快递', hint: '帮取件送到宿舍' },
  { key: 'carpool', label: '拼车拼单', hint: '一起出行或团购' },
  { key: 'survey', label: '问卷/实验', hint: '收集数据、招募被试' },
  { key: 'other', label: '其他求助', hint: '其他校园互助' },
];

const TYPE_TO_DB = {
  pickup: '代取快递',
  carpool: '拼车拼单',
  survey: '问卷/实验',
  other: '其他求助',
};

const MAX_IMAGES = 6;
const MAX_SIZE = 5 * 1024 * 1024;
const IMAGE_EXT_RE = /\.(jpe?g|png|webp)$/i;

export default function PublishTask({ currentUserId }) {
  const [selectedType, setSelectedType] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [images, setImages] = useState([]);
  const [form, setForm] = useState({
    title: '', reward: '', station: '', link: '', quota: '', description: '', deadline: '',
  });

  const fileInputRef = useRef(null);
  const nextImageIdRef = useRef(1);
  const objectUrlsRef = useRef([]);

  useEffect(() => {
    return () => {
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrlsRef.current = [];
    };
  }, []);

  const updateField = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;

    const available = MAX_IMAGES - images.length;
    if (available <= 0) {
      alert(`最多上传 ${MAX_IMAGES} 张图片`);
      return;
    }

    const accepted = [];
    for (const file of files) {
      if (accepted.length >= available) {
        alert(`最多上传 ${MAX_IMAGES} 张图片`);
        break;
      }
      if (!IMAGE_EXT_RE.test(file.name)) {
        alert(`「${file.name}」仅支持 jpg / png / webp 格式，已跳过`);
        continue;
      }
      if (file.size > MAX_SIZE) {
        alert(`「${file.name}」超过 5MB，已跳过`);
        continue;
      }
      accepted.push(file);
    }
    if (!accepted.length) return;

    const additions = accepted.map((file) => {
      const id = nextImageIdRef.current++;
      const url = URL.createObjectURL(file);
      objectUrlsRef.current.push(url);
      return { id, file, url, name: file.name };
    });
    setImages((list) => [...list, ...additions]);
  };

  const handleRemoveImage = (id) => {
    const target = images.find((img) => img.id === id);
    if (target) {
      URL.revokeObjectURL(target.url);
      objectUrlsRef.current = objectUrlsRef.current.filter((url) => url !== target.url);
    }
    setImages((list) => list.filter((img) => img.id !== id));
  };

  const clearImages = () => {
    images.forEach((img) => URL.revokeObjectURL(img.url));
    objectUrlsRef.current = [];
    setImages([]);
  };

  const handlePublish = async () => {
    if (!currentUserId) return alert('请先登录');
    if (!selectedType) return alert('请先选择任务类型');
    if (!form.title.trim()) return alert('请填写任务标题');
    if (!form.reward.trim()) return alert('请填写报酬');

    const details = [];
    if (selectedType === 'pickup' && form.station.trim()) details.push(`取件驿站：${form.station.trim()}`);
    if (selectedType === 'survey') {
      if (form.link.trim()) details.push(`问卷链接：${form.link.trim()}`);
      if (form.quota.trim()) details.push(`名额数量：${form.quota.trim()}`);
    }
    if (form.description.trim()) details.push(form.description.trim());

    const payload = {
      type: TYPE_TO_DB[selectedType],
      title: form.title.trim(),
      description: details.join('；'),
      reward: form.reward.trim(),
      publisher: '6号楼-666',
      publisher_id: currentUserId,
      role: 'publisher',
    };

    // 截止时间（选填）：datetime-local 本地时间转 ISO 字符串，不填则任务不过期
    if (form.deadline) {
      const deadlineDate = new Date(form.deadline);
      if (Number.isNaN(deadlineDate.getTime())) return alert('截止时间格式不正确');
      payload.deadline = deadlineDate.toISOString();
    }

    const formData = new FormData();
    Object.entries(payload).forEach(([key, value]) => formData.append(key, String(value)));
    images.forEach((img) => formData.append('image', img.file));

    try {
      setSubmitting(true);
      const res = await fetch(`${BASE_URL}/api/tasks`, {
        method: 'POST',
        body: formData,
      });
      const json = await res.json();

      if (!res.ok || json.code !== 200) throw new Error(json.message || `请求失败（${res.status}）`);

      alert('发布成功！');
      setForm({ title: '', reward: '', station: '', link: '', quota: '', description: '', deadline: '' });
      setSelectedType('');
      clearImages();
    } catch (err) {
      alert(`发布失败：${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = 'w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-800 placeholder:text-gray-300 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100';

  return (
    <div className="flex flex-col h-full text-left">
      <div className="flex-1 overflow-y-auto p-4">
        <h1 className="text-xl font-bold text-gray-800">发布任务</h1>
        <p className="text-xs text-gray-400 mt-1">选择任务类型，填写信息后一键发布</p>

        <section className="mt-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-3">第一步 · 选择类型</h2>
          <div className="grid grid-cols-2 gap-3">
            {TYPES.map((type) => {
              const isActive = selectedType === type.key;
              return (
                <button
                  key={type.key}
                  type="button"
                  onClick={() => setSelectedType(type.key)}
                  className={`rounded-2xl border-2 px-3 py-5 text-center transition-all ${
                    isActive ? 'border-blue-500 bg-blue-50 shadow-sm' : 'border-gray-200 bg-white hover:border-blue-200'
                  }`}
                >
                  <span className={`block text-sm font-semibold ${isActive ? 'text-blue-600' : 'text-gray-700'}`}>
                    {type.label}
                  </span>
                  <span className={`block text-[11px] mt-1 ${isActive ? 'text-blue-400' : 'text-gray-400'}`}>
                    {type.hint}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="mt-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-3">第二步 · 填写信息</h2>
          {!selectedType && (
            <div className="rounded-2xl border border-dashed border-gray-200 bg-white/60 py-8 text-center text-sm text-gray-400">
              请先选择上方的任务类型
            </div>
          )}

          {selectedType && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-gray-500 mb-1.5">任务标题</label>
                <input type="text" value={form.title} onChange={updateField('title')} placeholder="一句话说明需要什么帮助" className={inputClass} />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1.5">报酬</label>
                <input type="text" value={form.reward} onChange={updateField('reward')} placeholder="如：5元 / 请喝奶茶 / AA制" className={inputClass} />
              </div>
              {selectedType === 'pickup' && (
                <div>
                  <label className="block text-xs text-gray-500 mb-1.5">去哪个驿站</label>
                  <input type="text" value={form.station} onChange={updateField('station')} placeholder="如：菜鸟驿站（南门店）" className={inputClass} />
                </div>
              )}
              {selectedType === 'survey' && (
                <>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1.5">问卷链接</label>
                    <input type="url" value={form.link} onChange={updateField('link')} placeholder="https://" className={inputClass} />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1.5">名额数量</label>
                    <input type="number" min="1" value={form.quota} onChange={updateField('quota')} placeholder="如：30" className={inputClass} />
                  </div>
                </>
              )}
              <div>
                <label className="block text-xs text-gray-500 mb-1.5">任务描述</label>
                <textarea rows="4" value={form.description} onChange={updateField('description')} placeholder="补充时间、地点、要求等信息" className={`${inputClass} resize-none`} />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1.5">截止时间（选填，到期后任务自动过期）</label>
                <input type="datetime-local" value={form.deadline} onChange={updateField('deadline')} className={inputClass} />
              </div>

              {/* 任务图片 */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs text-gray-500">任务图片（选填，最多 {MAX_IMAGES} 张）</label>
                  {images.length > 0 && (
                    <span className="text-[11px] text-gray-400">{images.length}/{MAX_IMAGES}</span>
                  )}
                </div>

                {images.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full rounded-2xl border-2 border-dashed border-gray-200 bg-white py-7 flex flex-col items-center justify-center gap-1.5 text-gray-400 transition-colors hover:border-blue-300 hover:bg-blue-50/40 hover:text-blue-500"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="w-7 h-7"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect x="3" y="3" width="18" height="18" rx="2" />
                      <circle cx="8.5" cy="8.5" r="1.5" />
                      <path d="M21 15l-5-5L5 21" />
                    </svg>
                    <span className="text-xs text-gray-500">点击上传图片</span>
                    <span className="text-[11px] text-gray-400">支持 jpg / png / webp，单张不超过 5MB</span>
                  </button>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    {images.map((img) => (
                      <div
                        key={img.id}
                        className="relative aspect-square rounded-xl overflow-hidden bg-white border border-gray-200"
                      >
                        <img src={img.url} alt={img.name} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(img.id)}
                          aria-label={`删除 ${img.name}`}
                          className="absolute right-1.5 top-1.5 w-5 h-5 rounded-full bg-black/55 text-white text-sm leading-none flex items-center justify-center hover:bg-black/75 transition-colors"
                        >
                          ×
                        </button>
                      </div>
                    ))}

                    {images.length < MAX_IMAGES && (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="aspect-square rounded-xl border-2 border-dashed border-gray-200 bg-white flex flex-col items-center justify-center gap-1 text-gray-400 transition-colors hover:border-blue-300 hover:bg-blue-50/40 hover:text-blue-500"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          className="w-5 h-5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                        >
                          <line x1="12" y1="5" x2="12" y2="19" />
                          <line x1="5" y1="12" x2="19" y2="12" />
                        </svg>
                        <span className="text-[10px]">继续添加</span>
                      </button>
                    )}
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={handleImageChange}
                />
              </div>
            </div>
          )}
        </section>
      </div>

      <div className="shrink-0 border-t border-gray-100 bg-white px-4 py-3">
        <button
          type="button"
          onClick={handlePublish}
          disabled={submitting}
          className="w-full rounded-xl bg-blue-500 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-600 active:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
        >
          {submitting ? '发布中...' : '立即发布'}
        </button>
      </div>
    </div>
  );
}
