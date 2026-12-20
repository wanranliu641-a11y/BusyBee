// server/index.js
const express = require('express');
const cors = require('cors');
const path = require('path');
const pool = require('./db');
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

  pool.query(
    'SELECT id, nickname, dorm, credit_score FROM User WHERE phone = ? AND password = ?',
    [phone, password],
    (err, results) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!results.length) {
        return res.status(401).json({ message: '手机号或密码错误' });
      }
      res.json({ success: true, user: results[0] });
    }
  );
});

// ==========================================
// 1. 获取用户信息
// ==========================================
app.get('/api/user/info', (req, res) => {
  const userId = Number(req.query.userId || 1);
  pool.query('SELECT * FROM User WHERE id = ?', [userId], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results[0] || null);
  });
});

// ==========================================
// 2. 修改用户信息
// ==========================================
app.put('/api/user/info', (req, res) => {
  const { nickname, userId } = req.body;
  if (!nickname) return res.status(400).json({ message: '昵称不能为空' });

  pool.query('UPDATE User SET nickname = ? WHERE id = ?', [nickname, Number(userId || 1)], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, message: '修改成功' });
  });
});

// ==========================================
// 3. 广场列表接口（支持搜索 + 分类过滤）
// ==========================================
app.get('/api/plaza', (req, res) => {
  const { category, keyword } = req.query;

  let sql = `
    SELECT Post.id AS post_id, Asset.id AS asset_id, Asset.title, Asset.price,
           Asset.item_condition as \`condition\`, Asset.img, Asset.category, User.dorm as location
    FROM Post
    JOIN Asset ON Post.asset_id = Asset.id
    JOIN User ON Post.user_id = User.id
    WHERE Asset.status = '已发布'
  `;
  const params = [];

  if (category && category !== '全部') {
    sql += ' AND Asset.category = ?';
    params.push(category);
  }
  if (keyword) {
    sql += ' AND Asset.title LIKE ?';
    params.push(`%${keyword}%`);
  }

  sql += ' ORDER BY Post.id DESC';

  pool.query(sql, params, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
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

  const sql = `
    INSERT INTO Asset (user_id, title, price, category, item_condition, status, img) 
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;
  const params = [uid, title, price, category, item_condition, status, img];

  pool.query(sql, params, (err, results) => {
    if (err) return res.status(500).json({ success: false, error: err.message });

    const assetId = results.insertId;
    if (status === '已发布') {
      pool.query('INSERT INTO Post (asset_id, user_id) VALUES (?, ?)', [assetId, uid], (postErr) => {
        if (postErr) return res.status(500).json({ success: false, error: postErr.message });
        res.json({ success: true, id: assetId, img });
      });
    } else {
      res.json({ success: true, id: assetId, img });
    }
  });
});

// ==========================================
// 5. 获取我的资产列表（支持 userId）
// ==========================================
app.get('/api/assets', (req, res) => {
  const userId = Number(req.query.userId || 1);
  pool.query('SELECT * FROM Asset WHERE user_id = ? ORDER BY id DESC', [userId], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// ==========================================
// 6. 修改资产状态
// ==========================================
app.put('/api/assets/:id', (req, res) => {
  const { status } = req.body;
  pool.query('UPDATE Asset SET status = ? WHERE id = ?', [status, req.params.id], (err) => {
    if (err) return res.status(500).json({ success: false, error: err.message });

    if (status === '已发布') {
      pool.query('SELECT * FROM Post WHERE asset_id = ?', [req.params.id], (err2, rows) => {
        if (rows.length === 0) {
          pool.query('INSERT INTO Post (asset_id, user_id) VALUES (?, 1)', [req.params.id]);
        }
      });
    }
    res.json({ success: true });
  });
});

// ==========================================
// 7. 删除资产
// ==========================================
app.delete('/api/assets/:id', (req, res) => {
  pool.query('DELETE FROM Post WHERE asset_id = ?', [req.params.id], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    pool.query('DELETE FROM Asset WHERE id = ?', [req.params.id], (err2) => {
      if (err2) return res.status(500).json({ error: err2.message });
      res.json({ success: true });
    });
  });
});

// ==========================================
// 8. 获取“我的记录”（按 publisher_id / taker_id 过滤）
// ==========================================
app.get('/api/my/records', (req, res) => {
  const userId = Number(req.query.userId || 1);

  const sqlPublished = `SELECT * FROM tasks WHERE publisher_id = ? ORDER BY id DESC`;
  const sqlTaken = `SELECT * FROM tasks WHERE taker_id = ? ORDER BY id DESC`;

  pool.query(sqlPublished, [userId], (err, published) => {
    if (err) return res.status(500).json({ error: err.message });

    pool.query(sqlTaken, [userId], (err2, taken) => {
      if (err2) return res.status(500).json({ error: err2.message });
      res.json({ published, taken });
    });
  });
});

// ==========================================
// 9. 社区任务接口
// ==========================================
app.get('/api/tasks', (req, res) => {
  const { type } = req.query;
  let sql = 'SELECT * FROM tasks';
  const params = [];
  if (type && type !== '全部') {
    sql += ' WHERE type = ?';
    params.push(type);
  }
  pool.query(sql, params, (err, results) => {
    if (err) return res.status(500).json({ message: err.message });
    res.json({ code: 200, data: results });
  });
});

app.post('/api/tasks', (req, res) => {
  const { type, title, description, reward, publisher, publisher_id } = req.body || {};
  if (!type || !title) return res.status(400).json({ message: '类型和标题不能为空' });

  const sql = `INSERT INTO tasks (type, title, description, reward, publisher, publisher_id, status, role)
               VALUES (?, ?, ?, ?, ?, ?, '待接单', 'publisher')`;
  const params = [
    type,
    title,
    description || '',
    reward || '',
    publisher || '6号楼-666',
    Number(publisher_id || 1)
  ];

  pool.query(sql, params, (err) => {
    if (err) return res.status(500).json({ message: err.message });
    res.json({ code: 200, message: '发布成功' });
  });
});

app.put('/api/tasks/:id/take', (req, res) => {
  const { taker_id } = req.body || {};
  pool.query(
    'UPDATE tasks SET role = ?, status = ?, taker_id = ? WHERE id = ?',
    ['taker', '进行中', Number(taker_id || 1), req.params.id],
    (err) => {
      if (err) return res.status(500).json({ message: err.message });
      res.json({ success: true });
    }
  );
});

// ==========================================
// 10. 留言板接口（多用户 + 隐私隔离）
// ==========================================
app.get('/api/messages/:assetId', (req, res) => {
  const assetId = req.params.assetId;
  const viewerId = Number(req.query.viewerId || 1);

  pool.query(
    'SELECT user_id FROM Asset WHERE id = ?',
    [assetId],
    (err, assetRows) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!assetRows.length) return res.status(404).json({ message: '物品不存在' });

      const ownerId = assetRows[0].user_id;

      if (viewerId === ownerId) {
        pool.query(
          `SELECT m.*, u.nickname AS sender_name
           FROM messages m
           LEFT JOIN User u ON u.id = m.user_id
           WHERE m.asset_id = ?
           ORDER BY m.id DESC`,
          [assetId],
          (err2, rows) => {
            if (err2) return res.status(500).json({ error: err2.message });
            res.json(rows);
          }
        );
      } else {
        pool.query(
          `SELECT m.*, u.nickname AS sender_name
           FROM messages m
           LEFT JOIN User u ON u.id = m.user_id
           WHERE m.asset_id = ?
             AND (m.user_id = ? OR m.receiver_id = ?)
           ORDER BY m.id DESC`,
          [assetId, viewerId, viewerId],
          (err2, rows) => {
            if (err2) return res.status(500).json({ error: err2.message });
            res.json(rows);
          }
        );
      }
    }
  );
});

app.post('/api/messages', (req, res) => {
  const { asset_id, content, sender_id } = req.body;
  if (!asset_id || !content || !sender_id) {
    return res.status(400).json({ message: '参数错误' });
  }

  pool.query(
    'SELECT user_id FROM Asset WHERE id = ?',
    [asset_id],
    (err, assetRows) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!assetRows.length) return res.status(404).json({ message: '物品不存在' });

      const receiverId = assetRows[0].user_id;

      if (Number(sender_id) === receiverId) {
        return res.status(400).json({ message: '不能给自己的物品留言' });
      }

      pool.query(
        'INSERT INTO messages (asset_id, user_id, receiver_id, content) VALUES (?, ?, ?, ?)',
        [asset_id, sender_id, receiverId, content],
        (err2) => {
          if (err2) return res.status(500).json({ error: err2.message });
          res.json({ success: true });
        }
      );
    }
  );
});

// ==========================================
// 启动服务器
// ==========================================
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`🚀 后端服务器运行在 http://localhost:${PORT}`);
});