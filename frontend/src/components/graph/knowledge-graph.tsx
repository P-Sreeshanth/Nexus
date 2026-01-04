'use client';

import { useRef, useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, FileText, Link2, Maximize2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAgentStore, GraphNode, GraphData } from '@/stores/agent-store';

// Simple 2D Graph visualization (fallback when 3D library is not available)
function Graph2D({ data, onNodeClick }: { data: GraphData; onNodeClick: (node: GraphNode) => void }) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [nodePositions, setNodePositions] = useState<Record<string, { x: number; y: number }>>({});

    useEffect(() => {
        if (!containerRef.current || data.nodes.length === 0) return;

        const width = containerRef.current.clientWidth;
        const height = containerRef.current.clientHeight;
        const centerX = width / 2;
        const centerY = height / 2;
        const radius = Math.min(width, height) * 0.35;

        // Position nodes in a circle
        const positions: Record<string, { x: number; y: number }> = {};
        data.nodes.forEach((node, i) => {
            const angle = (i / data.nodes.length) * 2 * Math.PI - Math.PI / 2;
            positions[node.id] = {
                x: centerX + radius * Math.cos(angle),
                y: centerY + radius * Math.sin(angle),
            };
        });
        setNodePositions(positions);
    }, [data.nodes]);

    const getNodeColor = (type: string) => {
        switch (type) {
            case 'entity': return '#6366f1';
            case 'document': return '#10b981';
            case 'concept': return '#a855f7';
            default: return '#6366f1';
        }
    };

    return (
        <div ref={containerRef} className="w-full h-full relative">
            {/* Edges */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none">
                {data.edges.map((edge, i) => {
                    const source = nodePositions[edge.source];
                    const target = nodePositions[edge.target];
                    if (!source || !target) return null;

                    return (
                        <motion.line
                            key={i}
                            x1={source.x}
                            y1={source.y}
                            x2={target.x}
                            y2={target.y}
                            stroke="rgba(99, 102, 241, 0.3)"
                            strokeWidth="1"
                            initial={{ pathLength: 0, opacity: 0 }}
                            animate={{ pathLength: 1, opacity: 1 }}
                            transition={{ duration: 0.5, delay: i * 0.1 }}
                        />
                    );
                })}
            </svg>

            {/* Nodes */}
            {data.nodes.map((node, i) => {
                const pos = nodePositions[node.id];
                if (!pos) return null;

                return (
                    <motion.button
                        key={node.id}
                        className="absolute flex flex-col items-center gap-1 -translate-x-1/2 -translate-y-1/2"
                        style={{ left: pos.x, top: pos.y }}
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: 'spring', damping: 15, delay: i * 0.05 }}
                        whileHover={{ scale: 1.2 }}
                        onClick={() => onNodeClick(node)}
                    >
                        <div
                            className="w-10 h-10 rounded-full flex items-center justify-center shadow-lg"
                            style={{
                                background: `radial-gradient(circle, ${getNodeColor(node.type)}40, ${getNodeColor(node.type)}20)`,
                                border: `2px solid ${getNodeColor(node.type)}60`,
                                boxShadow: `0 0 20px ${getNodeColor(node.type)}30`,
                            }}
                        >
                            {node.type === 'document' ? (
                                <FileText className="w-4 h-4" style={{ color: getNodeColor(node.type) }} />
                            ) : (
                                <Link2 className="w-4 h-4" style={{ color: getNodeColor(node.type) }} />
                            )}
                        </div>
                        <span className="text-[10px] text-white/60 font-mono max-w-16 truncate">
                            {node.label}
                        </span>
                    </motion.button>
                );
            })}

            {/* Empty state */}
            {data.nodes.length === 0 && (
                <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center">
                        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-white/5 flex items-center justify-center">
                            <Link2 className="w-8 h-8 text-white/20" />
                        </div>
                        <p className="text-sm text-white/30">Knowledge graph will appear here</p>
                        <p className="text-xs text-white/20 mt-1">Ask a question to explore connections</p>
                    </div>
                </div>
            )}
        </div>
    );
}

