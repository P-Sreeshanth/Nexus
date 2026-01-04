import { create } from 'zustand';

export type AgentStatus = 'idle' | 'processing' | 'complete' | 'error';
export type NodeStatus = 'pending' | 'active' | 'complete' | 'error' | 'skipped';

export interface TraceNode {
    id: string;
    name: string;
    status: NodeStatus;
    duration_ms?: number;
    metadata?: Record<string, unknown>;
    timestamp?: number;
}

export interface Message {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    citations?: Citation[];
    timestamp: number;
}

export interface Citation {
    id: number;
    source: string;
    snippet: string;
    relevance: number;
}

export interface GraphNode {
    id: string;
    label: string;
    type: 'entity' | 'document' | 'concept';
    properties?: Record<string, unknown>;
}

export interface GraphEdge {
    source: string;
    target: string;
    relationship: string;
    weight?: number;
}

export interface GraphData {
    nodes: GraphNode[];
    edges: GraphEdge[];
}

interface AgentState {
    // Agent status
    status: AgentStatus;
    currentNode: string | null;

    // Trace
    trace: TraceNode[];

    // Chat
    messages: Message[];
    streamingContent: string;

    // Graph
    graphData: GraphData;
    selectedNode: GraphNode | null;

    // Sources
    sources: Citation[];
    selectedSource: Citation | null;

    // Actions
    setStatus: (status: AgentStatus) => void;
    setCurrentNode: (node: string | null) => void;
    addTraceNode: (node: TraceNode) => void;
    updateTraceNode: (id: string, updates: Partial<TraceNode>) => void;
    resetTrace: () => void;

    addMessage: (message: Message) => void;
    appendStreamingContent: (content: string) => void;
    finalizeStreaming: () => void;
    clearStreamingContent: () => void;

    setGraphData: (data: GraphData) => void;
    setSelectedNode: (node: GraphNode | null) => void;

    setSources: (sources: Citation[]) => void;
    setSelectedSource: (source: Citation | null) => void;

    reset: () => void;
}

const initialNodes: TraceNode[] = [
    { id: '1', name: 'Input', status: 'pending' },
    { id: '2', name: 'Decompose', status: 'pending' },
    { id: '3', name: 'Graph_Retrieve', status: 'pending' },
    { id: '4', name: 'Vector_Retrieve', status: 'pending' },
    { id: '5', name: 'Grade', status: 'pending' },
    { id: '6', name: 'Generate', status: 'pending' },
];

export const useAgentStore = create<AgentState>((set, get) => ({
    status: 'idle',
    currentNode: null,
    trace: initialNodes,
    messages: [],
    streamingContent: '',
    graphData: { nodes: [], edges: [] },
    selectedNode: null,
    sources: [],
    selectedSource: null,

    setStatus: (status) => set({ status }),
    setCurrentNode: (currentNode) => set({ currentNode }),

    addTraceNode: (node) => set((state) => ({
        trace: [...state.trace, node]
    })),

    updateTraceNode: (id, updates) => set((state) => ({
        trace: state.trace.map((node) =>
            node.id === id ? { ...node, ...updates } : node
        )
    })),

    resetTrace: () => set({ trace: initialNodes.map(n => ({ ...n, status: 'pending' as NodeStatus })) }),

    addMessage: (message) => set((state) => ({
        messages: [...state.messages, message]
    })),

    appendStreamingContent: (content) => set((state) => ({
        streamingContent: state.streamingContent + content
    })),

    finalizeStreaming: () => {
        const state = get();
        if (state.streamingContent) {
            set({
                messages: [...state.messages, {
                    id: Date.now().toString(),
                    role: 'assistant',
                    content: state.streamingContent,
                    citations: state.sources,
                    timestamp: Date.now()
                }],
                streamingContent: ''
            });
        }
    },

    clearStreamingContent: () => set({ streamingContent: '' }),

    setGraphData: (graphData) => set({ graphData }),
    setSelectedNode: (selectedNode) => set({ selectedNode }),

    setSources: (sources) => set({ sources }),
    setSelectedSource: (selectedSource) => set({ selectedSource }),

    reset: () => set({
        status: 'idle',
        currentNode: null,
        trace: initialNodes.map(n => ({ ...n, status: 'pending' as NodeStatus })),
        streamingContent: '',
        graphData: { nodes: [], edges: [] },
        selectedNode: null,
        sources: [],
        selectedSource: null
    })
}));
