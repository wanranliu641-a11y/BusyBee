// server/index.js
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const store = require('./store');
const upload = require('./middleware/upload');

const app = express();
app.use(cors());
app.use(express.json());

// 静态托管上传的图片
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 任务分类统一枚举：代取快递 / 拼车拼单 / 问卷/实验 / 其他求助
// 兼容历史数据/旧前端使用的短分类值
const LEGACY_TASK_TYPE_MAP = {
  '代取': '代取快递',
  '拼车': '拼车拼单',
  '问卷': '问卷/实验',
  '其他': '其他求助',
};

function normalizeTaskType(type) {
  const value = typeof type === 'string' ? type.trim() : '';
  return LEGACY_TASK_TYPE_MAP[value] || value;
}

// 任务过期判定：deadline 为空视为不过期；仅「待接单 / 进行中」参与过期判断，
// 已完成 / 已拒绝 / 申诉中保持原状态；过期只动态计算，不写回存储，重启后行为一致
function isTaskExpired(task) {
  if (!task || !task.deadline) return false;
  if (task.status !== '待接单' && task.status !== '进行中') return false;
  const time = new Date(task.deadline).getTime();
  return !Number.isNaN(time) && time < Date.now();
}

// 统一任务返回结构：补齐图片字段与确认/申诉字段，兼容旧数据
function normalizeTask(task) {
  if (!task) return task;
  const images = Array.isArray(task.images)
    ? task.images
    : (task.image || task.img ? [task.image || task.img] : []);
  const confirmImages = Array.isArray(task.confirm_images)
    ? task.confirm_images
    : (task.confirm_image ? [task.confirm_image] : []);
  const defaultConfirmStatus = task.status === '已完成' ? '已确认' : '待确认';
  return {
    ...task,
    status: isTaskExpired(task) ? '已过期' : task.status,
    deadline: task.deadline || null,
    images,
    confirm_images: confirmImages,
    confirm_status: task.confirm_status || defaultConfirmStatus,
    reject_reason: task.reject_reason || '',
    reject_images: Array.isArray(task.reject_images) ? task.reject_images : [],
    rejected_at: task.rejected_at || null,
    appeal_reason: task.appeal_reason || '',
    appeal_images: Array.isArray(task.appeal_images) ? task.appeal_images : [],
    appealed_at: task.appealed_at || null,
    appeal_result: task.appeal_result || null,
    appeal_resolve_note: task.appeal_resolve_note || '',
    appeal_resolved_at: task.appeal_resolved_at || null,
  };
}

// 统一私聊消息结构：历史消息缺少 is_read 时按已读处理，新消息显式写 false
function normalizeChat(chat) {
  if (!chat) return chat;
  return {
    ...chat,
    is_read: chat.is_read === undefined ? true : Boolean(chat.is_read),
    read_at: chat.read_at || null,
  };
}

function isChatUnread(chat) {
  return chat.is_read === false;
}

// 统计某用户在各任务下的未读私聊数量：{ [taskId]: count }
function buildUnreadMap(chats, userId) {
  const map = {};
  if (!userId) return map;
  (Array.isArray(chats) ? chats : []).forEach((chat) => {
    if (
      Number(chat.receiver_id) === Number(userId) &&
      isChatUnread(chat) &&
      chat.task_id != null
    ) {
      const key = String(chat.task_id);
      map[key] = (map[key] || 0) + 1;
    }
  });
  return map;
}

function attachUnread(task, unreadMap) {
  const normalized = normalizeTask(task);
  const count = unreadMap && task ? Number(unreadMap[String(task.id)]) || 0 : 0;
  return { ...normalized, unread_count: count };
}

// 合并 multer 上传图片与 body.images 传入的图片路径
function collectUploadedImagePaths(files, bodyImages) {
  const fromFiles = (Array.isArray(files) ? files : []).map((file) => `/uploads/${file.filename}`);
  let fromBody = [];
  if (Array.isArray(bodyImages)) {
    fromBody = bodyImages;
  } else if (typeof bodyImages === 'string' && bodyImages.trim()) {
    try {
      const parsed = JSON.parse(bodyImages);
      if (Array.isArray(parsed)) fromBody = parsed;
    } catch {
      fromBody = [];
    }
  }
  return [
    ...fromFiles,
    ...fromBody.filter((p) => typeof p === 'string' && p.startsWith('/uploads/')),
  ];
}

