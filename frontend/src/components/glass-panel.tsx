'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { ReactNode } from 'react';

interface GlassPanelProps {
    children: ReactNode;
    className?: string;
    isActive?: boolean;
    delay?: number;
}

export function GlassPanel({ children, className, isActive = false, delay = 0 }: GlassPanelProps) {
    return (
        <motion.div
            className={cn(
                "relative overflow-hidden rounded-2xl",
                "bg-white/[0.02] backdrop-blur-2xl",
                "border border-white/[0.04]",
                "shadow-[0_0_0_0.5px_rgba(255,255,255,0.06)]",
                "transition-all duration-500",
                isActive && [
                    "shadow-[0_0_40px_rgba(99,102,241,0.15)]",
                    "border-indigo-500/20"
                ],
                className
            )}
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{
                type: "spring",
                damping: 25,
                stiffness: 200,
                delay: delay * 0.1
            }}
        >
            {/* Gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/[0.03] via-transparent to-transparent pointer-events-none" />

            {/* Content */}
            <div className="relative z-10 h-full">
                {children}
            </div>

            {/* Active glow effect */}
            {isActive && (
                <motion.div
                    className="absolute inset-0 pointer-events-none"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3 }}
                >
                    <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-transparent to-purple-500/5" />
                </motion.div>
            )}
        </motion.div>
    );
}
