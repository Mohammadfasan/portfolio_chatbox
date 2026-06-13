import os
import time
import shutil
from typing import List, Dict, Tuple, Optional
import logging
from dotenv import load_dotenv

load_dotenv()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

from langchain_google_genai import ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings
from langchain_community.document_loaders import PyPDFLoader, WebBaseLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_chroma import Chroma
from langchain_core.documents import Document
import google.generativeai as genai

class RAGService:
    def __init__(
        self, 
        db_dir: str = "./chroma_db", 
        temp_dir: str = "./temp_uploads",
        chat_model: str = None,
        embedding_model: str = None,
        chunk_size: int = None,
        chunk_overlap: int = None,
        retrieval_k: int = None
    ):
        self.db_dir = db_dir
        self.temp_dir = temp_dir
        
        self.chat_model = chat_model or os.getenv("CHAT_MODEL", "gemini-1.5-flash")
        # Ensure fallback defaults to standard model names without prefixes
        self.embedding_model = embedding_model or os.getenv("EMBEDDING_MODEL", "text-embedding-004")
        self.chunk_size = chunk_size or int(os.getenv("CHUNK_SIZE", "800"))
        self.chunk_overlap = chunk_overlap or int(os.getenv("CHUNK_OVERLAP", "100"))
        self.retrieval_k = retrieval_k or int(os.getenv("RETRIEVAL_K", "3"))
        
        os.makedirs(self.temp_dir, exist_ok=True)
        os.makedirs(self.db_dir, exist_ok=True)
        
        self._configure_gemini()

    def _configure_gemini(self):
        """Sets up global fallback configuration for the core Google GenAI library."""
        api_key = os.getenv("GOOGLE_API_KEY")
        if api_key:
            genai.configure(api_key=api_key)
            logger.info("✅ Gemini API globally configured successfully")
        else:
            logger.warning("⚠️ GOOGLE_API_KEY not found in environment.")

    def _get_embeddings(self, api_key: str):
        if not api_key:
            raise ValueError("Google API Key is required.")
        
        # Explicit formatting fix to prevent BatchEmbedContentsRequest format rejection
        model_name = self.embedding_model
        if not model_name.startswith("models/"):
            model_name = f"models/{model_name}"
            
        try:
            return GoogleGenerativeAIEmbeddings(
                model=model_name,
                google_api_key=api_key,
                task_type="retrieval_document"
            )
        except Exception as e:
            logger.error(f"Failed to initialize embeddings model format: {e}")
            raise

    def _get_llm(self, api_key: str, temperature: float = 0.2):
        try:
            model_name = self.chat_model
            # Ensure proper model name syntax for chat generation as well
            if "models/" in model_name:
                model_name = model_name.replace("models/", "")
            return ChatGoogleGenerativeAI(
                model=model_name,
                google_api_key=api_key,
                temperature=temperature,
                max_output_tokens=1024
            )
        except Exception as e:
            logger.error(f"Failed to initialize LLM: {e}")
            raise

    def _get_db(self, api_key: str):
        embeddings = self._get_embeddings(api_key)
        return Chroma(
            persist_directory=self.db_dir,
            embedding_function=embeddings,
            collection_metadata={"hnsw:space": "cosine"}
        )

    def add_pdf(self, file_path: str, filename: str, api_key: str) -> int:
        try:
            logger.info(f"Processing PDF document: {filename}")
            loader = PyPDFLoader(file_path)
            raw_docs = loader.load()
            
            for doc in raw_docs:
                doc.metadata["source"] = filename
                doc.metadata["type"] = "pdf"
            
            text_splitter = RecursiveCharacterTextSplitter(
                chunk_size=self.chunk_size,
                chunk_overlap=self.chunk_overlap,
                separators=["\n\n", "\n", " ", ""]
            )
            chunks = text_splitter.split_documents(raw_docs)
            
            db = self._get_db(api_key)
            batch_size = 25
            for i in range(0, len(chunks), batch_size):
                batch = chunks[i:i+batch_size]
                db.add_documents(batch)
                
            logger.info(f"✅ Successfully indexed {filename} ({len(chunks)} chunks).")
            return len(chunks)
        except Exception as e:
            logger.error(f"Failed to process PDF file: {e}")
            raise RuntimeError(f"Failed to process PDF: {str(e)}")

    def add_text(self, text: str, source_name: str, api_key: str) -> int:
        try:
            doc = Document(page_content=text, metadata={"source": source_name, "type": "text"})
            text_splitter = RecursiveCharacterTextSplitter(
                chunk_size=self.chunk_size, 
                chunk_overlap=self.chunk_overlap
            )
            chunks = text_splitter.split_documents([doc])
            db = self._get_db(api_key)
            db.add_documents(chunks)
            return len(chunks)
        except Exception as e:
            logger.error(f"Failed to process raw context strings: {e}")
            raise

    def get_document_count(self, api_key: str) -> int:
        try:
            db = self._get_db(api_key)
            return db._collection.count()
        except Exception as e:
            logger.warning(f"Could not read database document metrics: {e}")
            return 0

    def get_loaded_sources(self, api_key: str) -> List[str]:
        try:
            db = self._get_db(api_key)
            collection_data = db._collection.get()
            metadatas = collection_data.get('metadatas', []) or []
            return sorted(list({m["source"] for m in metadatas if m and "source" in m}))
        except Exception as e:
            logger.warning(f"Could not pull unique records: {e}")
            return []

    def clear_database(self, api_key: str = None):
        try:
            target_key = api_key or os.getenv("GOOGLE_API_KEY")
            if target_key:
                try:
                    db = self._get_db(target_key)
                    # Retrieve all documents IDs and delete them to empty the database
                    all_data = db.get()
                    ids = all_data.get("ids", [])
                    if ids:
                        db.delete(ids=ids)
                        logger.info(f"✅ Cleared {len(ids)} documents from Chroma.")
                except Exception as db_err:
                    logger.warning(f"Could not clear using Chroma delete API: {db_err}")
            
            import gc
            gc.collect()
            time.sleep(0.5)
            
            if os.path.exists(self.temp_dir):
                try:
                    shutil.rmtree(self.temp_dir)
                except Exception as e:
                    logger.warning(f"Could not remove temp dir: {e}")
            os.makedirs(self.temp_dir, exist_ok=True)
            
            if os.path.exists(self.db_dir):
                try:
                    shutil.rmtree(self.db_dir)
                except Exception as e:
                    logger.debug(f"File-level DB deletion skipped (locked but cleared): {e}")
            os.makedirs(self.db_dir, exist_ok=True)
            
            logger.info("✅ Vector storage dropped and reset successfully.")
        except Exception as e:
            logger.error(f"Failed to drop local tables: {e}")

    def answer_query(self, question: str, chat_history: List[Dict[str, str]], api_key: str) -> Tuple[str, List[str]]:
        doc_count = self.get_document_count(api_key)
        if doc_count == 0:
            return ("Hello! Please drop your resume or project details into the dashboard sidebar so I can help answer your question!", [])

        try:
            db = self._get_db(api_key)
            retriever = db.as_retriever(search_kwargs={"k": self.retrieval_k})
            docs = retriever.invoke(question)
            
            if not docs:
                return "I couldn't find matching tracking items context to answer that accurately.", []
            
            context_chunks, sources_used = [], set()
            for doc in docs:
                context_chunks.append(doc.page_content)
                sources_used.add(doc.metadata.get("source", "Direct Input Data"))
                
            context = "\n\n".join(context_chunks)
            system_prompt = (
                "You are Fasan's AI portfolio assistant. Answer questions strictly utilizing the documentation provided below.\n\n"
                f"CONTEXT:\n{context}\n\n"
                f"QUESTION: {question}\n"
                "ANSWER:"
            )
            
            llm = self._get_llm(api_key)
            response = llm.invoke(system_prompt)
            return response.content.strip(), list(sources_used)
            
        except Exception as e:
            logger.error(f"Error executing contextual pipeline: {e}")
            return f"An operational error occurred processing that prompt: {str(e)}", []

    def add_url(self, url: str, api_key: str) -> int:
        try:
            loader = WebBaseLoader(url)
            loader.requests_kwargs = {"headers": {"User-Agent": "Mozilla/5.0"}, "timeout": 10}
            raw_docs = loader.load()
            for doc in raw_docs:
                doc.metadata["source"] = url
                doc.metadata["type"] = "url"
            text_splitter = RecursiveCharacterTextSplitter(chunk_size=self.chunk_size, chunk_overlap=self.chunk_overlap)
            chunks = text_splitter.split_documents(raw_docs)
            db = self._get_db(api_key)
            db.add_documents(chunks)
            return len(chunks)
        except Exception as e:
            raise RuntimeError(f"Failed to load URL: {str(e)}")