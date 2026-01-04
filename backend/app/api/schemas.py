from pydantic import BaseModel
from typing import Optional, List


class ChatRequest(BaseModel):
    """Request body for chat endpoint."""
    query: str
    session_id: Optional[str] = "default"


class ChatResponse(BaseModel):
    """Response body for chat endpoint."""
    answer: str
    citations: List[dict]
    graph_data: Optional[dict] = None


class GraphNode(BaseModel):
    """Node in the knowledge graph."""
    id: str
    label: str
    type: str  # entity, document, concept
    properties: Optional[dict] = None


class GraphEdge(BaseModel):
    """Edge in the knowledge graph."""
    source: str
    target: str
    relationship: str
    weight: Optional[float] = None


class GraphData(BaseModel):
    """Full graph response."""
    nodes: List[GraphNode]
    edges: List[GraphEdge]


class HealthResponse(BaseModel):
    """Health check response."""
    status: str
    components: dict
    version: str
