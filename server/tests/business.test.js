const test = require('node:test');
const assert = require('node:assert');

function filterMessages(messages, viewerId, ownerId) {
  if (viewerId === ownerId) return messages;
  return messages.filter(m => m.user_id === viewerId || m.receiver_id === viewerId);
}

test('发布者可以看到全部留言', () => {
  const messages = [
    { id: 1, user_id: 2, receiver_id: 1 },
    { id: 2, user_id: 3, receiver_id: 1 },
  ];
  assert.strictEqual(filterMessages(messages, 1, 1).length, 2);
});

test('普通用户只能看到自己相关留言', () => {
  const messages = [
    { id: 1, user_id: 2, receiver_id: 1 },
    { id: 2, user_id: 3, receiver_id: 1 },
  ];
  const result = filterMessages(messages, 2, 1);
  assert.strictEqual(result.length, 1);
  assert.strictEqual(result[0].id, 1);
});

test('不能给自己的物品留言', () => {
  const canSend = (senderId, ownerId) => senderId !== ownerId;
  assert.strictEqual(canSend(1, 1), false);
  assert.strictEqual(canSend(2, 1), true);
});