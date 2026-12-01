'use client';

import type { ReactNode } from 'react';
import { motion } from 'motion/react';

const PAGE_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export default function Template({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.32, ease: PAGE_EASE }}
    >
      {children}
    </motion.div>
  );
}