// 删除已上传的确认图片
function removeUploadFile(imagePath) {
  if (typeof imagePath !== 'string' || !imagePath.startsWith('/uploads/')) return;
  const fileName = path.basename(imagePath);
  if (!fileName || fileName !== imagePath.slice('/uploads/'.length)) return;
  fs.unlink(path.join(__dirname, 'uploads', fileName), () => {});
}

// 任务私聊权限
function getTaskChatAccess(task, userId) {
  const publisherId = Number(task.publisher_id);
  const takerId = task.taker_id != null ? Number(task.taker_id) : null;
  const isTaken = takerId != null && takerId > 0;
  const isParticipant = userId === publisherId || (takerId != null && userId === takerId);
  return { isTaken, isParticipant, publisherId, takerId };
}

// ==========================================
// 0. 登录
// ==========================================
app.post('/api/login', (req, res) => {
  const { student_id, password } = req.body;
  if (!student_id || !password) {
    return res.status(400).json({ message: '学号和密码不能为空' });
  }

  const users = store.getTable('users');
  const user = users.find(
    (u) => String(u.student_id) === String(student_id) && u.password === password
  );
  if (!user) {
    return res.status(401).json({ message: '学号或密码错误' });
  }

  res.json({
    success: true,
    user: {
      id: user.id,
      nickname: user.nickname,
      dorm: user.dorm,
      credit_score: user.credit_score,
    },
  });
});

// ==========================================
// 1. 获取用户信息
// ==========================================
app.get('/api/user/info', (req, res) => {
  const userId = Number(req.query.userId || 1);
  const user = store.getTable('users').find((u) => u.id === userId);
  if (!user) return res.json(null);

  const { password, ...safeUser } = user;
  res.json(safeUser);
});

// ==========================================
// 2. 修改用户信息
// ==========================================
app.put('/api/user/info', (req, res) => {
  const { nickname, userId } = req.body;
  if (!nickname) return res.status(400).json({ message: '昵称不能为空' });

  const uid = Number(userId || 1);
  store.updateTable('users', (users) =>
    users.map((u) => (u.id === uid ? { ...u, nickname } : u))
  );
  res.json({ success: true, message: '修改成功' });
});

// ==========================================
// 3. 广场列表接口（支持搜索 + 分类过滤）
// ==========================================
app.get('/api/plaza', (req, res) => {
  const { category, keyword } = req.query;
  const { assets, users, posts } = store.readData();

  const assetMap = new Map(assets.map((a) => [a.id, a]));
  const userMap = new Map(users.map((u) => [u.id, u]));
  const kw = keyword ? String(keyword).toLowerCase() : '';

  const results = [...posts]
    .sort((a, b) => b.id - a.id)
    .map((post) => {
      const asset = assetMap.get(post.asset_id);
      const owner = userMap.get(post.user_id);
      if (!asset || !owner || asset.status !== '已发布') return null;
      if (category && category !== '全部' && asset.category !== category) return null;
      if (kw && !String(asset.title).toLowerCase().includes(kw)) return null;

      return {
        post_id: post.id,
        asset_id: asset.id,
        user_id: post.user_id,
        owner_name: owner.nickname,
        owner_dorm: owner.dorm,
        owner_credit: owner.credit_score,
        title: asset.title,
        price: asset.price,
        condition: asset.item_condition,
        img: asset.img,
        category: asset.category,
        description: asset.description || '',
        location: owner.dorm,
      };
    })
    .filter(Boolean);

  res.json(results);
});

