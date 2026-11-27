import React from 'react';

const restaurants = [
  { id: 1, name: '海底捞火锅（万象城店）', distance: 8, waitTime: 5, soldOut: false },
  { id: 2, name: '外婆家（银泰店）', distance: 12, waitTime: 18, soldOut: false },
  { id: 3, name: '绿茶餐厅（龙湖天街店）', distance: 15, waitTime: 0, soldOut: true },
];

export default function App() {
  const sorted = [...restaurants]
    .map((r) => ({ ...r, totalTime: r.distance + r.waitTime }))
    .sort((a, b) => a.totalTime - b.totalTime);

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#FDFBF7', fontFamily: 'system-ui, sans-serif' }}>
      <header
        style={{
          padding: '20px 32px',
          borderBottom: '1px solid #EDE8DF',
        }}
      >
        <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700, color: '#D96C4A' }}>
          热门餐饮跨店等位预测与智能决策系统
        </h1>
      </header>

      <main
        style={{
          display: 'flex',
          gap: '24px',
          padding: '24px 32px',
          alignItems: 'flex-start',
        }}
      >
        {/* 左侧地图占位 */}
        <div
          style={{
            flex: '0 0 60%',
            height: '600px',
            backgroundColor: '#E5E5E5',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#999',
            fontSize: '16px',
          }}
        >
          地图区域（占位）
        </div>

        {/* 右侧餐厅列表 */}
        <div style={{ flex: '0 0 40%', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h2 style={{ margin: '0 0 4px', fontSize: '18px', color: '#4A4A4A' }}>餐厅推荐</h2>
          {sorted.map((r) => (
            <div
              key={r.id}
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '12px',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
                padding: '16px 20px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '10px',
                }}
              >
                <span style={{ fontSize: '16px', fontWeight: 600, color: '#333' }}>{r.name}</span>
                {r.soldOut && (
                  <span
                    style={{
                      fontSize: '13px',
                      fontWeight: 600,
                      color: '#D32F2F',
                      backgroundColor: '#FDECEA',
                      padding: '2px 8px',
                      borderRadius: '6px',
                    }}
                  >
                    ⚠ 已售罄
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', gap: '20px', fontSize: '14px', color: '#666' }}>
                <span>路程 {r.distance} 分钟</span>
                <span>等位 {r.waitTime} 分钟</span>
                <span>
                  总时间{' '}
                  <strong
                    style={{
                      fontSize: '16px',
                      color: r.totalTime > 20 ? '#2E7D32' : '#333',
                    }}
                  >
                    {r.totalTime} 分钟
                  </strong>
                </span>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}