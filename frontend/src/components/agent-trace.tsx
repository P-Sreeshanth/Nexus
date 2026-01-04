'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Circle, Loader2, AlertCircle, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAgentStore, TraceNode, NodeStatus } from '@/stores/agent-store';

const statusConfig: Record<NodeStatus, {
    icon: typeof Circle;
    color: string;
    bg: string;
    pulse?: boolean;
}> = {
    pending: { icon: Circle, color: 'text-white/30', bg: 'bg-white/5' },
    active: { icon: Loader2, color: 'text-indigo-400', bg: 'bg-indigo-500/20', pulse: true },
    complete: { icon: CheckCircle2, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
    error: { icon: AlertCircle, color: 'text-rose-400', bg: 'bg-rose-500/10' },
    skipped: { icon: Circle, color: 'text-white/20', bg: 'bg-white/5' },
};

function TraceNodeItem({ node, isLast }: { node: TraceNode; isLast: boolean }) {
    const config = statusConfig[node.status];
    const Icon = config.icon;

    return (
        <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ type: 'spring', damping: 20, stiffness: 300 }}
            className="flex items-start gap-3"
        >
            {/* Timeline connector */}
            <div className="flex flex-col items-center">
                <motion.div
                    className={cn(
                        "w-8 h-8 rounded-full flex items-center justify-center",
                        config.bg
                    )}
                    animate={config.pulse ? { scale: [1, 1.1, 1] } : {}}
                    transition={{ repeat: Infinity, duration: 1.5 }}
                >
                    <Icon
                        className={cn(
                            "w-4 h-4",
                            config.color,
                            node.status === 'active' && "animate-spin"
                        )}
                    />
                </motion.div>
                {!isLast && (
                    <motion.div
                        className={cn(
                            "w-0.5 h-6 my-1",
                            node.status === 'complete' ? "bg-emerald-500/50" : "bg-white/10"
                        )}
                        initial={{ scaleY: 0 }}
                        animate={{ scaleY: 1 }}
                        transition={{ delay: 0.2 }}
                    />
                )}
            </div>

            {/* Node info */}
            <div className="flex-1 pt-1">
                <div className="flex items-center justify-between">
                    <span
                        className={cn(
                            "font-mono text-sm tracking-wide",
                            node.status === 'active' ? "text-indigo-300" : "text-white/70"
                        )}
                    >
                        {node.name.replace('_', ' ')}
                    </span>
                    {node.duration_ms && (
                        <span className="text-xs text-white/40 font-mono">
                            {node.duration_ms}ms
                        </span>
                    )}
                </div>

                {/* Metadata preview */}
                {node.metadata && node.status === 'complete' && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        className="mt-1 text-xs text-white/40 font-mono"
                    >
                        {node.name === 'Graph_Retrieve' && (
                            <span>↳ {(node.metadata as { nodes_found?: number }).nodes_found || 0} nodes</span>
                        )}
                        {node.name === 'Vector_Retrieve' && (
                            <span>↳ {(node.metadata as { docs_found?: number }).docs_found || 0} docs</span>
                        )}
                        {node.name === 'Grade' && (
                            <span className={(node.metadata as { passed?: boolean }).passed ? 'text-emerald-400' : 'text-amber-400'}>
                                ↳ {(node.metadata as { passed?: boolean }).passed ? 'Passed' : 'Rewriting...'}
                            </span>
                        )}
                    </motion.div>
                )}
            </div>
        </motion.div>
    );
}

export function AgentTrace() {
    const trace = useAgentStore((state) => state.trace);
    const hasRewrite = trace.some((n) => n.name === 'Rewrite_Query');

    return (
        <div className="h-full flex flex-col p-4">
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-xs font-medium text-white/50 uppercase tracking-widest">
                    Agent Trace
                </h2>
                <span className="text-[10px] text-indigo-400/70 font-mono">
                    LangGraph
                </span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-1 pr-2 custom-scrollbar">
                <AnimatePresence mode="popLayout">
                    {trace.map((node, i) => (
                        <TraceNodeItem
                            key={node.id}
                            node={node}
                            isLast={i === trace.length - 1}
                        />
                    ))}
                </AnimatePresence>
            </div>

            {/* Loop indicator */}
            {hasRewrite && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="mt-4 flex items-center gap-2 text-xs text-amber-400/70"
                >
                    <RotateCcw className="w-3 h-3" />
                    <span>Query refinement active</span>
                </motion.div>
            )}
        </div>
    );
}