// ==========================================
// 4. 录入物品（选去向 + 图片上传 + userId + description）
// ==========================================
app.post('/api/assets', upload.single('image'), (req, res) => {
  const { title, price, category, item_condition, publishOption, userId, description } = req.body;
  const uid = Number(userId || 1);

  if (!title || !price) {
    return res.status(400).json({ success: false, message: '名称和价格不能为空' });
  }

  const status = publishOption || '闲置';
  const img = req.file ? `/uploads/${req.file.filename}` : (req.body.img || '📦');

  const data = store.readData();
  const assetId = store.nextId(data.assets);

  data.assets.push({
    id: assetId,
    user_id: uid,
    title,
    price,
    category: category ?? null,
    item_condition: item_condition ?? null,
    description: description || '',
    status,
    img,
  });

  if (status === '已发布') {
    data.posts.push({
      id: store.nextId(data.posts),
      asset_id: assetId,
      user_id: uid,
    });
  }

  store.writeData(data);
  res.json({ success: true, id: assetId, img });
});

// ==========================================
// 5. 获取我的资产列表
// ==========================================
app.get('/api/assets', (req, res) => {
  const userId = Number(req.query.userId || 1);
  const results = store
    .getTable('assets')
    .filter((asset) => Number(asset.user_id) === userId)
    .sort((a, b) => b.id - a.id);
  res.json(results);
});

// ==========================================
// 6. 修改资产状态
// ==========================================
app.put('/api/assets/:id', (req, res) => {
  const { status } = req.body;
  const assetId = Number(req.params.id);

  const data = store.readData();
  const asset = data.assets.find((a) => a.id === assetId);
  if (asset) asset.status = status;

  if (status === '已发布' && !data.posts.some((p) => p.asset_id === assetId)) {
    data.posts.push({
      id: store.nextId(data.posts),
      asset_id: assetId,
      user_id: asset?.user_id || 1,
    });
  }

  store.writeData(data);
  res.json({ success: true });
});

// ==========================================
// 7. 删除资产
// ==========================================
app.delete('/api/assets/:id', (req, res) => {
  const assetId = Number(req.params.id);

  const data = store.readData();
  data.posts = data.posts.filter((p) => p.asset_id !== assetId);
  data.assets = data.assets.filter((a) => a.id !== assetId);
  store.writeData(data);

  res.json({ success: true });
});

// ==========================================
// 8. 获取“我的记录”
// ==========================================
app.get('/api/my/records', (req, res) => {
  const userId = Number(req.query.userId || 1);
  const data = store.readData();
  const tasks = data.tasks;
  const unreadMap = buildUnreadMap(data.chats, userId);

  const published = tasks
    .filter((t) => Number(t.publisher_id) === userId)
    .sort((a, b) => b.id - a.id);
  const taken = tasks
    .filter((t) => t.taker_id != null && Number(t.taker_id) === userId)
    .sort((a, b) => b.id - a.id);

  res.json({
    published: published.map((t) => attachUnread(t, unreadMap)),
    taken: taken.map((t) => attachUnread(t, unreadMap)),
  });
});

// ==========================================
// 9. 社区任务接口
// ==========================================
app.get('/api/tasks', (req, res) => {
  const { type } = req.query;
  const userId = Number(req.query.userId || req.query.viewerId || 0);
  const data = store.readData();
  const tasks = data.tasks;
  const unreadMap = buildUnreadMap(data.chats, userId);
  const requestedType = normalizeTaskType(type);
  // 大厅列表默认不展示已过期任务；我的记录 / 详情仍会返回并标记「已过期」
  const results = (
    requestedType && requestedType !== '全部'
      ? tasks.filter((t) => normalizeTaskType(t.type) === requestedType)
      : tasks
  ).filter((t) => !isTaskExpired(t));
  res.json({ code: 200, data: results.map((t) => attachUnread(t, unreadMap)) });
});

app.get('/api/tasks/:id', (req, res) => {
  const taskId = Number(req.params.id);
  const userId = Number(req.query.userId || req.query.viewerId || 0);
  const data = store.readData();
  const task = data.tasks.find((t) => t.id === taskId);
  if (!task) return res.status(404).json({ message: '任务不存在' });
  const unreadMap = buildUnreadMap(data.chats, userId);
  res.json({ code: 200, data: attachUnread(task, unreadMap) });
});

