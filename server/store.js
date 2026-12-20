// server/store.js
const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data.json');
const EXAMPLE_FILE = path.join(__dirname, 'data.example.json');

const TABLES = ['users', 'assets', 'posts', 'tasks', 'messages', 'chats'];

const DEFAULT_DATA = {
  users: [],
  assets: [],
  posts: [],
  tasks: [],
  messages: [],
  chats: [],
};

// 初始化数据文件：不存在时从 data.example.json 复制，示例文件缺失则创建空结构
function init() {
  if (fs.existsSync(DATA_FILE)) return false;

  if (fs.existsSync(EXAMPLE_FILE)) {
    fs.copyFileSync(EXAMPLE_FILE, DATA_FILE);
  } else {
    fs.writeFileSync(DATA_FILE, JSON.stringify(DEFAULT_DATA, null, 2) + '\n', 'utf8');
  }
  return true;
}

function normalize(data) {
  const result = { ...DEFAULT_DATA, ...(data || {}) };
  for (const table of TABLES) {
    if (!Array.isArray(result[table])) result[table] = [];
  }
  return result;
}

function readData() {
  init();
  const raw = fs.readFileSync(DATA_FILE, 'utf8');
  return normalize(JSON.parse(raw));
}

// 原子写入：先写临时文件，再 rename 覆盖目标文件
function writeData(data) {
  init();
  const normalized = normalize(data);
  const tmpFile = `${DATA_FILE}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(normalized, null, 2) + '\n', 'utf8');
  fs.renameSync(tmpFile, DATA_FILE);
}

// 按表名读取
function getTable(name) {
  return readData()[name] || [];
}

// 按表名整体覆盖写入
function setTable(name, rows) {
  const data = readData();
  data[name] = Array.isArray(rows) ? rows : [];
  writeData(data);
  return data[name];
}

// 按表名做读-改-写，updater 返回新数组则替换，否则使用原地修改后的数组
function updateTable(name, updater) {
  const data = readData();
  const rows = Array.isArray(data[name]) ? data[name] : [];
  const next = updater(rows);
  data[name] = Array.isArray(next) ? next : rows;
  writeData(data);
  return data[name];
}

function nextId(rows) {
  return rows.reduce((max, row) => Math.max(max, Number(row.id) || 0), 0) + 1;
}

module.exports = {
  DATA_FILE,
  EXAMPLE_FILE,
  init,
  readData,
  writeData,
  getTable,
  setTable,
  updateTable,
  nextId,
};
