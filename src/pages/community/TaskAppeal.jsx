import { useEffect, useRef, useState } from 'react';

const API_BASE = 'http://localhost:3000';
const MAX_IMAGES = 3;
const MAX_SIZE = 5 * 1024 * 1024;
const IMAGE_EXT_RE = /\.(jpe?g|png|webp)$/i;

function formatDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

async function postReasonForm(url, userId, reason, files) {
  const formData = new FormData();
  formData.append('userId', String(userId));
  formData.append('reason', reason);
  files.forEach((file) => formData.append('image', file));
  const res = await fetch(url, { method: 'POST', body: formData });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) throw new Error(json.message || `请求失败（${res.status}）`);
  return json.data ?? null;
}

function ReasonDialog({
  title,
  hint,
  placeholder,
  submitLabel,
  submitClass,
  submitFn,
  onSuccess,
  onClose,
}) {
  const [reason, setReason] = useState('');
  const [images, setImages] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);
  const nextIdRef = useRef(1);
  const urlsRef = useRef([]);

  useEffect(
    () => () => {
      urlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      urlsRef.current = [];
    },
    []
  );

  const handlePickFiles = (e) => {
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
      const url = URL.createObjectURL(file);
      urlsRef.current.push(url);
      return { id: nextIdRef.current++, file, url };
    });
    setImages((list) => [...list, ...additions]);
  };

  const handleRemoveImage = (id) => {
    const target = images.find((img) => img.id === id);
    if (target) {
      URL.revokeObjectURL(target.url);
      urlsRef.current = urlsRef.current.filter((url) => url !== target.url);
    }
    setImages((list) => list.filter((img) => img.id !== id));
  };

  const handleSubmit = async () => {
    const text = reason.trim();
    if (!text) {
      setError(title === '发起申诉' ? '请填写申诉说明' : '请填写拒绝理由');
      return;
    }
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const updated = await submitFn(text, images.map((img) => img.file));
      onSuccess(updated);
    } catch (err) {
      setError(err.message || '提交失败，请检查后端是否启动');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
      onClick={busy ? undefined : onClose}
    >
      <div
        className="w-full max-w-[360px] max-h-[82vh] overflow-y-auto bg-white rounded-2xl p-4 shadow-xl space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-bold text-gray-800">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="关闭"
            className="w-8 h-8 rounded-full bg-gray-100 text-gray-500 text-lg leading-none flex items-center justify-center hover:bg-gray-200 transition-colors disabled:opacity-50"
          >
            ×
          </button>
        </div>

        <p className="text-xs text-gray-400 leading-relaxed">{hint}</p>

        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={4}
          placeholder={placeholder}
          disabled={busy}
          className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 placeholder:text-gray-300 leading-6 outline-none resize-none focus:border-[#D96C4A] focus:ring-2 focus:ring-[#D96C4A]/10 transition-colors disabled:opacity-60"
        />

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs text-gray-500">图片（选填，最多 {MAX_IMAGES} 张）</span>
            {images.length > 0 && (
              <span className="text-[11px] text-gray-400">
                {images.length}/{MAX_IMAGES}
              </span>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {images.map((img) => (
              <div
                key={img.id}
                className="relative aspect-square rounded-xl overflow-hidden bg-gray-100 border border-gray-200"
              >
                <img src={img.url} alt={img.file.name} className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => handleRemoveImage(img.id)}
                  disabled={busy}
                  aria-label={`删除 ${img.file.name}`}
                  className="absolute right-1.5 top-1.5 w-5 h-5 rounded-full bg-black/55 text-white text-sm leading-none flex items-center justify-center hover:bg-black/75 transition-colors disabled:opacity-40"
                >
                  ×
                </button>
              </div>
            ))}
            {images.length < MAX_IMAGES && (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={busy}
                className="aspect-square rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 flex flex-col items-center justify-center gap-1 text-gray-400 transition-colors hover:border-[#D96C4A]/50 hover:bg-orange-50/40 hover:text-[#D96C4A] disabled:opacity-50"
              >
                <span className="text-xl leading-none">+</span>
                <span className="text-[10px]">添加图片</span>
              </button>
            )}
          </div>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={handlePickFiles}
          />
        </div>

        {error && <p className="text-xs text-red-500 break-words">{error}</p>}

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="flex-1 h-11 rounded-full border border-gray-200 bg-white text-sm font-semibold text-gray-600 hover:bg-gray-50 active:bg-gray-100 transition-colors disabled:opacity-50"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={busy || !reason.trim()}
            className={`flex-[2] h-11 rounded-full text-sm font-bold text-white shadow-sm transition-colors disabled:bg-gray-200 disabled:text-gray-400 disabled:shadow-none ${submitClass}`}
          >
            {busy ? '提交中...' : submitLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function RejectDialog({ task, currentUserId, onClose, onSuccess }) {
  return (
    <ReasonDialog
      title="拒绝并申诉"
      hint="请填写拒绝理由，可附图片说明；接单者会看到拒绝原因，并可发起一次申诉。"
      placeholder="例如：完成凭证与任务要求不符，请补充说明"
      submitLabel="提交拒绝"
      submitClass="bg-red-500 hover:bg-red-600 active:bg-red-700"
      submitFn={(reason, files) =>
        postReasonForm(`${API_BASE}/api/tasks/${task.id}/reject`, currentUserId, reason, files)
      }
      onSuccess={onSuccess}
      onClose={onClose}
    />
  );
}

export function AppealDialog({ task, currentUserId, onClose, onSuccess }) {
  return (
    <ReasonDialog
      title="发起申诉"
      hint="请填写申诉说明，可附图片说明；每个任务仅可申诉一次，由发布者处理后给出最终结果。"
      placeholder="例如：凭证已按要求上传，任务实际已完成，请重新核验"
      submitLabel="提交申诉"
      submitClass="bg-[#D96C4A] hover:bg-[#c45a3b] active:bg-[#b34f33]"
      submitFn={(reason, files) =>
        postReasonForm(`${API_BASE}/api/tasks/${task.id}/appeal`, currentUserId, reason, files)
      }
      onSuccess={onSuccess}
      onClose={onClose}
    />
  );
}

function ImageGrid({ images, altPrefix }) {
  if (!images.length) return null;
  return (
    <div className="mt-3 grid grid-cols-3 gap-2">
      {images.map((img, index) => (
        <div
          key={`${img}-${index}`}
          className="aspect-square rounded-xl overflow-hidden bg-gray-50 border border-gray-100"
        >
          <img
            src={img.startsWith('/uploads/') ? `${API_BASE}${img}` : img}
            alt={`${altPrefix} ${index + 1}`}
            className="w-full h-full object-cover"
          />
        </div>
      ))}
    </div>
  );
}

export default function TaskAppealPanel({ task, currentUserId, onTaskUpdate }) {
  const [showAppeal, setShowAppeal] = useState(false);
  const [note, setNote] = useState('');
  const [resolving, setResolving] = useState('');
  const [resolveError, setResolveError] = useState('');

  if (!task) return null;

  const status = task.status || '待接单';
  const confirmStatus = task.confirm_status || (status === '已完成' ? '已确认' : '待确认');
  const rejectImages = Array.isArray(task.reject_images) ? task.reject_images.filter(Boolean) : [];
  const appealImages = Array.isArray(task.appeal_images) ? task.appeal_images.filter(Boolean) : [];

  const hasReject =
    Boolean(task.reject_reason) ||
    rejectImages.length > 0 ||
    status === '已拒绝' ||
    status === '申诉中' ||
    confirmStatus === '维持拒绝';
  const hasAppeal = Boolean(task.appeal_reason) || appealImages.length > 0;

  const isPublisher = Boolean(currentUserId) && Number(task.publisher_id) === Number(currentUserId);
  const isTaker =
    Boolean(currentUserId) && task.taker_id != null && Number(task.taker_id) === Number(currentUserId);
  const canAppeal = isTaker && !hasAppeal && status === '已拒绝' && confirmStatus === '已拒绝';
  const canResolve = isPublisher && status === '申诉中' && confirmStatus === '申诉中';

  const handleResolve = async (action) => {
    if (resolving) return;
    setResolving(action);
    setResolveError('');
    try {
      const res = await fetch(`${API_BASE}/api/tasks/${task.id}/appeal/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUserId, action, note: note.trim() }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.message || `请求失败（${res.status}）`);
      setNote('');
      onTaskUpdate?.(json.data);
    } catch (err) {
      setResolveError(err.message || '处理失败，请检查后端是否启动');
    } finally {
      setResolving('');
    }
  };

  if (!hasReject && !hasAppeal && !canAppeal && !canResolve) return null;

  return (
    <>
      {hasReject && (
        <section className="bg-white p-4 rounded-2xl shadow-sm border border-red-100">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-gray-800">拒绝记录</h2>
            {task.rejected_at && (
              <span className="text-[11px] text-gray-400">{formatDateTime(task.rejected_at)}</span>
            )}
          </div>
          <p className="mt-2 text-sm text-gray-600 leading-6 whitespace-pre-wrap break-words">
            {task.reject_reason || '发布者未填写拒绝理由'}
          </p>
          <ImageGrid images={rejectImages} altPrefix="拒绝说明图片" />
        </section>
      )}

      {hasAppeal && (
        <section className="bg-white p-4 rounded-2xl shadow-sm border border-orange-100">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-gray-800">申诉记录</h2>
            {task.appealed_at && (
              <span className="text-[11px] text-gray-400">{formatDateTime(task.appealed_at)}</span>
            )}
          </div>
          <p className="mt-2 text-sm text-gray-600 leading-6 whitespace-pre-wrap break-words">
            {task.appeal_reason || '接单者未填写申诉说明'}
          </p>
          <ImageGrid images={appealImages} altPrefix="申诉说明图片" />

          {task.appeal_result ? (
            <div className="mt-3 pt-3 border-t border-gray-100 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-gray-400">处理结果</span>
                <span
                  className={`text-xs font-bold px-2 py-1 rounded-full ${
                    task.appeal_result === '重新确认'
                      ? 'bg-emerald-50 text-emerald-600'
                      : 'bg-red-50 text-red-600'
                  }`}
                >
                  {task.appeal_result === '重新确认' ? '重新确认完成' : '维持拒绝'}
                </span>
              </div>
              {task.appeal_resolve_note && (
                <p className="text-xs text-gray-500 leading-relaxed break-words">
                  说明：{task.appeal_resolve_note}
                </p>
              )}
              {task.appeal_resolved_at && (
                <p className="text-[11px] text-gray-400 text-right">
                  {formatDateTime(task.appeal_resolved_at)}
                </p>
              )}
            </div>
          ) : (
            status === '申诉中' && (
              <p className="mt-3 text-xs text-orange-500">申诉处理中，等待发布者处理</p>
            )
          )}
        </section>
      )}

      {canAppeal && (
        <section className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
          <p className="text-xs text-gray-500 leading-relaxed">
            对拒绝结果有异议？可填写申诉说明并发起一次申诉，由发布者处理。
          </p>
          <button
            type="button"
            onClick={() => setShowAppeal(true)}
            className="mt-3 w-full h-12 rounded-full bg-[#D96C4A] text-sm font-bold text-white shadow-sm hover:bg-[#c45a3b] active:bg-[#b34f33] transition-colors"
          >
            发起申诉
          </button>
        </section>
      )}

      {canResolve && (
        <section className="bg-white p-4 rounded-2xl shadow-sm border border-orange-100 space-y-3">
          <div>
            <h2 className="text-sm font-bold text-gray-800">处理申诉</h2>
            <p className="text-xs text-gray-400 mt-1">查看接单者申诉后，可维持拒绝或重新确认完成</p>
          </div>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            placeholder="处理说明（选填）"
            disabled={Boolean(resolving)}
            className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 placeholder:text-gray-300 leading-6 outline-none resize-none focus:border-[#D96C4A] focus:ring-2 focus:ring-[#D96C4A]/10 transition-colors disabled:opacity-60"
          />
          {resolveError && <p className="text-xs text-red-500 break-words">{resolveError}</p>}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleResolve('维持拒绝')}
              disabled={Boolean(resolving)}
              className="flex-1 h-12 rounded-full border border-red-200 bg-white text-sm font-semibold text-red-500 hover:bg-red-50 active:bg-red-100 transition-colors disabled:opacity-50"
            >
              {resolving === '维持拒绝' ? '处理中...' : '维持拒绝'}
            </button>
            <button
              type="button"
              onClick={() => handleResolve('重新确认')}
              disabled={Boolean(resolving)}
              className="flex-[1.4] h-12 rounded-full bg-emerald-500 text-sm font-bold text-white shadow-sm hover:bg-emerald-600 active:bg-emerald-700 transition-colors disabled:opacity-60"
            >
              {resolving === '重新确认' ? '处理中...' : '重新确认完成'}
            </button>
          </div>
        </section>
      )}

      {showAppeal && (
        <AppealDialog
          task={task}
          currentUserId={currentUserId}
          onClose={() => setShowAppeal(false)}
          onSuccess={(updated) => {
            setShowAppeal(false);
            onTaskUpdate?.(updated);
          }}
        />
      )}
    </>
  );
}
