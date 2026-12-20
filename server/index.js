// server/index.js
const express = require('express');
const cors = require('cors');
const path = require('path');
const store = require('./store');
const upload = require('./middleware/upload');

const app = express();
app.use(cors());
app.use(express.json());

// 静态托管上传的图片
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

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

  res.json({ published, taken });
});

// ==========================================
// 9. 社区任务接口
// ==========================================
app.get('/api/tasks', (req, res) => {
  const { type } = req.query;
  const tasks = store.getTable('tasks');
  const results = type && type !== '全部' ? tasks.filter((t) => t.type === type) : tasks;
  res.json({ code: 200, data: results });
});

app.post('/api/tasks', (req, res) => {
  const { type, title, description, reward, publisher, publisher_id } = req.body || {};
  if (!type || !title) return res.status(400).json({ message: '类型和标题不能为空' });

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
