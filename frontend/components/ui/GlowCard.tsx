'use client';

import { motion } from 'framer-motion';
import { ReactNode } from 'react';

interface GlowCardProps {
  children: ReactNode;
  className?: string;
  glow?: 'blue' | 'green' | 'red' | 'none';
  onClick?: () => void;
}

export default function GlowCard({ children, className = '', glow = 'none', onClick }: GlowCardProps) {
  const glowMap = {
    blue: 'hover:shadow-glow-blue',
    green: 'hover:shadow-glow-green',
    red: 'hover:shadow-glow-red',
    none: ''
  };

  return (
    <motion.div
      whileHover={{ y: -2 }}
      onClick={onClick}
      className={`card transition-all duration-200 ${glowMap[glow]} ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      {children}
    </motion.div>
  );
}