app.post('/api/tasks', upload.array('image', 9), (req, res) => {
  const { type, title, description, reward, publisher, publisher_id } = req.body || {};
  const files = Array.isArray(req.files) ? req.files : [];
  if (!type || !title) {
    files.forEach((file) => removeUploadFile(`/uploads/${file.filename}`));
    return res.status(400).json({ message: '类型和标题不能为空' });
  }

  // 截止时间：选填，ISO 时间字符串；不填表示不过期
  let deadline = null;
  if (req.body.deadline) {
    const deadlineDate = new Date(req.body.deadline);
    if (Number.isNaN(deadlineDate.getTime())) {
      files.forEach((file) => removeUploadFile(`/uploads/${file.filename}`));
      return res.status(400).json({ message: '截止时间格式不正确' });
    }
    deadline = deadlineDate.toISOString();
  }

  const normalizedType = normalizeTaskType(type);
  const images = files.map((file) => `/uploads/${file.filename}`);

  const data = store.readData();
  data.tasks.push({
    id: store.nextId(data.tasks),
    type: normalizedType,
    title,
    description: description || '',
    reward: reward || '',
    publisher: publisher || '6号楼-666',
    publisher_id: Number(publisher_id || 1),
    status: '待接单',
    role: 'publisher',
    taker_id: null,
    images,
    confirm_images: [],
    deadline,
    createdAt: new Date().toISOString(),
  });
  store.writeData(data);

  res.json({ code: 200, message: '发布成功' });
});

app.put('/api/tasks/:id/take', (req, res) => {
  const { taker_id } = req.body || {};
  const taskId = Number(req.params.id);

  const data = store.readData();
  const task = data.tasks.find((t) => t.id === taskId);
  if (!task) return res.status(404).json({ success: false, message: '任务不存在' });
  if (isTaskExpired(task)) {
    return res.status(400).json({ success: false, message: '任务已过期，不能接单' });
  }
  if (task.status !== '待接单' || (task.taker_id != null && Number(task.taker_id) > 0)) {
    return res.status(400).json({ success: false, message: '任务已被接单或当前状态不可接单' });
  }

  task.role = 'taker';
  task.status = '进行中';
  task.taker_id = Number(taker_id || 1);
  store.writeData(data);

  res.json({ success: true });
});

// 发布者删除自己的任务：进行中 / 申诉中不可删除；删除时清理关联私聊与上传图片
app.delete('/api/tasks/:id', (req, res) => {
  const taskId = Number(req.params.id);
  const uid = Number(req.body?.userId || req.query.userId || 0);

  const data = store.readData();
  const task = data.tasks.find((t) => t.id === taskId);
  if (!task) return res.status(404).json({ success: false, message: '任务不存在' });
  if (!uid || Number(task.publisher_id) !== uid) {
    return res.status(403).json({ success: false, message: '仅任务发布者可删除该任务' });
  }

  const effectiveStatus = isTaskExpired(task) ? '已过期' : task.status;
  if (effectiveStatus === '进行中' || effectiveStatus === '申诉中') {
    return res.status(400).json({ success: false, message: '进行中或申诉中的任务不能删除' });
  }

  // 清理该任务的全部私聊（含未读），避免孤儿数据
  data.chats = data.chats.filter((c) => Number(c.task_id) !== taskId);
  data.tasks = data.tasks.filter((t) => t.id !== taskId);
  store.writeData(data);

  // 清理该任务的上传图片文件
  const images = [
    ...(Array.isArray(task.images) ? task.images : []),
    ...(Array.isArray(task.confirm_images) ? task.confirm_images : []),
    ...(Array.isArray(task.reject_images) ? task.reject_images : []),
    ...(Array.isArray(task.appeal_images) ? task.appeal_images : []),
  ];
  images.forEach(removeUploadFile);

  res.json({ success: true, message: '删除成功' });
});

