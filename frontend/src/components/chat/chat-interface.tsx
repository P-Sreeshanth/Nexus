'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Sparkles, User, Bot, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAgentStore, Message } from '@/stores/agent-store';

interface MessageBubbleProps {
    message: Message;
    index: number;
}

function MessageBubble({ message, index }: MessageBubbleProps) {
    const isUser = message.role === 'user';

    return (
        <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
                type: 'spring',
                damping: 20,
                stiffness: 300,
                delay: index * 0.05,
            }}
            className={cn(
                "flex gap-3 p-4 rounded-xl",
                isUser
                    ? "bg-indigo-500/10 border border-indigo-500/20"
                    : "bg-white/[0.02] border border-white/[0.04]"
            )}
        >
            <div
                className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
                    isUser ? "bg-indigo-500/20" : "bg-emerald-500/20"
                )}
            >
                {isUser ? (
                    <User className="w-4 h-4 text-indigo-400" />
                ) : (
                    <Bot className="w-4 h-4 text-emerald-400" />
                )}
            </div>

            <div className="flex-1 min-w-0">
                <p className="text-sm text-white/90 leading-relaxed whitespace-pre-wrap">
                    {message.content}
                </p>

                {/* Citations */}
                {message.citations && message.citations.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3">
                        {message.citations.map((citation) => (
                            <motion.button
                                key={citation.id}
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                className="px-2 py-1 text-xs font-mono bg-indigo-500/10 text-indigo-300 rounded border border-indigo-500/20 hover:bg-indigo-500/20 transition-colors"
                            >
                                [{citation.id}] {citation.source}
                            </motion.button>
                        ))}
                    </div>
                )}
            </div>
        </motion.div>
    );
}

function StreamingBubble() {
    const streamingContent = useAgentStore((state) => state.streamingContent);

    if (!streamingContent) return null;

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex gap-3 p-4 rounded-xl bg-white/[0.02] border border-white/[0.04]"
        >
            <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-emerald-500/20">
                <Bot className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="flex-1">
                <p className="text-sm text-white/90 leading-relaxed whitespace-pre-wrap">
                    {streamingContent}
                    <span className="inline-block w-2 h-4 bg-indigo-400 ml-1 animate-pulse" />
                </p>
            </div>
        </motion.div>
    );
}

function TypingIndicator() {
    const status = useAgentStore((state) => state.status);

    if (status !== 'processing') return null;

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center gap-2 text-white/50 text-sm"
        >
            <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
            <span>NEXUS is thinking...</span>
        </motion.div>
    );
}

export function ChatInterface() {
    const messages = useAgentStore((state) => state.messages);
    const streamingContent = useAgentStore((state) => state.streamingContent);
    const status = useAgentStore((state) => state.status);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, streamingContent]);

    return (
        <div className="h-full flex flex-col p-4">
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-xs font-medium text-white/50 uppercase tracking-widest">
                    Conversation
                </h2>
                <span className="text-[10px] text-white/30 font-mono">
                    {messages.length} messages
                </span>
            </div>

            <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar"
            >
                <AnimatePresence mode="popLayout">
                    {messages.map((message, i) => (
                        <MessageBubble key={message.id} message={message} index={i} />
                    ))}
                </AnimatePresence>

                <StreamingBubble />

                <AnimatePresence>
                    {status === 'processing' && !streamingContent && <TypingIndicator />}
                </AnimatePresence>
            </div>
        </div>
    );
}

