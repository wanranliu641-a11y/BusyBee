// server/db.js
const mysql = require('mysql2');

const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',            // 你的数据库用户名（通常是 root）
  password: '@ECNU0550414',     // ⚠️ 换成你的真实 MySQL 密码
  database: 'busybee',     // 你刚建的数据库名
  port: 3306,              // 如果 Navicat 里显示的不是 3306，请改成对应的端口号
  charset: 'utf8mb4',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

pool.getConnection((err, connection) => {
  if (err) {
    console.error('❌ 数据库连接失败:', err.message);
  } else {
    console.log('✅ 数据库连接成功！');
    connection.release();
  }
});

module.exports = pool;