// 接单者取消接单：任务恢复待接单，清空本次接单的完成凭证；历史私聊保留，
// 取消后原接单者不再是参与者，按现有权限逻辑自动失去私聊入口
app.post('/api/tasks/:id/cancel-accept', (req, res) => {
  const taskId = Number(req.params.id);
  const uid = Number(req.body?.userId || 0);

  const data = store.readData();
  const task = data.tasks.find((t) => t.id === taskId);
  if (!task) return res.status(404).json({ success: false, message: '任务不存在' });
  if (task.taker_id == null || Number(task.taker_id) <= 0) {
    return res.status(400).json({ success: false, message: '任务尚未被接单，无需取消' });
  }
  if (!uid || Number(task.taker_id) !== uid) {
    return res.status(403).json({ success: false, message: '仅接单者可取消接单' });
  }
  if (isTaskExpired(task)) {
    return res.status(400).json({ success: false, message: '任务已过期，不能取消接单' });
  }
  if (task.status === '已完成') {
    return res.status(400).json({ success: false, message: '任务已完成，不能取消接单' });
  }
  if (task.status === '已拒绝') {
    return res.status(400).json({ success: false, message: '任务已被拒绝，不能取消接单' });
  }
  if (task.status === '申诉中') {
    return res.status(400).json({ success: false, message: '申诉处理中，不能取消接单' });
  }
  if (task.status !== '进行中') {
    return res.status(400).json({ success: false, message: '当前任务状态不可取消接单' });
  }

  const confirmImages = Array.isArray(task.confirm_images) ? task.confirm_images : [];
  Object.assign(task, {
    taker_id: null,
    status: '待接单',
    role: 'publisher',
    confirm_status: '待确认',
    confirm_images: [],
  });
  store.writeData(data);
  confirmImages.forEach(removeUploadFile);

  res.json({ success: true, message: '已取消接单', data: normalizeTask(task) });
});

app.post('/api/tasks/:id/confirm-images', upload.array('image', 9), (req, res) => {
  const taskId = Number(req.params.id);
  const files = Array.isArray(req.files) ? req.files : [];
  if (!files.length) {
    return res.status(400).json({ success: false, message: '请选择要上传的图片' });
  }

  const data = store.readData();
  const task = data.tasks.find((t) => t.id === taskId);
  if (!task) {
    files.forEach((file) => removeUploadFile(`/uploads/${file.filename}`));
    return res.status(404).json({ success: false, message: '任务不存在' });
  }
  if (isTaskExpired(task)) {
    files.forEach((file) => removeUploadFile(`/uploads/${file.filename}`));
    return res.status(400).json({ success: false, message: '任务已过期，不能上传完成凭证' });
  }

  const existing = Array.isArray(task.confirm_images) ? task.confirm_images : [];
  const added = files.map((file) => `/uploads/${file.filename}`);
  task.confirm_images = [...existing, ...added];
  store.writeData(data);

  res.json({ success: true, images: added, confirm_images: task.confirm_images });
});

app.delete('/api/tasks/:id/confirm-images', (req, res) => {
  const taskId = Number(req.params.id);
  const { image } = req.body || {};
  if (!image) return res.status(400).json({ success: false, message: '图片路径不能为空' });

  const data = store.readData();
  const task = data.tasks.find((t) => t.id === taskId);
  if (!task) return res.status(404).json({ success: false, message: '任务不存在' });
  if (isTaskExpired(task)) {
    return res.status(400).json({ success: false, message: '任务已过期，不能修改完成凭证' });
  }

  const existing = Array.isArray(task.confirm_images) ? task.confirm_images : [];
  const existed = existing.includes(image);
  task.confirm_images = existing.filter((img) => img !== image);
  store.writeData(data);

  if (existed) removeUploadFile(image);
  res.json({ success: true, confirm_images: task.confirm_images });
});

