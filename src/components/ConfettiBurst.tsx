import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const COLORS = ['#0D9488', '#2563EB', '#F59E0B', '#E11D48', '#7C3AED', '#16A34A'];

export const ConfettiBurst: React.FC<{ triggerKey: number }> = ({ triggerKey }) => {
  if (triggerKey <= 0) return null;

  const pieces = Array.from({ length: 20 }, (_, i) => {
    const angle = (i / 20) * Math.PI * 2;
    const distance = 90 + (i % 4) * 38;
    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance - 30;
    return { id: i, x, y, rotate: (i % 2 === 0 ? 1 : -1) * (120 + i * 18), color: COLORS[i % COLORS.length] };
  });

  return (
    <AnimatePresence>
      <div
        key={triggerKey}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[100] flex items-center justify-center overflow-hidden"
      >
        {pieces.map((p) => (
          <motion.span
            key={p.id}
            initial={{ opacity: 1, x: 0, y: 0, scale: 0.4, rotate: 0 }}
            animate={{ opacity: 0, x: p.x, y: p.y, scale: 1.1, rotate: p.rotate }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="absolute h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: p.color }}
          />
        ))}
      </div>
    </AnimatePresence>
  );
};
