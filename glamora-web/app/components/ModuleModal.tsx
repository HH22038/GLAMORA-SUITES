'use client';
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

type Module = {
  title: string;
  description: string;
  emoji?: string;
  accent?: string;
};

type Props = {
  open: boolean;
  module?: Module | null;
  onClose: () => void;
};

export default function ModuleModal({ open, module, onClose }: Props) {
  return (
    <AnimatePresence>
      {open && module && (
        <>
          {/* backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.55 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.45)',
              backdropFilter: 'blur(4px)',
              zIndex: 95,
            }}
          />

          {/* modal: CENTRADO y con efecto 3D */}
          <motion.div
            initial={{ opacity: 0, scale: 0.78, rotateX: -12 }}
            animate={{ opacity: 1, scale: 1, rotateX: 0 }}
            exit={{ opacity: 0, scale: 0.78, rotateX: -12 }}
            transition={{ type: 'spring', stiffness: 180, damping: 18 }}
            style={{
              position: 'fixed',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              zIndex: 100,
              width: 'min(760px, 94%)',
              borderRadius: 16,
              overflow: 'hidden',
              boxShadow: '0 28px 80px rgba(2,6,23,0.32)',
              background: 'linear-gradient(180deg, rgba(255,255,255,0.96), rgba(250,250,250,0.95))',
              padding: 22,
              display: 'flex',
              gap: 18,
              alignItems: 'flex-start',
            }}
          >
            {/* Left: icon */}
            <div style={{
              flex: '0 0 84px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <div style={{
                width: 72,
                height: 72,
                borderRadius: 16,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 36,
                background: module.accent || '#111827',
                color: '#fff',
                boxShadow: '0 10px 30px rgba(2,6,23,0.18)'
              }}>
                {module.emoji}
              </div>
            </div>

            {/* Right: content */}
            <div style={{ flex: 1, position: 'relative' }}>
              <h3 style={{ margin: 0 }}>{module.title}</h3>
              <p style={{ margin: '6px 0 0 0', color: '#6b7280', fontSize: 14 }}>{module.description}</p>

              <div style={{ marginTop: 14, color: '#374151', lineHeight: 1.6 }}>
                <p style={{ margin: 0 }}>
                  Aquí va una descripción extendida de <strong>{module.title}</strong>. Explicación más profunda del
                  módulo, beneficios, pasos iniciales y recomendaciones para comenzar.
                </p>
              </div>

              <div style={{ display: 'flex', gap: 12, marginTop: 18 }}>
                <button
                  onClick={onClose}
                  style={{
                    padding: '10px 14px',
                    borderRadius: 10,
                    border: '1px solid #e6e6e6',
                    background: '#fff',
                  }}
                >
                  Volver
                </button>

                <button
                  onClick={() => { /* ir a contratar o más info */ }}
                  style={{
                    padding: '10px 14px',
                    borderRadius: 10,
                    background: '#0f172a',
                    color: '#fff',
                    fontWeight: 700
                  }}
                >
                  Contratar / Ver más
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