// ==========================================
// 9.1 确认流程：发布者拒绝凭证 / 接单者申诉 / 发布者处理申诉
// ==========================================
app.post('/api/tasks/:id/reject', upload.array('image', 9), (req, res) => {
  const taskId = Number(req.params.id);
  const files = Array.isArray(req.files) ? req.files : [];
  const cleanupFiles = () => files.forEach((file) => removeUploadFile(`/uploads/${file.filename}`));
  const { userId, reason } = req.body || {};
  const uid = Number(userId || 0);
  const text = String(reason ?? '').trim();

  const data = store.readData();
  const task = data.tasks.find((t) => t.id === taskId);
  if (!task) {
    cleanupFiles();
    return res.status(404).json({ success: false, message: '任务不存在' });
  }
  if (!uid || Number(task.publisher_id) !== uid) {
    cleanupFiles();
    return res.status(403).json({ success: false, message: '仅任务发布者可拒绝完成凭证' });
  }
  if (isTaskExpired(task)) {
    cleanupFiles();
    return res.status(400).json({ success: false, message: '任务已过期，不能拒绝完成凭证' });
  }
  if (task.taker_id == null || Number(task.taker_id) <= 0) {
    cleanupFiles();
    return res.status(400).json({ success: false, message: '任务尚未被接单，不能拒绝' });
  }
  if (!text) {
    cleanupFiles();
    return res.status(400).json({ success: false, message: '请填写拒绝理由' });
  }
  if (task.status === '已拒绝' || task.confirm_status === '维持拒绝') {
    cleanupFiles();
    return res.status(400).json({ success: false, message: '该任务已拒绝，不能重复拒绝' });
  }
  if (task.status === '申诉中') {
    cleanupFiles();
    return res.status(400).json({ success: false, message: '申诉处理中，不能重复拒绝' });
  }
  if (task.status !== '进行中') {
    cleanupFiles();
    return res.status(400).json({ success: false, message: '当前任务状态不可拒绝' });
  }

  Object.assign(task, {
    confirm_status: '已拒绝',
    status: '已拒绝',
    reject_reason: text,
    reject_images: collectUploadedImagePaths(files, req.body.images),
    rejected_at: new Date().toISOString(),
    appeal_reason: '',
    appeal_images: [],
    appealed_at: null,
    appeal_result: null,
    appeal_resolve_note: '',
    appeal_resolved_at: null,
  });
  store.writeData(data);

  res.json({ success: true, message: '已拒绝该凭证', data: normalizeTask(task) });
});

app.post('/api/tasks/:id/appeal', upload.array('image', 9), (req, res) => {
  const taskId = Number(req.params.id);
  const files = Array.isArray(req.files) ? req.files : [];
  const cleanupFiles = () => files.forEach((file) => removeUploadFile(`/uploads/${file.filename}`));
  const { userId, reason } = req.body || {};
  const uid = Number(userId || 0);
  const text = String(reason ?? '').trim();

  const data = store.readData();
  const task = data.tasks.find((t) => t.id === taskId);
  if (!task) {
    cleanupFiles();
    return res.status(404).json({ success: false, message: '任务不存在' });
  }
  if (!uid || task.taker_id == null || Number(task.taker_id) !== uid) {
    cleanupFiles();
    return res.status(403).json({ success: false, message: '仅任务接单者可发起申诉' });
  }
  if (isTaskExpired(task)) {
    cleanupFiles();
    return res.status(400).json({ success: false, message: '任务已过期，不能发起申诉' });
  }
  if (task.appeal_reason || task.appeal_result || task.status === '申诉中') {
    cleanupFiles();
    return res.status(400).json({ success: false, message: '该任务已申诉过，不能重复申诉' });
  }
  if (task.status !== '已拒绝' || (task.confirm_status && task.confirm_status !== '已拒绝')) {
    cleanupFiles();
    return res.status(400).json({ success: false, message: '当前任务状态不可申诉' });
  }
  if (!text) {
    cleanupFiles();
    return res.status(400).json({ success: false, message: '请填写申诉说明' });
  }

  Object.assign(task, {
    confirm_status: '申诉中',
    status: '申诉中',
    appeal_reason: text,
    appeal_images: collectUploadedImagePaths(files, req.body.images),
    appealed_at: new Date().toISOString(),
    appeal_result: null,
    appeal_resolve_note: '',
    appeal_resolved_at: null,
  });
  store.writeData(data);

  res.json({ success: true, message: '申诉已提交', data: normalizeTask(task) });
});

