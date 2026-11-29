// server/index.js
const express = require('express');
const cors = require('cors');
const db = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

// ==========================================
// 1. 获取用户信息接口
// ==========================================
app.get('/api/user/info', (req, res) => {
  db.query('SELECT * FROM User WHERE id = 1', (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results[0]);
  });
});

// ==========================================
// 2. 广场列表接口（带分类筛选）
// ==========================================
app.get('/api/plaza', (req, res) => {
  const { category } = req.query; 
  
  // 🌟 关键修改：给关键字加上了反引号（键盘 Esc 下面那个键），变成 `condition`
  // 这样 MySQL 就不会报语法错误了，而且前端之前写的 item.condition 也不用改
  let sql = `
    SELECT Post.id, Asset.title, Asset.price, Asset.item_condition as \`condition\`, 
           Asset.img, Asset.category, User.dorm as location
    FROM Post 
    JOIN Asset ON Post.asset_id = Asset.id 
    JOIN User ON Post.user_id = User.id
  `;
  const params = [];
  
  if (category && category !== '全部') {
    sql += ' WHERE Asset.category = ?';
    params.push(category);
  }
  
  db.query(sql, params, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// 启动服务器
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`🚀 后端服务器运行在 http://localhost:${PORT}`);
});