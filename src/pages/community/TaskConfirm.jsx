import { useEffect, useRef, useState } from 'react';

const DEFAULT_TASK = {
  title: '帮拿菜鸟驿站大件',
  publisher: '2号楼-101',
  reward: '5元',
};

const API_BASE = 'http://localhost:3000';
const MAX_PROOFS = 3;
const MAX_SIZE = 5 * 1024 * 1024;
const IMAGE_EXT_RE = /\.(jpe?g|png|webp)$/i;

function toProof(path) {
  return {
    key: path,
    path,
    url: `${API_BASE}${path}`,
    name: path.split('/').pop() || '凭证',
    status: 'uploaded',
  };
}

function ProofTile({ proof }) {
  return (
    <>
      <img src={proof.url} alt={proof.name} className="w-full h-full object-cover" />
      {proof.status === 'uploading' ? (
        <div className="absolute inset-0 bg-black/45 flex flex-col items-center justify-center gap-1.5 text-white">
          <span className="w-5 h-5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
          <span className="text-[10px]">上传中...</span>
        </div>
      ) : (
        <span className="absolute left-1.5 bottom-1.5 bg-emerald-500 text-white text-[10px] px-1.5 py-0.5 rounded-full shadow-sm">
          已上传
        </span>
      )}
    </>
  );
}

function UploadIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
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
  );
}

function PlaceholderIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="M2 16l5-5 4 4 3-3 8 8" />
      <circle cx="8" cy="9" r="1.3" />
    </svg>
  );
}

