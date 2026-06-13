import React, { useState, useRef, useEffect } from 'react';
import { useApiKey } from '../contexts/ApiKeyContext';
import { uploadPDF, addTextSource, addUrlSource, getStatus, clearDatabase } from '../services/api';
import toast from 'react-hot-toast';
import { 
  KeyIcon, 
  DocumentArrowUpIcon, 
  DocumentTextIcon,
  GlobeAltIcon,
  ServerIcon,
  TrashIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PlusIcon
} from '@heroicons/react/24/outline';

const Sidebar = ({ collapsed, onToggle }) => {
  const { apiKey, saveApiKey } = useApiKey();
  const [inputKey, setInputKey] = useState(apiKey);
  const [sources, setSources] = useState([]);
  const [sourceCount, setSourceCount] = useState(0);
  const [backendHasKey, setBackendHasKey] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [addingText, setAddingText] = useState(false);
  const [loadingUrl, setLoadingUrl] = useState(false);
  const [showTextForm, setShowTextForm] = useState(false);
  const [showUrlForm, setShowUrlForm] = useState(false);
  const [textName, setTextName] = useState('');
  const [textContent, setTextContent] = useState('');
  const [urlInput, setUrlInput] = useState('');
  
  const fileInputRef = useRef(null);
  
  useEffect(() => {
    loadStatus();
    const interval = setInterval(loadStatus, 30000);
    return () => clearInterval(interval);
  }, [apiKey]);
  
  const loadStatus = async () => {
    try {
      const data = await getStatus(apiKey);
      setSources(data.sources || []);
      setSourceCount(data.sources?.length || 0);
      setBackendHasKey(data.has_key);
    } catch (error) {
      console.error('Failed to load status:', error);
    }
  };
  
  const handleSaveKey = () => {
    saveApiKey(inputKey);
    toast.success('API Key saved successfully');
  };
  
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    if (!apiKey && !backendHasKey) {
      toast.error('Please save your API key first');
      return;
    }
    
    setUploading(true);
    const loadingToast = toast.loading(`Uploading ${file.name}...`);
    
    try {
      const result = await uploadPDF(file, apiKey);
      toast.success(result.message, { id: loadingToast });
      await loadStatus();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Upload failed', { id: loadingToast });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };
  
  const handleAddText = async (e) => {
    e.preventDefault();
    
    if (!textContent.trim()) {
      toast.error('Please enter text content');
      return;
    }
    
    if (!apiKey && !backendHasKey) {
      toast.error('Please save your API key first');
      return;
    }
    
    setAddingText(true);
    const loadingToast = toast.loading('Adding text to knowledge base...');
    
    try {
      const result = await addTextSource(textContent, textName || 'Custom Text', apiKey);
      toast.success(result.message, { id: loadingToast });
      setTextName('');
      setTextContent('');
      setShowTextForm(false);
      await loadStatus();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add text', { id: loadingToast });
    } finally {
      setAddingText(false);
    }
  };
  
  const handleAddUrl = async (e) => {
    e.preventDefault();
    
    if (!urlInput) {
      toast.error('Please enter a URL');
      return;
    }
    
    if (!urlInput.startsWith('http://') && !urlInput.startsWith('https://')) {
      toast.error('URL must start with http:// or https://');
      return;
    }
    
    if (!apiKey && !backendHasKey) {
      toast.error('Please save your API key first');
      return;
    }
    
    setLoadingUrl(true);
    const loadingToast = toast.loading(`Loading content from URL...`);
    
    try {
      const result = await addUrlSource(urlInput, apiKey);
      toast.success(result.message, { id: loadingToast });
      setUrlInput('');
      setShowUrlForm(false);
      await loadStatus();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to load URL', { id: loadingToast });
    } finally {
      setLoadingUrl(false);
    }
  };
  
  const handleClearDatabase = async () => {
    if (!confirm('Are you sure you want to clear the entire vector database? This deletes all uploaded files, resumes, and text entries!')) {
      return;
    }
    
    const loadingToast = toast.loading('Clearing database...');
    try {
      await clearDatabase(apiKey);
      toast.success('Database cleared successfully', { id: loadingToast });
      await loadStatus();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to clear database', { id: loadingToast });
    }
  };
  
  if (collapsed) {
    return (
      <button
        onClick={onToggle}
        className="absolute left-0 top-1/2 -translate-y-1/2 z-20 bg-white/10 hover:bg-white/20 p-2 rounded-r-lg transition-all"
      >
        <ChevronRightIcon className="w-5 h-5 text-white" />
      </button>
    );
  }
  
  return (
    <aside className="w-80 bg-slate-900/40 border-r border-white/10 flex flex-col relative">
      <button
        onClick={onToggle}
        className="absolute -right-3 top-1/2 -translate-y-1/2 bg-white/10 hover:bg-white/20 p-1 rounded-full transition-all z-20"
      >
        <ChevronLeftIcon className="w-4 h-4 text-white" />
      </button>
      
      <div className="p-6 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 gradient-primary rounded-xl flex items-center justify-center shadow-lg">
            <span className="text-white font-bold text-xl">F</span>
          </div>
          <div>
            <h2 className="text-white font-bold text-sm">Portfolio AI</h2>
            <span className="text-cyan-400 text-xs font-semibold">RAG Assistant</span>
          </div>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* API Key Section */}
        <section>
          <h3 className="text-xs uppercase tracking-wider text-gray-400 mb-3 flex items-center gap-2">
            <KeyIcon className="w-4 h-4 text-purple-400" />
            Google Gemini API Key
          </h3>
          <div className="flex gap-2">
            <input
              type="password"
              value={inputKey}
              onChange={(e) => setInputKey(e.target.value)}
              placeholder="Enter Gemini API Key..."
              className="flex-1 bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            />
            <button
              onClick={handleSaveKey}
              className="gradient-primary px-4 rounded-lg text-white text-sm font-medium hover:opacity-90 transition"
            >
              Save
            </button>
          </div>
          {backendHasKey ? (
            <p className="text-xs text-emerald-400 mt-2 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Active key detected in server configuration.
            </p>
          ) : (
            <p className="text-xs text-gray-500 mt-2">
              Optionally set in .env. Key is processed locally and never stored externally.
            </p>
          )}
        </section>
        
        {/* PDF Upload */}
        <section>
          <h3 className="text-xs uppercase tracking-wider text-gray-400 mb-3 flex items-center gap-2">
            <DocumentArrowUpIcon className="w-4 h-4 text-cyan-400" />
            Upload CV / Resume
          </h3>
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-white/10 rounded-xl p-6 text-center cursor-pointer hover:border-cyan-400/50 transition bg-white/5 hover:bg-white/10"
          >
            <DocumentArrowUpIcon className="w-8 h-8 text-gray-400 mx-auto mb-2" />
            <p className="text-gray-400 text-sm">
              Drag & drop PDF here or <span className="text-cyan-400">browse</span>
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf"
              onChange={handleFileUpload}
              className="hidden"
              disabled={uploading}
            />
          </div>
          {uploading && <p className="text-xs text-cyan-400 mt-2 animate-pulse">Uploading and indexing...</p>}
        </section>
        
        {/* Add Text Data */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs uppercase tracking-wider text-gray-400 flex items-center gap-2">
              <DocumentTextIcon className="w-4 h-4 text-purple-400" />
              Add Text Data
            </h3>
            <button
              onClick={() => setShowTextForm(!showTextForm)}
              className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
            >
              <PlusIcon className="w-3 h-3" />
              {showTextForm ? 'Cancel' : 'Add'}
            </button>
          </div>
          
          {showTextForm && (
            <form onSubmit={handleAddText} className="space-y-2 animate-pop-in">
              <input
                type="text"
                value={textName}
                onChange={(e) => setTextName(e.target.value)}
                placeholder="Source Name (e.g., LinkedIn Bio)"
                className="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-primary"
              />
              <textarea
                value={textContent}
                onChange={(e) => setTextContent(e.target.value)}
                placeholder="Paste LinkedIn summaries, portfolio text, skills, or projects details here..."
                rows="4"
                className="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-primary resize-none"
              />
              <button
                type="submit"
                disabled={addingText}
                className="w-full gradient-primary py-2 rounded-lg text-white text-sm font-medium hover:opacity-90 transition disabled:opacity-50"
              >
                {addingText ? 'Adding...' : 'Add Text Data'}
              </button>
            </form>
          )}
        </section>
        
        {/* Load from URL */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs uppercase tracking-wider text-gray-400 flex items-center gap-2">
              <GlobeAltIcon className="w-4 h-4 text-cyan-400" />
              Load from Web URL
            </h3>
            <button
              onClick={() => setShowUrlForm(!showUrlForm)}
              className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
            >
              <PlusIcon className="w-3 h-3" />
              {showUrlForm ? 'Cancel' : 'Add'}
            </button>
          </div>
          
          {showUrlForm && (
            <form onSubmit={handleAddUrl} className="space-y-2 animate-pop-in">
              <input
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="Enter URL (http://...)"
                className="w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-primary"
              />
              <button
                type="submit"
                disabled={loadingUrl}
                className="w-full gradient-primary py-2 rounded-lg text-white text-sm font-medium hover:opacity-90 transition disabled:opacity-50"
              >
                {loadingUrl ? 'Loading...' : 'Load Web Page'}
              </button>
            </form>
          )}
        </section>
        
        {/* Knowledge Base */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs uppercase tracking-wider text-gray-400 flex items-center gap-2">
              <ServerIcon className="w-4 h-4 text-purple-400" />
              Knowledge Base
            </h3>
            <span className="text-xs bg-white/10 px-2 py-1 rounded-full text-gray-300">
              {sourceCount} Source{sourceCount !== 1 ? 's' : ''}
            </span>
          </div>
          
          <div className="bg-black/20 border border-white/10 rounded-xl p-3 max-h-40 overflow-y-auto">
            {sources.length === 0 ? (
              <p className="text-gray-500 text-xs text-center py-4 italic">
                No documents loaded yet.
              </p>
            ) : (
              sources.map((source, idx) => (
                <div key={idx} className="flex items-center gap-2 p-2 glass-card rounded-lg mb-2 text-xs">
                  <DocumentTextIcon className="w-3 h-3 text-cyan-400 flex-shrink-0" />
                  <span className="text-gray-300 truncate" title={source}>
                    {source}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
      
      {/* Footer Actions */}
      <div className="p-6 border-t border-white/10">
        <button
          onClick={handleClearDatabase}
          className="w-full bg-red-500/10 border border-red-500/20 rounded-lg py-2 text-red-400 text-sm font-medium hover:bg-red-500/20 hover:border-red-500/40 transition flex items-center justify-center gap-2"
        >
          <TrashIcon className="w-4 h-4" />
          Clear All Data
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;