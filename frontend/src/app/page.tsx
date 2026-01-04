'use client';

import dynamic from 'next/dynamic';
import { GlassPanel } from '@/components/glass-panel';
import { AgentTrace } from '@/components/agent-trace';
import { CommandInput } from '@/components/chat/chat-interface';
import { KnowledgeGraph3D, SourceInspector } from '@/components/graph/knowledge-graph';
import { DocumentUpload } from '@/components/document-upload';
import { useAgentStore } from '@/stores/agent-store';
import { motion } from 'framer-motion';
import { Hexagon, Sparkles } from 'lucide-react';

// Dynamically import Three.js component (avoid SSR issues)
const KnowledgeCloud = dynamic(
  () => import('@/components/three/knowledge-cloud').then((mod) => mod.KnowledgeCloud),
  { ssr: false }
);

export default function Home() {
  const status = useAgentStore((state) => state.status);
  const isProcessing = status === 'processing';

  return (
    <main className="h-screen w-screen bg-[#050505] overflow-hidden relative">
      {/* Three.js Background */}
      <KnowledgeCloud />

      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="absolute top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-4"
      >
        <div className="flex items-center gap-3">
          <div className="relative">
            <Hexagon className="w-8 h-8 text-indigo-500" strokeWidth={1.5} />
            <Sparkles className="w-4 h-4 text-indigo-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight gradient-text">NEXUS</h1>
            <p className="text-[10px] text-white/40 tracking-widest uppercase">Agentic GraphRAG</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${isProcessing ? 'bg-indigo-500 animate-pulse' : 'bg-emerald-500'}`} />
            <span className="text-xs text-white/50">
              {isProcessing ? 'Processing' : 'Ready'}
            </span>
          </div>
        </div>
      </motion.header>

      {/* Bento Grid */}
      <div className="relative z-10 h-full pt-16 pb-24 px-4">
        <div className="h-full grid grid-cols-12 grid-rows-12 gap-3">

          {/* Agent Trace - Left Column */}
          <GlassPanel
            className="col-span-2 row-span-8"
            isActive={isProcessing}
            delay={0}
          >
            <AgentTrace />
          </GlassPanel>

          {/* 3D Knowledge Graph - Hero Tile (expanded) */}
          <GlassPanel
            className="col-span-10 row-span-8"
            isActive={isProcessing}
            delay={1}
          >
            <KnowledgeGraph3D />
          </GlassPanel>

          {/* Source Inspector - Bottom Left (expanded) */}
          <GlassPanel className="col-span-5 row-span-4" delay={2}>
            <SourceInspector />
          </GlassPanel>

          {/* AI Response Panel - Bottom Right (expanded) */}
          <GlassPanel className="col-span-7 row-span-4" delay={3}>
            <AIResponsePanel />
          </GlassPanel>

        </div>
      </div>

      {/* Floating Command Input */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-full max-w-2xl px-4 z-50">
        <CommandInput />
      </div>

      {/* Document Upload Button */}
      <DocumentUpload />
    </main>
  );
}

function AIResponsePanel() {
  const streamingContent = useAgentStore((state) => state.streamingContent);
  const messages = useAgentStore((state) => state.messages);
  const status = useAgentStore((state) => state.status);

  const lastAIMessage = messages.filter((m) => m.role === 'assistant').pop();

  return (
    <div className="h-full flex flex-col p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xs font-medium text-white/50 uppercase tracking-widest">
          AI Response
        </h2>
        {status === 'processing' && (
          <span className="text-[10px] text-indigo-400 font-mono animate-pulse">
            Generating...
          </span>
        )}
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {streamingContent ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="prose prose-invert prose-sm max-w-none"
          >
            <p className="text-sm text-white/80 leading-relaxed whitespace-pre-wrap">
              {streamingContent}
              <span className="inline-block w-2 h-4 bg-indigo-400 ml-1 animate-pulse" />
            </p>
          </motion.div>
        ) : lastAIMessage ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="prose prose-invert prose-sm max-w-none"
          >
            <p className="text-sm text-white/80 leading-relaxed whitespace-pre-wrap">
              {lastAIMessage.content}
            </p>
          </motion.div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center mb-3">
              <Sparkles className="w-6 h-6 text-white/20" />
            </div>
            <p className="text-sm text-white/30">AI response will appear here</p>
            <p className="text-xs text-white/20 mt-1">Ask a question to get started</p>
          </div>
        )}
      </div>
    </div>
  );
}
