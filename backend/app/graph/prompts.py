# Agent prompts for each node

INPUT_ANALYSIS_PROMPT = """Analyze this user query and determine how to best answer it.

Query: {query}

Provide a brief analysis of:
1. Main intent of the query
2. Key entities or concepts to search for
3. Whether this requires graph traversal, vector search, or both

Return your analysis as a JSON object:
{{
    "intent": "description of user intent",
    "entities": ["entity1", "entity2"],
    "search_type": "graph" | "vector" | "hybrid"
}}"""


DECOMPOSE_PROMPT = """Break down this query into focused sub-queries for retrieval.

Query: {query}

If the query is simple, return it as-is in a list.
If complex, break it into 2-3 focused sub-queries that together cover the full scope.

Return JSON: {{"sub_queries": ["query1", "query2"]}}"""


CYPHER_GENERATION_PROMPT = """Generate a Cypher query to search the knowledge graph.

User Query: {query}

Available node types: Document, Entity, Concept
Available relationships: RELATES_TO, DESCRIBES, REFERENCES, CONTAINS

Generate a Cypher query that finds relevant nodes and their connections.
Return only the Cypher query, nothing else.

Example:
MATCH (n)-[r]-(m) 
WHERE n.name CONTAINS $search_term OR n.content CONTAINS $search_term
RETURN n, r, m LIMIT 20"""


GRADE_DOCUMENTS_PROMPT = """You are a relevance grader. Evaluate if the retrieved context can answer the query.

Query: {query}

Retrieved Context:
{context}

Score the relevance from 0.0 to 1.0:
- 0.0-0.3: Irrelevant, cannot answer the query
- 0.4-0.6: Partially relevant, might help
- 0.7-1.0: Highly relevant, can answer the query

Return JSON:
{{
    "score": 0.85,
    "reasoning": "Brief explanation of the score",
    "sufficient": true/false
}}"""


REWRITE_QUERY_PROMPT = """The current query didn't retrieve relevant information.

Original Query: {query}
Grade Reasoning: {reasoning}

Rewrite the query to be more specific or try alternative phrasings.
Consider:
1. Using different keywords
2. Being more specific about what you're looking for
3. Breaking down the question differently

Return only the rewritten query, nothing else."""


GENERATE_ANSWER_PROMPT = """You are NEXUS, an advanced knowledge assistant powered by graph intelligence.

User Query: {query}

Knowledge Graph Context:
{graph_context}

Document Context:
{doc_context}

Instructions:
1. Answer the query comprehensively using the provided context
2. Use inline citations [1], [2], etc. referencing specific sources
3. If the graph reveals relationships, explain the connections
4. Be precise and accurate
5. If context is insufficient, acknowledge limitations

Provide a clear, well-structured response."""