export function CommandInput() {
    const [input, setInput] = useState('');
    const status = useAgentStore((state) => state.status);
    const addMessage = useAgentStore((state) => state.addMessage);
    const setStatus = useAgentStore((state) => state.setStatus);
    const resetTrace = useAgentStore((state) => state.resetTrace);
    const updateTraceNode = useAgentStore((state) => state.updateTraceNode);
    const appendStreamingContent = useAgentStore((state) => state.appendStreamingContent);
    const finalizeStreaming = useAgentStore((state) => state.finalizeStreaming);
    const clearStreamingContent = useAgentStore((state) => state.clearStreamingContent);
    const setGraphData = useAgentStore((state) => state.setGraphData);

    const isProcessing = status === 'processing';

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isProcessing) return;

        const userMessage = input.trim();
        setInput('');

        // Add user message
        addMessage({
            id: Date.now().toString(),
            role: 'user',
            content: userMessage,
            timestamp: Date.now(),
        });

        // Reset trace and start processing
        resetTrace();
        setStatus('processing');
        clearStreamingContent();

        try {
            // Connect to SSE stream
            const response = await fetch('http://localhost:8000/api/chat/stream', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ query: userMessage }),
            });

            if (!response.body) throw new Error('No response body');

            const reader = response.body.getReader();
            const decoder = new TextDecoder();

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value);
                const lines = chunk.split('\n');

                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        try {
                            const data = JSON.parse(line.slice(6));

                            switch (data.event) {
                                case 'node_enter':
                                    updateTraceNode(
                                        data.node === 'Input' ? '1' :
                                            data.node === 'Decompose' ? '2' :
                                                data.node === 'Graph_Retrieve' ? '3' :
                                                    data.node === 'Vector_Retrieve' ? '4' :
                                                        data.node === 'Grade' ? '5' :
                                                            data.node === 'Generate' ? '6' : '1',
                                        { status: 'active' }
                                    );
                                    break;

                                case 'node_exit':
                                    updateTraceNode(
                                        data.node === 'Input' ? '1' :
                                            data.node === 'Decompose' ? '2' :
                                                data.node === 'Graph_Retrieve' ? '3' :
                                                    data.node === 'Vector_Retrieve' ? '4' :
                                                        data.node === 'Grade' ? '5' :
                                                            data.node === 'Generate' ? '6' : '1',
                                        { status: 'complete', duration_ms: data.duration_ms, metadata: data.metadata }
                                    );
                                    break;

                                case 'token':
                                    appendStreamingContent(data.content);
                                    break;

                                case 'graph_update':
                                    setGraphData(data.data);
                                    break;

                                case 'done':
                                    finalizeStreaming();
                                    setStatus('complete');
                                    break;
                            }
                        } catch {
                            // Skip invalid JSON
                        }
                    }
                }
            }
        } catch (error) {
            console.error('Stream error:', error);
            // Demo mode: simulate response
            simulateDemo(userMessage);
        }
    };

    const simulateDemo = async (query: string) => {
        // Simulate agent trace
        const nodes = ['1', '2', '3', '4', '5', '6'];
        for (const nodeId of nodes) {
            await new Promise((r) => setTimeout(r, 300));
            updateTraceNode(nodeId, { status: 'active' });
            await new Promise((r) => setTimeout(r, 400));
            updateTraceNode(nodeId, {
                status: 'complete',
                duration_ms: Math.floor(Math.random() * 200) + 100,
                metadata: nodeId === '3' ? { nodes_found: 12 } :
                    nodeId === '4' ? { docs_found: 5 } :
                        nodeId === '5' ? { passed: true } : undefined
            });
        }

        // Simulate streaming response
        const response = `Based on the knowledge graph analysis of your query "${query}", I found several relevant connections.

The graph reveals **12 interconnected nodes** spanning concepts related to your question. Key entities include documentation references, API specifications, and related architectural patterns.

**Key Findings:**
1. The primary concept links to 3 supporting documents [1]
2. Secondary relationships show pattern connections [2]
3. Vector similarity identified 5 highly relevant passages [3]

This synthesis combines both graph traversal and semantic search for comprehensive coverage.`;

        for (const char of response) {
            await new Promise((r) => setTimeout(r, 15));
            appendStreamingContent(char);
        }

        finalizeStreaming();
        setStatus('complete');

        // Set demo graph data
        setGraphData({
            nodes: [
                { id: '1', label: 'Query', type: 'concept' },
                { id: '2', label: 'API Docs', type: 'document' },
                { id: '3', label: 'Architecture', type: 'concept' },
                { id: '4', label: 'Patterns', type: 'entity' },
                { id: '5', label: 'Reference', type: 'document' },
            ],
            edges: [
                { source: '1', target: '2', relationship: 'relates_to' },
                { source: '1', target: '3', relationship: 'describes' },
                { source: '3', target: '4', relationship: 'implements' },
                { source: '2', target: '5', relationship: 'references' },
            ],
        });
    };

    return (
        <motion.form
            onSubmit={handleSubmit}
            className="relative"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
        >
            <div className="relative flex items-center">
                <div className="absolute left-4 text-indigo-400">
                    <Sparkles className="w-5 h-5" />
                </div>

                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask anything about your knowledge base..."
                    disabled={isProcessing}
                    className={cn(
                        "w-full pl-12 pr-14 py-4 rounded-2xl",
                        "bg-white/[0.03] backdrop-blur-xl",
                        "border border-white/[0.06]",
                        "text-white placeholder-white/30",
                        "focus:outline-none focus:border-indigo-500/30",
                        "focus:shadow-[0_0_20px_rgba(99,102,241,0.1)]",
                        "transition-all duration-300",
                        "text-sm",
                        isProcessing && "opacity-50 cursor-not-allowed"
                    )}
                />

                <button
                    type="submit"
                    disabled={!input.trim() || isProcessing}
                    className={cn(
                        "absolute right-3 p-2 rounded-xl",
                        "bg-indigo-500/20 text-indigo-400",
                        "hover:bg-indigo-500/30 transition-colors",
                        "disabled:opacity-30 disabled:cursor-not-allowed"
                    )}
                >
                    {isProcessing ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                        <Send className="w-5 h-5" />
                    )}
                </button>
            </div>
        </motion.form>
    );
}