app.post('/api/tasks/:id/appeal/resolve', (req, res) => {
  const taskId = Number(req.params.id);
  const { userId, action, note } = req.body || {};
  const uid = Number(userId || 0);

  if (action !== '维持拒绝' && action !== '重新确认') {
    return res.status(400).json({ success: false, message: '无效的处理动作' });
  }

  const data = store.readData();
  const task = data.tasks.find((t) => t.id === taskId);
  if (!task) return res.status(404).json({ success: false, message: '任务不存在' });
  if (!uid || Number(task.publisher_id) !== uid) {
    return res.status(403).json({ success: false, message: '仅任务发布者可处理申诉' });
  }
  if (isTaskExpired(task)) {
    return res.status(400).json({ success: false, message: '任务已过期，不能处理申诉' });
  }
  if (task.status !== '申诉中' || task.confirm_status !== '申诉中') {
    return res.status(400).json({ success: false, message: '当前没有待处理的申诉' });
  }

  const now = new Date().toISOString();
  if (action === '维持拒绝') {
    Object.assign(task, {
      confirm_status: '维持拒绝',
      status: '已拒绝',
      appeal_result: '维持拒绝',
    });
  } else {
    Object.assign(task, {
      confirm_status: '已确认',
      status: '已完成',
      appeal_result: '重新确认',
    });
  }
  task.appeal_resolve_note = String(note ?? '').trim();
  task.appeal_resolved_at = now;
  store.writeData(data);

  res.json({
    success: true,
    message: action === '维持拒绝' ? '已维持拒绝' : '已重新确认完成',
    data: normalizeTask(task),
  });
});

app.get('/api/tasks/:id/chats', (req, res) => {
  const taskId = Number(req.params.id);
  const viewerId = Number(req.query.viewerId || 0);

  const data = store.readData();
  const task = data.tasks.find((t) => t.id === taskId);
  if (!task) return res.status(404).json({ message: '任务不存在' });

  const { isTaken, isParticipant } = getTaskChatAccess(task, viewerId);
  if (!isTaken) return res.status(403).json({ message: '任务尚未接单，暂不能私聊' });
  if (!isParticipant) return res.status(403).json({ message: '无权查看该任务私聊' });

  // 拉取消息时将发给当前用户（viewerId）的消息标记为已读
  let changed = false;
  const now = new Date().toISOString();
  data.chats.forEach((c) => {
    if (
      Number(c.task_id) === taskId &&
      Number(c.receiver_id) === viewerId &&
      isChatUnread(c)
    ) {
      c.is_read = true;
      c.read_at = now;
      changed = true;
    }
  });
  if (changed) store.writeData(data);

  const chats = data.chats
    .filter((c) => Number(c.task_id) === taskId)
    .sort((a, b) => a.id - b.id)
    .map(normalizeChat);
  res.json(chats);
});

// 某用户所有任务的未读私聊数（按 task_id 分组）
app.get('/api/chats/unread', (req, res) => {
  const userId = Number(req.query.userId || 0);
  if (!userId) return res.status(400).json({ message: '缺少 userId' });
  const data = store.readData();
  const byTask = buildUnreadMap(data.chats, userId);
  const total = Object.values(byTask).reduce((sum, n) => sum + n, 0);
  res.json({ total, by_task: byTask });
});

