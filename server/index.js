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

// 统一任务返回结构：补齐图片字段，兼容旧数据（image / img / confirm_image）
function normalizeTask(task) {
  if (!task) return task;
  const images = Array.isArray(task.images)
    ? task.images
    : (task.image || task.img ? [task.image || task.img] : []);
  const confirmImages = Array.isArray(task.confirm_images)
    ? task.confirm_images
    : (task.confirm_image ? [task.confirm_image] : []);
  return { ...task, images, confirm_images: confirmImages };
}

// 删除已上传到 /uploads 的确认图片（仅允许 uploads 目录下的文件名，删除失败忽略）
function removeUploadFile(imagePath) {
  if (typeof imagePath !== 'string' || !imagePath.startsWith('/uploads/')) return;
  const fileName = path.basename(imagePath);
  if (!fileName || fileName !== imagePath.slice('/uploads/'.length)) return;
  fs.unlink(path.join(__dirname, 'uploads', fileName), () => {});
}

// 任务私聊权限：仅已接单任务，且仅发布者与接单者可参与
function getTaskChatAccess(task, userId) {
  const publisherId = Number(task.publisher_id);
  const takerId = task.taker_id != null ? Number(task.taker_id) : null;
  const isTaken = takerId != null && takerId > 0;
  const isParticipant = userId === publisherId || (takerId != null && userId === takerId);
  return { isTaken, isParticipant, publisherId, takerId };
}

// ==========================================
// 0. 登录（手机号 + 密码）
// ==========================================
app.post('/api/login', (req, res) => {
  const { phone, password } = req.body;
  if (!phone || !password) {
    return res.status(400).json({ message: '手机号和密码不能为空' });
  }

  const users = store.getTable('users');
  const user = users.find((u) => u.phone === phone && u.password === password);
  if (!user) {
    return res.status(401).json({ message: '手机号或密码错误' });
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
        title: asset.title,
        price: asset.price,
        condition: asset.item_condition,
        img: asset.img,
        category: asset.category,
        location: owner.dorm,
      };
    })
    .filter(Boolean);

  res.json(results);
});

// ==========================================
// 4. 录入物品（选去向 + 图片上传 + userId）
// ==========================================
app.post('/api/assets', upload.single('image'), (req, res) => {
  const { title, price, category, item_condition, publishOption, userId } = req.body;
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
// 5. 获取我的资产列表（支持 userId）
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
      user_id: 1,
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
// 8. 获取“我的记录”（按 publisher_id / taker_id 过滤）
// ==========================================
app.get('/api/my/records', (req, res) => {
  const userId = Number(req.query.userId || 1);
  const tasks = store.getTable('tasks');

  const published = tasks
    .filter((t) => Number(t.publisher_id) === userId)
    .sort((a, b) => b.id - a.id);
  const taken = tasks
    .filter((t) => t.taker_id != null && Number(t.taker_id) === userId)
    .sort((a, b) => b.id - a.id);

  res.json({
    published: published.map(normalizeTask),
    taken: taken.map(normalizeTask),
  });
});

// ==========================================
// 9. 社区任务接口
// ==========================================
app.get('/api/tasks', (req, res) => {
  const { type } = req.query;
  const tasks = store.getTable('tasks');
  const results = type && type !== '全部' ? tasks.filter((t) => t.type === type) : tasks;
  res.json({ code: 200, data: results.map(normalizeTask) });
});

app.get('/api/tasks/:id', (req, res) => {
  const taskId = Number(req.params.id);
  const task = store.getTable('tasks').find((t) => t.id === taskId);
  if (!task) return res.status(404).json({ message: '任务不存在' });
  res.json({ code: 200, data: normalizeTask(task) });
});

// 发布任务：支持 multipart 上传 1 张或多张图片，字段名与资产上传一致为 image
app.post('/api/tasks', upload.array('image', 9), (req, res) => {
  const { type, title, description, reward, publisher, publisher_id } = req.body || {};
  const files = Array.isArray(req.files) ? req.files : [];
  if (!type || !title) {
    files.forEach((file) => removeUploadFile(`/uploads/${file.filename}`));
    return res.status(400).json({ message: '类型和标题不能为空' });
  }

  const images = files.map((file) => `/uploads/${file.filename}`);

  const data = store.readData();
  data.tasks.push({
    id: store.nextId(data.tasks),
    type,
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
    createdAt: new Date().toISOString(),
  });
  store.writeData(data);

  res.json({ code: 200, message: '发布成功' });
});

app.put('/api/tasks/:id/take', (req, res) => {
  const { taker_id } = req.body || {};
  const taskId = Number(req.params.id);

  store.updateTable('tasks', (tasks) =>
    tasks.map((t) =>
      t.id === taskId
        ? { ...t, role: 'taker', status: '进行中', taker_id: Number(taker_id || 1) }
        : t
    )
  );

  res.json({ success: true });
});

// 任务确认中心：上传确认图片（字段名 image，可多张）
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

  const existing = Array.isArray(task.confirm_images) ? task.confirm_images : [];
  const added = files.map((file) => `/uploads/${file.filename}`);
  task.confirm_images = [...existing, ...added];
  store.writeData(data);

  res.json({ success: true, images: added, confirm_images: task.confirm_images });
});

// 任务确认中心：删除单张确认图片
app.delete('/api/tasks/:id/confirm-images', (req, res) => {
  const taskId = Number(req.params.id);
  const { image } = req.body || {};
  if (!image) return res.status(400).json({ success: false, message: '图片路径不能为空' });

  const data = store.readData();
  const task = data.tasks.find((t) => t.id === taskId);
  if (!task) return res.status(404).json({ success: false, message: '任务不存在' });

  const existing = Array.isArray(task.confirm_images) ? task.confirm_images : [];
  const existed = existing.includes(image);
  task.confirm_images = existing.filter((img) => img !== image);
  store.writeData(data);

  if (existed) removeUploadFile(image);
  res.json({ success: true, confirm_images: task.confirm_images });
});

// 任务私聊：获取消息（仅发布者与接单者可见，未接单任务不可私聊）
app.get('/api/tasks/:id/chats', (req, res) => {
  const taskId = Number(req.params.id);
  const viewerId = Number(req.query.viewerId || 0);

  const data = store.readData();
  const task = data.tasks.find((t) => t.id === taskId);
  if (!task) return res.status(404).json({ message: '任务不存在' });

  const { isTaken, isParticipant } = getTaskChatAccess(task, viewerId);
  if (!isTaken) return res.status(403).json({ message: '任务尚未接单，暂不能私聊' });
  if (!isParticipant) return res.status(403).json({ message: '无权查看该任务私聊' });

  const chats = data.chats
    .filter((c) => Number(c.task_id) === taskId)
    .sort((a, b) => a.id - b.id);
  res.json(chats);
});

// 任务私聊：发送消息（body: { senderId, content }）
app.post('/api/tasks/:id/chats', (req, res) => {
  const taskId = Number(req.params.id);
  const { senderId, content } = req.body || {};
  const text = String(content ?? '').trim();
  if (!text) return res.status(400).json({ message: '消息内容不能为空' });

  const data = store.readData();
  const task = data.tasks.find((t) => t.id === taskId);
  if (!task) return res.status(404).json({ message: '任务不存在' });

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
  };
  data.chats.push(chat);
  store.writeData(data);

  res.json({ success: true, chat });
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
