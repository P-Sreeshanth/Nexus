from typing import TypedDict, Literal, List, Optional, Any
from dataclasses import dataclass


class GraphContext(TypedDict):
    """Graph retrieval results from Neo4j."""
    nodes: List[dict]
    edges: List[dict]
    query_used: str


class Document(TypedDict):
    """Retrieved document chunk."""
    id: str
    content: str
    source: str
    score: float
    metadata: Optional[dict]


class TraceEvent(TypedDict):
    """Event emitted during agent execution."""
    event: Literal["node_enter", "node_exit", "token", "graph_update", "error", "done"]
    node: Optional[str]
    content: Optional[str]
    data: Optional[dict]
    duration_ms: Optional[int]
    timestamp: float


class AgentState(TypedDict):
    """LangGraph agent state schema."""
    
    # Input
    query: str
    session_id: str
    
    # Decomposition
    sub_queries: List[str]
    
    # Retrieval
    graph_context: Optional[GraphContext]
    vector_docs: List[Document]
    
    # Grading
    relevance_score: float
    grade_reasoning: str
    is_relevant: bool
    
    # Control flow
    rewrite_count: int
    current_node: str
    
    # Output
    final_answer: Optional[str]
    citations: List[dict]
    
    # Trace events
    trace_events: List[TraceEvent]