// 显式标记某任务下发给当前用户的私聊为已读
app.post('/api/chats/:taskId/read', (req, res) => {
  const taskId = Number(req.params.taskId);
  const userId = Number(req.body?.userId || 0);

  const data = store.readData();
  const task = data.tasks.find((t) => t.id === taskId);
  if (!task) return res.status(404).json({ success: false, message: '任务不存在' });

  const { isTaken, isParticipant } = getTaskChatAccess(task, userId);
  if (!isTaken) return res.status(403).json({ success: false, message: '任务尚未接单，暂不能私聊' });
  if (!isParticipant) return res.status(403).json({ success: false, message: '无权操作该任务私聊' });

  let marked = 0;
  const now = new Date().toISOString();
  data.chats.forEach((c) => {
    if (
      Number(c.task_id) === taskId &&
      Number(c.receiver_id) === userId &&
      isChatUnread(c)
    ) {
      c.is_read = true;
      c.read_at = now;
      marked += 1;
    }
  });
  if (marked > 0) store.writeData(data);

  res.json({ success: true, marked, unread_count: 0 });
});

app.post('/api/tasks/:id/chats', (req, res) => {
  const taskId = Number(req.params.id);
  const { senderId, content } = req.body || {};
  const text = String(content ?? '').trim();
  if (!text) return res.status(400).json({ message: '消息内容不能为空' });

  const data = store.readData();
  const task = data.tasks.find((t) => t.id === taskId);
  if (!task) return res.status(404).json({ message: '任务不存在' });

  if (isTaskExpired(task)) return res.status(400).json({ message: '任务已过期，不能发送私聊' });

  const uid = Number(senderId || 0);
  const { isTaken, isParticipant, publisherId, takerId } = getTaskChatAccess(task, uid);
  if (!isTaken) return res.status(403).json({ message: '任务尚未接单，暂不能私聊' });
  if (!isParticipant) return res.status(403).json({ message: '无权在该任务下发送私聊' });

  const chat = {
    id: store.nextId(data.chats),
    task_id: taskId,
    sender_id: uid,
    receiver_id: uid === publisherId ? takerId : publisherId,
    content: text,
    createdAt: new Date().toISOString(),
    is_read: false,
    read_at: null,
  };
  data.chats.push(chat);
  store.writeData(data);

  res.json({ success: true, chat: normalizeChat(chat) });
});

// ==========================================
// 10. 留言板接口（多用户 + 隐私隔离）
// ==========================================
app.get('/api/messages/:assetId', (req, res) => {
  const assetId = Number(req.params.assetId);
  const viewerId = Number(req.query.viewerId || 1);

  const data = store.readData();
  const asset = data.assets.find((a) => a.id === assetId);
  if (!asset) return res.status(404).json({ message: '物品不存在' });

  const ownerId = Number(asset.user_id);
  const userMap = new Map(data.users.map((u) => [u.id, u]));

  const rows = data.messages
    .filter((m) => Number(m.asset_id) === assetId)
    .filter(
      (m) =>
        viewerId === ownerId ||
        Number(m.user_id) === viewerId ||
        Number(m.receiver_id) === viewerId
    )
    .sort((a, b) => b.id - a.id)
    .map((m) => ({
      ...m,
      sender_name: userMap.get(Number(m.user_id))?.nickname ?? null,
    }));

  res.json(rows);
});

app.post('/api/messages', (req, res) => {
  const { asset_id, content, sender_id } = req.body;
  if (!asset_id || !content || !sender_id) {
    return res.status(400).json({ message: '参数错误' });
  }

  const data = store.readData();
  const assetId = Number(asset_id);
  const senderId = Number(sender_id);
  const asset = data.assets.find((a) => a.id === assetId);
  if (!asset) return res.status(404).json({ message: '物品不存在' });

  const receiverId = Number(asset.user_id);
  if (senderId === receiverId) {
    return res.status(400).json({ message: '不能给自己的物品留言' });
  }

  data.messages.push({
    id: store.nextId(data.messages),
    asset_id: assetId,
    user_id: senderId,
    receiver_id: receiverId,
    content,
  });
  store.writeData(data);

  res.json({ success: true });
});

// ==========================================
// 启动服务器
// ==========================================
const created = store.init();
if (created) {
  console.log(`📄 已创建数据文件：${store.DATA_FILE}`);
}
console.log(`✅ JSON 存储已就绪：${store.DATA_FILE}`);

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`🚀 后端服务器运行在 http://localhost:${PORT}`);
});