import os
import aiofiles
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List

from app.core.database import get_db
from app.core.security import require_admin, get_current_user
from app.core.config import settings
from app.models.user import User, Document
from app.schemas.schemas import DocumentOut
from app.services.embedding_service import get_embedding_service
from app.services.activity_service import log_activity

router = APIRouter(prefix="/documents", tags=["Documents"])

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


@router.post("/", response_model=DocumentOut, status_code=201)
async def upload_document(
    title: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Admin only: upload a .txt or .pdf document and index it for semantic search."""
    # Accept .txt and .pdf by filename extension (don't rely on content_type, it varies by OS)
    filename_lower = file.filename.lower()
    if not (filename_lower.endswith(".txt") or filename_lower.endswith(".pdf")):
        raise HTTPException(status_code=400, detail="Only .txt and .pdf files are supported")

    content_bytes = await file.read()
    if len(content_bytes) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File too large (max 10 MB)")

    # Extract text content
    content_text = ""
    if filename_lower.endswith(".pdf"):
        try:
            import io
            # Try to extract text from PDF using basic method
            content_text = _extract_pdf_text(content_bytes)
        except Exception:
            # Fallback: treat raw bytes as text
            content_text = content_bytes.decode("utf-8", errors="ignore")
    else:
        try:
            content_text = content_bytes.decode("utf-8", errors="ignore")
        except Exception:
            raise HTTPException(status_code=400, detail="Could not read file as text")

    if not content_text.strip():
        raise HTTPException(status_code=400, detail="File appears to be empty or unreadable")

    # Save file to disk
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    safe_filename = f"{admin.id}_{file.filename.replace(' ', '_')}"
    file_path = os.path.join(settings.UPLOAD_DIR, safe_filename)

    async with aiofiles.open(file_path, "w", encoding="utf-8") as f:
        await f.write(content_text)

    # Save metadata to MySQL
    doc = Document(
        title=title,
        filename=file.filename,
        file_path=file_path,
        content=content_text[:5000],
        uploaded_by=admin.id,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    # Index in ChromaDB
    embedding_svc = get_embedding_service()
    embedding_svc.add_document(doc.id, title, content_text)

    log_activity(db, admin.id, "document_upload", f"Uploaded '{title}' (id={doc.id})")

    return DocumentOut(
        id=doc.id,
        title=doc.title,
        filename=doc.filename,
        uploaded_by=doc.uploaded_by,
        created_at=doc.created_at,
    )


@router.get("/", response_model=List[DocumentOut])
def list_documents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all documents — accessible by any authenticated user."""
    try:
        docs = db.query(Document).order_by(Document.created_at.desc()).all()
        return [
            DocumentOut(
                id=d.id,
                title=d.title,
                filename=d.filename,
                uploaded_by=d.uploaded_by,
                created_at=d.created_at,
            )
            for d in docs
        ]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")


@router.delete("/{doc_id}", status_code=204)
def delete_document(
    doc_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Admin only: delete a document and remove from vector store."""
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    embedding_svc = get_embedding_service()
    embedding_svc.delete_document(doc_id)

    if os.path.exists(doc.file_path):
        os.remove(doc.file_path)

    db.delete(doc)
    db.commit()


def _extract_pdf_text(pdf_bytes: bytes) -> str:
    """Basic PDF text extraction without external libs — reads embedded text stream."""
    try:
        import re
        text = pdf_bytes.decode("latin-1", errors="ignore")
        # Extract text between BT and ET markers (PDF text blocks)
        matches = re.findall(r'BT(.*?)ET', text, re.DOTALL)
        extracted = []
        for block in matches:
            # Find string literals in parentheses
            strings = re.findall(r'\((.*?)\)', block)
            for s in strings:
                cleaned = s.replace('\\n', '\n').replace('\\r', '\r').replace('\\t', '\t')
                if cleaned.strip():
                    extracted.append(cleaned)
        result = ' '.join(extracted)
        # If extraction got nothing useful, fall back to raw decode
        if len(result.strip()) < 50:
            result = pdf_bytes.decode("utf-8", errors="ignore")
        return result
    except Exception:
        return pdf_bytes.decode("utf-8", errors="ignore")