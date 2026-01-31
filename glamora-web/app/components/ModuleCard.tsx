'use client';
import React from 'react';

type Props = {
  title: string;
  description: string;
  accent?: string;
  emoji?: string;
  onClick?: () => void;
};

export default function ModuleCard({ title, description, accent = '#0f172a', emoji = '✨', onClick }: Props) {
  return (
    <button
      onClick={onClick}
      style={{
        cursor: onClick ? 'pointer' : 'default',
        border: '1px solid rgba(15,23,42,0.06)',
        borderRadius: 12,
        padding: 18,
        minWidth: 220,
        maxWidth: 360,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        background: 'linear-gradient(180deg, rgba(255,255,255,0.98), rgba(250,250,250,0.98))',
        boxShadow: '0 6px 18px rgba(15,23,42,0.04)',
        transition: 'transform 180ms ease, box-shadow 180ms ease',
        willChange: 'transform',
      }}
      onMouseEnter={(e) => {
        const el = e.currentTarget as HTMLButtonElement;
        el.style.transform = 'translateY(-8px) translateZ(12px)'; // levanta en 3D
        el.style.boxShadow = '0 20px 40px rgba(15,23,42,0.12)';
      }}
      onMouseLeave={(e) => {
        const el = e.currentTarget as HTMLButtonElement;
        el.style.transform = 'translateY(0) translateZ(0)';
        el.style.boxShadow = '0 6px 18px rgba(15,23,42,0.04)';
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{
          width: 46,
          height: 46,
          borderRadius: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 22,
          background: accent,
          color: '#fff',
          boxShadow: '0 4px 14px rgba(2,6,23,0.12)'
        }}>
          {emoji}
        </div>
        <div style={{ textAlign: 'left' }}>
          <div style={{ fontWeight: 700 }}>{title}</div>
          <div style={{ fontSize: 12, color: '#6b7280' }}>{description}</div>
        </div>
      </div>
      <div style={{ marginTop: 8, fontSize: 13, color: '#374151' }}>
        <small>Haz clic para ver más / contratar</small>
      </div>
    </button>
  );
}