export function KnowledgeGraph3D() {
    const graphData = useAgentStore((state) => state.graphData);
    const setSelectedNode = useAgentStore((state) => state.setSelectedNode);
    const status = useAgentStore((state) => state.status);

    const handleNodeClick = useCallback((node: GraphNode) => {
        setSelectedNode(node);
    }, [setSelectedNode]);

    return (
        <div className="h-full flex flex-col p-4">
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-xs font-medium text-white/50 uppercase tracking-widest">
                    Knowledge Graph
                </h2>
                <div className="flex items-center gap-2">
                    <span className="text-[10px] text-white/30 font-mono">
                        {graphData.nodes.length} nodes • {graphData.edges.length} edges
                    </span>
                    <button className="p-1 rounded hover:bg-white/5 transition-colors">
                        <Maximize2 className="w-3 h-3 text-white/40" />
                    </button>
                </div>
            </div>

            <div className={cn(
                "flex-1 rounded-xl overflow-hidden",
                "bg-black/20 border border-white/[0.03]",
                status === 'processing' && "ring-1 ring-indigo-500/20"
            )}>
                <Graph2D data={graphData} onNodeClick={handleNodeClick} />
            </div>

            {/* Legend */}
            <div className="flex items-center justify-center gap-4 mt-3">
                <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-indigo-500" />
                    <span className="text-[10px] text-white/40">Entity</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span className="text-[10px] text-white/40">Document</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-purple-500" />
                    <span className="text-[10px] text-white/40">Concept</span>
                </div>
            </div>
        </div>
    );
}

export function SourceInspector() {
    const selectedNode = useAgentStore((state) => state.selectedNode);
    const setSelectedNode = useAgentStore((state) => state.setSelectedNode);
    const sources = useAgentStore((state) => state.sources);

    return (
        <div className="h-full flex flex-col p-4">
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-xs font-medium text-white/50 uppercase tracking-widest">
                    Source Inspector
                </h2>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar">
                <AnimatePresence mode="wait">
                    {selectedNode ? (
                        <motion.div
                            key={selectedNode.id}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="space-y-4"
                        >
                            {/* Node header */}
                            <div className="flex items-start justify-between">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <div
                                            className="w-3 h-3 rounded-full"
                                            style={{
                                                background:
                                                    selectedNode.type === 'entity' ? '#6366f1' :
                                                        selectedNode.type === 'document' ? '#10b981' : '#a855f7',
                                            }}
                                        />
                                        <h3 className="font-medium text-white">{selectedNode.label}</h3>
                                    </div>
                                    <p className="text-xs text-white/40 mt-1 capitalize">
                                        {selectedNode.type}
                                    </p>
                                </div>
                                <button
                                    onClick={() => setSelectedNode(null)}
                                    className="p-1 rounded hover:bg-white/5 transition-colors"
                                >
                                    <X className="w-4 h-4 text-white/40" />
                                </button>
                            </div>

                            {/* Properties */}
                            {selectedNode.properties && Object.keys(selectedNode.properties).length > 0 && (
                                <div className="space-y-2">
                                    <h4 className="text-xs text-white/50 uppercase tracking-wider">Properties</h4>
                                    <div className="space-y-1">
                                        {Object.entries(selectedNode.properties).map(([key, value]) => (
                                            <div key={key} className="flex items-center justify-between py-1 px-2 rounded bg-white/[0.02]">
                                                <span className="text-xs text-white/50 font-mono">{key}</span>
                                                <span className="text-xs text-white/70">{String(value)}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Mock content for documents */}
                            {selectedNode.type === 'document' && (
                                <div className="space-y-2">
                                    <h4 className="text-xs text-white/50 uppercase tracking-wider">Content Preview</h4>
                                    <div className="p-3 rounded-lg bg-white/[0.02] border border-white/[0.04]">
                                        <p className="text-sm text-white/60 leading-relaxed">
                                            This document contains relevant information about the queried topic.
                                            The content has been retrieved based on semantic similarity and graph relationships.
                                        </p>
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    ) : (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="flex flex-col items-center justify-center h-full text-center"
                        >
                            <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center mb-3">
                                <FileText className="w-6 h-6 text-white/20" />
                            </div>
                            <p className="text-sm text-white/30">Select a node to inspect</p>
                            <p className="text-xs text-white/20 mt-1">Click on any graph node</p>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Sources list */}
            {sources.length > 0 && !selectedNode && (
                <div className="mt-4 space-y-2">
                    <h4 className="text-xs text-white/50 uppercase tracking-wider">Retrieved Sources</h4>
                    {sources.map((source) => (
                        <motion.div
                            key={source.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="p-2 rounded-lg bg-white/[0.02] border border-white/[0.04] cursor-pointer hover:bg-white/[0.04] transition-colors"
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-sm text-white/70">[{source.id}] {source.source}</span>
                                <span className="text-xs text-emerald-400/70 font-mono">
                                    {Math.round(source.relevance * 100)}%
                                </span>
                            </div>
                        </motion.div>
                    ))}
                </div>
            )}
        </div>
    );
}