export default function TaskConfirm({ task = DEFAULT_TASK, onClose }) {
  // 'taker' = 状态A（接单者视角），'publisher' = 状态B（发布者视角）
  const [view, setView] = useState('taker');
  const [proofs, setProofs] = useState(() => {
    const initial = Array.isArray(task.confirm_images) ? task.confirm_images.filter(Boolean) : [];
    return initial.map(toProof);
  });
  const [submitted, setSubmitted] = useState(false);

  const inputRef = useRef(null);
  const nextIdRef = useRef(1);
  const urlsRef = useRef([]);
  const mountedRef = useRef(true);

  const taskId = task.id;

  // 卸载时清理本地预览 URL
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      urlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      urlsRef.current = [];
    };
  }, []);

  // 进入确认中心时拉取最新任务详情，同步已保存的确认图片
  useEffect(() => {
    if (!taskId) return;
    let cancelled = false;

    fetch(`${API_BASE}/api/tasks/${taskId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (cancelled || !json) return;
        const detail = json.data ?? json;
        const list = Array.isArray(detail?.confirm_images) ? detail.confirm_images.filter(Boolean) : [];
        setProofs((current) => {
          if (current.some((p) => p.status === 'uploading')) return current;
          return list.map(toProof);
        });
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [taskId]);

  const uploading = proofs.some((p) => p.status === 'uploading');
  const uploadedCount = proofs.filter((p) => p.status === 'uploaded').length;

  const handleSelectFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length || uploading) return;
    if (!taskId) {
      alert('缺少任务信息，无法上传凭证');
      return;
    }

    const available = MAX_PROOFS - proofs.length;
    if (available <= 0) {
      alert(`最多上传 ${MAX_PROOFS} 张凭证截图`);
      return;
    }

    const accepted = [];
    for (const file of files) {
      if (accepted.length >= available) {
        alert(`最多上传 ${MAX_PROOFS} 张凭证截图`);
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

    const pending = accepted.map((file) => {
      const id = nextIdRef.current++;
      const url = URL.createObjectURL(file);
      urlsRef.current.push(url);
      return { key: `local-${id}`, path: null, url, name: file.name, status: 'uploading' };
    });

    setProofs((list) => [...list, ...pending]);
    setSubmitted(false);

    const formData = new FormData();
    accepted.forEach((file) => formData.append('image', file));

    try {
      const res = await fetch(`${API_BASE}/api/tasks/${taskId}/confirm-images`, {
        method: 'POST',
        body: formData,
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || `请求失败（${res.status}）`);
      }

      // 先释放本地预览 URL
      pending.forEach((proof) => {
        URL.revokeObjectURL(proof.url);
        urlsRef.current = urlsRef.current.filter((url) => url !== proof.url);
      });
      if (!mountedRef.current) return;

      const addedPaths = Array.isArray(json.images) ? json.images : [];
      const pathByKey = new Map(pending.map((proof, index) => [proof.key, addedPaths[index]]));

      setProofs((list) =>
        list
          .map((proof) => {
            if (!pathByKey.has(proof.key)) return proof;
            const serverPath = pathByKey.get(proof.key);
            return serverPath ? toProof(serverPath) : null;
          })
          .filter(Boolean)
      );
    } catch (err) {
      pending.forEach((proof) => {
        URL.revokeObjectURL(proof.url);
        urlsRef.current = urlsRef.current.filter((url) => url !== proof.url);
      });
      if (!mountedRef.current) return;
      setProofs((list) => list.filter((proof) => !pending.some((p) => p.key === proof.key)));
      alert(`上传失败：${err.message || '请检查后端是否启动'}`);
    }
  };

  const handleRemoveProof = async (proof) => {
    if (proof.status === 'uploading' || !proof.path || !taskId) return;
    try {
      const res = await fetch(`${API_BASE}/api/tasks/${taskId}/confirm-images`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: proof.path }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || `请求失败（${res.status}）`);
      if (!mountedRef.current) return;
      setProofs((list) => list.filter((p) => p.key !== proof.key));
      setSubmitted(false);
    } catch (err) {
      if (mountedRef.current) alert(`删除失败：${err.message || '请检查后端是否启动'}`);
    }
  };

  const handleCancel = async () => {
    if (uploading) return;
    try {
      for (const proof of proofs) {
        if (!proof.path || !taskId) continue;
        const res = await fetch(`${API_BASE}/api/tasks/${taskId}/confirm-images`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: proof.path }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error(json.message || `请求失败（${res.status}）`);
      }
      if (!mountedRef.current) return;
      setProofs([]);
      setSubmitted(false);
    } catch (err) {
      if (mountedRef.current) alert(`取消失败：${err.message || '请检查后端是否启动'}`);
    }
  };

  const handleSubmit = () => {
    if (uploading || submitted || uploadedCount === 0) return;
    setSubmitted(true);
    alert('已提交，等待发布者确认');
  };

  const submitLabel = uploading
    ? '图片上传中...'
    : submitted
      ? '已提交，等待发布者确认'
      : '我已按要求完成，提交确认';

  return (
    <div className="flex flex-col h-full bg-[#FDFBF7] text-left">
      {/* 顶部导航 */}
      <div className="grid grid-cols-3 items-center px-4 py-3.5 bg-white border-b border-gray-100 shrink-0">
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="justify-self-start text-gray-600 text-sm font-bold flex items-center gap-1 hover:text-[#D96C4A] transition-colors"
          >
            <span className="text-lg leading-none">←</span> 返回
          </button>
        ) : (
          <span />
        )}
        <h2 className="text-center text-base font-bold text-gray-800">任务确认中心</h2>
        <span />
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {/* 演示用视角切换 */}
        <div className="flex gap-1 bg-white p-1 rounded-full border border-gray-100 shadow-sm">
          <button
            type="button"
            onClick={() => setView('taker')}
            className={`flex-1 rounded-full py-2 text-xs font-medium transition-colors ${
              view === 'taker' ? 'bg-[#D96C4A] text-white shadow-sm' : 'text-gray-500 hover:bg-gray-50'
            }`}
          >
            接单者视角
          </button>
          <button
            type="button"
            onClick={() => setView('publisher')}
            className={`flex-1 rounded-full py-2 text-xs font-medium transition-colors ${
              view === 'publisher' ? 'bg-[#D96C4A] text-white shadow-sm' : 'text-gray-500 hover:bg-gray-50'
            }`}
          >
            发布者视角
          </button>
        </div>

        {/* 任务信息卡片 */}
        <section className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="bg-orange-50 text-[#D96C4A] text-xs font-medium px-2.5 py-1 rounded-lg">
              {task.type || '其他求助'}
            </span>
            {task.status && (
              <span className="bg-amber-50 text-amber-600 text-xs font-medium px-2.5 py-1 rounded-full border border-amber-100">
                {task.status}
              </span>
            )}
          </div>

          <h1 className="mt-3 text-base font-semibold text-gray-800 leading-relaxed break-words">
            {task.title}
          </h1>

          <div className="mt-3 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-gray-400">发布者</p>
              <p className="text-sm text-gray-700 mt-0.5 truncate">{task.publisher || '未知'}</p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-xs text-gray-400">悬赏报酬</p>
              <p className="text-2xl font-bold text-[#D96C4A] leading-none mt-1 break-all">
                {task.reward || '面议'}
              </p>
            </div>
          </div>
        </section>

        {view === 'taker' ? (
          <>
            {/* 上传凭证 */}
            <section className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-gray-800">上传完成凭证</h3>
                  <p className="text-xs text-gray-400 mt-1">上传完成截图，方便发布者核验</p>
                </div>
                <span className="shrink-0 text-[11px] text-gray-400 mt-0.5">
                  {uploading ? '上传中...' : `${uploadedCount}/${MAX_PROOFS} 已上传`}
                </span>
              </div>

              {proofs.length === 0 ? (
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="mt-4 w-full rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50 py-8 flex flex-col items-center justify-center gap-2 text-gray-400 transition-colors hover:border-[#D96C4A]/50 hover:bg-orange-50/40 hover:text-[#D96C4A]"
                >
                  <UploadIcon className="w-8 h-8" />
                  <span className="text-sm text-gray-500">上传截图</span>
                  <span className="text-[11px] text-gray-400">点击选择图片，最多 {MAX_PROOFS} 张</span>
                </button>
              ) : (
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {proofs.map((proof) => (
                    <div
                      key={proof.key}
                      className="relative aspect-square rounded-xl overflow-hidden bg-gray-100 border border-gray-200"
                    >
                      <ProofTile proof={proof} />
                      <button
                        type="button"
                        onClick={() => handleRemoveProof(proof)}
                        disabled={proof.status === 'uploading' || uploading}
                        aria-label={`删除 ${proof.name}`}
                        className="absolute right-1.5 top-1.5 w-5 h-5 rounded-full bg-black/55 text-white text-sm leading-none flex items-center justify-center hover:bg-black/75 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        ×
                      </button>
                    </div>
                  ))}

                  {proofs.length < MAX_PROOFS && !uploading && (
                    <button
                      type="button"
                      onClick={() => inputRef.current?.click()}
                      className="aspect-square rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 flex flex-col items-center justify-center gap-1 text-gray-400 transition-colors hover:border-[#D96C4A]/50 hover:bg-orange-50/40 hover:text-[#D96C4A]"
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
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="hidden"
                onChange={handleSelectFiles}
              />

              <p className="mt-2.5 text-[11px] text-gray-400 leading-relaxed">
                支持 jpg / png / webp，单张不超过 5MB；上传后保存到服务器，可删除后重新上传。
              </p>
            </section>

            {/* 确认 / 取消操作 */}
            {uploadedCount === 0 && !uploading && (
              <p className="text-center text-[11px] text-gray-400">请先上传至少 1 张完成截图后再提交</p>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleCancel}
                disabled={uploading || (proofs.length === 0 && !submitted)}
                className="flex-1 rounded-full py-3 text-sm font-semibold border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 active:bg-gray-100 transition-colors disabled:text-gray-300 disabled:cursor-not-allowed disabled:hover:bg-white"
              >
                {submitted ? '取消提交' : '取消并清空'}
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={uploading || submitted || uploadedCount === 0}
                className={`flex-[2] rounded-full py-3 text-sm font-bold transition-colors ${
                  submitted
                    ? 'bg-emerald-50 text-emerald-600 border border-emerald-200 cursor-default'
                    : 'bg-[#D96C4A] text-white shadow-sm hover:bg-[#c45a3b] active:bg-[#b34f33] disabled:bg-[#e6b8a8] disabled:cursor-not-allowed disabled:shadow-none'
                }`}
              >
                {submitLabel}
              </button>
            </div>
          </>
        ) : (
          /* 发布者视角：核验凭证 + 发放/拒绝 */
          <section className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-gray-800">接单者凭证</h3>
                <p className="text-xs text-gray-400 mt-1">接单者提交凭证后，可在此核验并发放报酬</p>
              </div>
              {proofs.length > 0 && (
                <span className="shrink-0 text-[11px] text-gray-400 mt-0.5">
                  {uploading ? '上传中...' : `${uploadedCount}/${proofs.length} 已上传`}
                </span>
              )}
            </div>

            {proofs.length === 0 ? (
              <div className="mt-4 rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50/70 py-8 flex flex-col items-center justify-center gap-2">
                <PlaceholderIcon className="w-9 h-9 text-gray-300" />
                <span className="text-xs text-gray-400">接单者暂未上传凭证截图</span>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-3 gap-2">
                {proofs.map((proof) => (
                  <div
                    key={proof.key}
                    className="relative aspect-square rounded-xl overflow-hidden bg-gray-100 border border-gray-200"
                  >
                    <ProofTile proof={proof} />
                  </div>
                ))}
              </div>
            )}

            <div className="mt-4 pt-4 border-t border-gray-100 space-y-2.5">
              <button
                type="button"
                onClick={() => alert('已确认无误，报酬已发放')}
                className="w-full rounded-full bg-emerald-500 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-emerald-600 active:bg-emerald-700"
              >
                确认无误，发放报酬
              </button>
              <button
                type="button"
                onClick={() => alert('已拒绝并提交申诉')}
                className="w-full rounded-full border border-gray-200 bg-white py-3 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-50 active:bg-gray-100"
              >
                拒绝并申诉
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
