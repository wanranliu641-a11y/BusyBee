// src/components/BottomNav.jsx
import React from 'react';

const TABS = [
  {
    key: 'square',
    label: '广场',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </svg>
    ),
  },
  {
    key: 'community',
    label: '社区',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    key: 'publish',
    label: '发布',
    icon: null, // 特殊处理
  },
  {
    key: 'profile',
    label: '我的',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
  },
];

const ACTIVE_COLOR = '#D96C4A';
const INACTIVE_COLOR = '#9CA3AF';

// 接收 activeKey 和 onChange 作为参数，方便 App.jsx 控制页面切换
export default function BottomNav({ activeKey, onChange }) {
  return (
    <nav className="w-full bg-white border-t border-gray-200 shrink-0" style={{ height: '60px' }}>
      <div className="flex h-full">
        {TABS.map((tab) => {
          const isActive = activeKey === tab.key;
          const color = isActive ? ACTIVE_COLOR : INACTIVE_COLOR;

          if (tab.key === 'publish') {
            return (
              <button
                key={tab.key}
                onClick={() => onChange(tab.key)}
                className="flex-1 flex flex-col items-center justify-center"
                aria-label={tab.label}
              >
                <span
                  className="flex items-center justify-center rounded-full"
                  style={{
                    width: '40px',
                    height: '40px',
                    backgroundColor: isActive ? ACTIVE_COLOR : color,
                    transition: 'background-color 0.2s',
                  }}
                >
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                </span>
              </button>
            );
          }

          return (
            <button
              key={tab.key}
              onClick={() => onChange(tab.key)}
              className="flex-1 flex flex-col items-center justify-center gap-0.5"
              style={{ color, transition: 'color 0.2s' }}
              aria-label={tab.label}
            >
              <span className="w-6 h-6">{tab.icon}</span>
              <span className="text-xs leading-none">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}