# 📄 AI PDF Chat Assistant (RAG)

A full-stack Node.js app that lets you upload PDF documents and chat with them using Retrieval Augmented Generation (RAG).

## Features
- PDF Upload & text extraction
- Text chunking with configurable size & overlap
- Embeddings generation (OpenAI or Gemini)
- Vector DB storage (ChromaDB locally, Pinecone in production)
- Semantic search & relevant chunk retrieval
- LLM answer generation with context
- Persistent chat history per session
- Clean web UI

## Tech Stack
- **Node.js** + **Express.js** — REST API server
- **LangChain** — orchestration layer
- **OpenAI / Gemini** — embeddings & LLM
- **Pinecone** (production) / **ChromaDB** (local) — vector store
- **Multer** — file upload handling
- **pdf-parse** — PDF text extraction

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Edit .env with your API keys
```

### 3. Start ChromaDB (local dev)
```bash
# Using Docker
docker run -p 8000:8000 chromadb/chroma
```

### 4. Run the server
```bash
npm run dev     # development (with nodemon)
npm start       # production
```

Open http://localhost:3000

## API Endpoints

### PDF
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/pdf/upload` | Upload & index a PDF (multipart `pdf` field) |
| GET | `/api/pdf/documents` | List all indexed documents |
| DELETE | `/api/pdf/:documentId` | Remove a document |

### Chat
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/chat/message` | Send a question, receive RAG answer |
| GET | `/api/chat/history/:sessionId` | Get chat history |
| DELETE | `/api/chat/history/:sessionId` | Clear chat history |
| GET | `/api/chat/sessions` | List all sessions |

### Chat Message Body
```json
{
  "documentId": "uuid",
  "question": "What is this document about?",
  "sessionId": "optional-session-id"
}
```

## Architecture
```
PDF Upload → Extract Text → Chunk Text → Generate Embeddings
                                              ↓
                                      Vector DB (Chroma/Pinecone)
                                              ↓
User Question → Embed Query → Retrieve Relevant Chunks (RAG)
                                              ↓
                              LLM (OpenAI/Gemini) → Answer
```

## Switching Providers
Set in `.env`:
```
LLM_PROVIDER=gemini    # or openai
VECTOR_DB=pinecone     # or chroma
```
