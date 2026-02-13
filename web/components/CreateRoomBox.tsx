'use client';
import { useState } from 'react';

export default function CreateRoomBox({
  onCreate,
}: {
  onCreate: (t: string) => void;
}) {
  const [title, set] = useState('');

  return (
    <div style={{ display: 'flex', gap: 6 }}>
      <input
        value={title}
        onChange={(e) => set(e.target.value)}
        placeholder="Buat room baru..."
        style={{
          flex: 1,
          padding: 8,
          borderRadius: 6,
          background: '#0f172a',
          color: '#fff',
        }}
      />
      <button
        onClick={() => {
          if (title) {
            onCreate(title);
            set('');
          }
        }}
        style={{ padding: '8px 16px', background: '#10b981', borderRadius: 6 }}
      >
        Create
      </button>
    </div>
  );
}
