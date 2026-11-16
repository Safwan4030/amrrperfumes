import React from 'react';
import { motion } from 'framer-motion';
import { AmrrLogo } from './AmrrLogo';

export const ComingSoonPage: React.FC = () => {
  return (
    <main className="min-h-screen w-full bg-white text-black flex flex-col items-center justify-center px-6 py-12 select-none">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col items-center text-center max-w-2xl"
      >
        <h1 className="sr-only">AMRR — Coming Soon</h1>

        <div aria-hidden="true">
          <AmrrLogo size="hero" variant="dark" />
        </div>

        <div className="w-16 h-px bg-neutral-300 my-7" aria-hidden="true" />

        <p className="text-sm sm:text-base font-semibold tracking-[0.38em] text-neutral-900 uppercase pl-[0.38em]">
          COMING SOON
        </p>
      </motion.div>
    </main>
  );
};
