import { useState } from 'react';

const TYPES = [
  { key: 'pickup', label: '代取快递', hint: '帮取件送到宿舍' },
  { key: 'carpool', label: '拼车/拼单', hint: '一起出行或团购' },
  { key: 'survey', label: '问卷/实验', hint: '收集数据、招募被试' },
  { key: 'other', label: '其他求助', hint: '其他校园互助' },
];

const TYPE_TO_DB = {
  pickup: '代取快递',
  carpool: '拼车拼单',
  survey: '问卷/实验',
  other: '其他求助',
};

export default function PublishTask({ currentUserId }) {
  const [selectedType, setSelectedType] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    title: '', reward: '', station: '', link: '', quota: '', description: '',
  });

  const updateField = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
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

    try {
      setSubmitting(true);
      const res = await fetch('http://localhost:3000/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (!res.ok || json.code !== 200) throw new Error(json.message || `请求失败（${res.status}）`);

      alert('发布成功！');
      setForm({ title: '', reward: '', station: '', link: '', quota: '', description: '' });
      setSelectedType('');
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