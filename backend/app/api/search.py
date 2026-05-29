from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User, Document, SearchLog
from app.schemas.schemas import SearchRequest, SearchResponse, SearchResult
from app.services.embedding_service import get_embedding_service
from app.services.activity_service import log_activity

router = APIRouter(prefix="/search", tags=["Search"])


@router.post("/", response_model=SearchResponse)
def semantic_search(
    payload: SearchRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Semantic search across uploaded documents.
    Uses sentence-transformer embeddings + ChromaDB vector similarity.
    Returns top-k most relevant document chunks.
    """
    if not payload.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty")

    # Log search query for analytics
    search_log = SearchLog(query=payload.query.strip(), user_id=current_user.id)
    db.add(search_log)
    db.commit()

    log_activity(db, current_user.id, "search", f"Query: '{payload.query}'")

    # Perform semantic search
    embedding_svc = get_embedding_service()
    raw_results = embedding_svc.search(payload.query, top_k=payload.top_k)

    if not raw_results:
        return SearchResponse(query=payload.query, results=[])

    # Enrich results with DB metadata
    results = []
    for r in raw_results:
        doc = db.query(Document).filter(Document.id == r["doc_id"]).first()
        if doc:
            results.append(
                SearchResult(
                    document_id=doc.id,
                    title=doc.title,
                    content_snippet=r["snippet"],
                    score=r["score"],
                )
            )

    return SearchResponse(query=payload.query, results=results)
