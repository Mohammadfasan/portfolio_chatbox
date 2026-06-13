import React, { useState, useRef, useEffect } from 'react';
import { useApiKey } from '../contexts/ApiKeyContext';
import { sendChatMessage, getStatus } from '../services/api';
import ReactMarkdown from 'react-markdown';
import toast from 'react-hot-toast';
import { 
  PaperAirplaneIcon, 
  ArrowPathIcon,
  UserCircleIcon,
  SparklesIcon
} from '@heroicons/react/24/outline';

const ChatArea = ({ sidebarCollapsed }) => {
  const { apiKey } = useApiKey();
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [documentCount, setDocumentCount] = useState(0);
  const [backendHasKey, setBackendHasKey] = useState(false);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  
  useEffect(() => {
    checkStatus();
    // Refresh status every 30 seconds
    const interval = setInterval(checkStatus, 30000);
    return () => clearInterval(interval);
  }, [apiKey]);
  
  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);
  
  const checkStatus = async () => {
    try {
      const data = await getStatus(apiKey);
      setIsReady(data.has_key && data.vector_count > 0);
      setDocumentCount(data.vector_count || 0);
      setBackendHasKey(data.has_key);
    } catch (error) {
      setIsReady(false);
      setBackendHasKey(false);
    }
  };
  
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };
  
  const autoResizeTextarea = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  };
  
  const handleInputChange = (e) => {
    setInputValue(e.target.value);
    autoResizeTextarea();
  };
  
  const handleSend = async () => {
    const question = inputValue.trim();
    if (!question) return;
    
    if (!apiKey && !backendHasKey) {
      toast.error('Please add your Google Gemini API Key in the sidebar');
      return;
    }
    
    if (!isReady) {
      toast.error('Please upload some documents first');
      return;
    }
    
    // Add user message
    const userMessage = { role: 'user', content: question };
    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    autoResizeTextarea();
    setIsLoading(true);
    
    try {
      // Prepare chat history for API
      const history = messages.map(m => ({ role: m.role, content: m.content }));
      
      const response = await sendChatMessage(question, history, apiKey);
      
      // Add assistant message
      const assistantMessage = { 
        role: 'assistant', 
        content: response.answer,
        sources: response.sources || []
      };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to get response');
      console.error('Chat error:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };
  
  const resetConversation = () => {
    if (messages.length > 0) {
      setMessages([]);
      toast.success('Conversation reset');
    }
  };
  
  const quickQuestions = [
    { query: "Who is Fasan?", emoji: "👤", label: "Who is Fasan?" },
    { query: "What technologies does he know?", emoji: "💻", label: "What technologies does he know?" },
    { query: "What projects has he built?", emoji: "🚀", label: "What projects has he built?" },
    { query: "What is his education background?", emoji: "🎓", label: "What is his education background?" },
    { query: "Why should we hire him?", emoji: "⭐", label: "Why should we hire him?" }
  ];
  
  return (
    <main className="flex-1 flex flex-col h-full">
      {/* Header */}
      <header className="h-[72px] px-8 border-b border-white/10 bg-slate-900/20 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
            <SparklesIcon className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h2 className="text-white font-semibold text-sm">Fasan's Professional AI</h2>
            <div className="flex items-center gap-2 mt-0.5">
              <span className={`status-dot ${isReady ? 'green' : (apiKey || backendHasKey) ? 'yellow' : 'red'}`}></span>
              <span className="text-gray-400 text-xs">
                {isReady 
                  ? `Ready: ${documentCount} Document${documentCount !== 1 ? 's' : ''} Loaded`
                  : (apiKey || backendHasKey) 
                    ? 'Setup Required: Add Documents'
                    : 'Setup Required: Add API Key'}
              </span>
            </div>
          </div>
        </div>
        
        {messages.length > 0 && (
          <button
            onClick={resetConversation}
            className="flex items-center gap-2 px-3 py-1.5 glass-card rounded-lg text-gray-400 text-sm hover:text-white hover:border-white/20 transition"
          >
            <ArrowPathIcon className="w-4 h-4" />
            <span>Reset Conversation</span>
          </button>
        )}
      </header>
      
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-8">
        {messages.length === 0 ? (
          <div className="max-w-2xl mx-auto mt-20 text-center">
            <div className="w-20 h-20 gradient-primary rounded-full flex items-center justify-center mx-auto mb-6 animate-float">
              <SparklesIcon className="w-10 h-10 text-white" />
            </div>
            
            <h2 className="text-2xl font-bold text-white mb-3">
              Ask me anything about Fasan!
            </h2>
            
            <p className="text-gray-400 text-sm mb-8">
              I am a Retrieval-Augmented Generation (RAG) assistant. Once you upload Fasan's resume or paste professional profile data, I can answer queries based strictly on the uploaded materials.
            </p>
            
            <div className="text-left">
              <h3 className="text-xs uppercase tracking-wider text-gray-500 mb-3 font-semibold">
                Try asking:
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {quickQuestions.map((q, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setInputValue(q.query);
                      setTimeout(() => {
                        textareaRef.current?.focus();
                        autoResizeTextarea();
                      }, 100);
                    }}
                    className="flex items-center gap-3 p-3 glass-card rounded-xl hover:border-primary/50 hover:bg-primary/5 transition-all group"
                  >
                    <span className="text-xl">{q.emoji}</span>
                    <span className="text-sm text-gray-300 group-hover:text-white transition">
                      {q.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-4">
            {messages.map((message, idx) => (
              <div
                key={idx}
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'} animate-pop-in`}
              >
                <div className={`max-w-[80%] ${message.role === 'user' ? 'order-2' : 'order-1'}`}>
                  {message.role === 'assistant' && (
                    <div className="flex items-center gap-2 mb-1 ml-1">
                      <SparklesIcon className="w-3 h-3 text-primary" />
                      <span className="text-xs text-gray-500">Assistant</span>
                    </div>
                  )}
                  
                  <div className={`rounded-2xl px-5 py-3 ${
                    message.role === 'user'
                      ? 'gradient-primary text-white rounded-br-none'
                      : 'glass-card text-gray-200 rounded-bl-none'
                  }`}>
                    {message.role === 'assistant' ? (
                      <div className="prose prose-invert prose-sm max-w-none message-bubble">
                        <ReactMarkdown
                          components={{
                            a: ({ href, children }) => (
                              <a href={href} target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline">
                                {children}
                              </a>
                            ),
                          }}
                        >
                          {message.content}
                        </ReactMarkdown>
                        {message.sources && message.sources.length > 0 && (
                          <div className="mt-3 pt-2 border-t border-white/10 flex items-center gap-2 flex-wrap">
                            <span className="text-xs text-cyan-400">📚 Sources:</span>
                            {message.sources.map((source, i) => (
                              <span key={i} className="text-xs bg-cyan-400/10 px-2 py-0.5 rounded-full text-cyan-300">
                                {source.length > 30 ? source.substring(0, 30) + '...' : source}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                    )}
                  </div>
                  
                  {message.role === 'user' && (
                    <div className="flex justify-end mt-1 mr-1">
                      <UserCircleIcon className="w-3 h-3 text-gray-600" />
                    </div>
                  )}
                </div>
              </div>
            ))}
            
            {isLoading && (
              <div className="flex justify-start animate-pop-in">
                <div className="glass-card rounded-2xl rounded-bl-none px-5 py-3">
                  <div className="flex gap-1.5">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce-delay"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce-delay" style={{ animationDelay: '0.16s' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce-delay" style={{ animationDelay: '0.32s' }}></div>
                  </div>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>
      
      {/* Input Area */}
      <div className="p-6 border-t border-white/10 bg-gradient-to-t from-slate-900/50 to-transparent">
        <div className="max-w-3xl mx-auto">
          <div className="glass-card rounded-xl border border-white/10 focus-within:border-primary/50 focus-within:shadow-lg transition-all">
            <textarea
              ref={textareaRef}
              value={inputValue}
              onChange={handleInputChange}
              onKeyPress={handleKeyPress}
              placeholder={(!apiKey && !backendHasKey) ? "Please add your API key in the sidebar first..." : !isReady ? "Please upload documents first..." : "Ask about Fasan's skills, projects, experience..."}
              rows="1"
              className="w-full bg-transparent text-white text-sm px-4 py-3 resize-none focus:outline-none placeholder:text-gray-500"
              style={{ maxHeight: '150px' }}
              disabled={(!apiKey && !backendHasKey) || !isReady}
            />
            
            <div className="flex justify-end px-3 pb-3">
              <button
                onClick={handleSend}
                disabled={!inputValue.trim() || isLoading || (!apiKey && !backendHasKey) || !isReady}
                className="gradient-primary p-2 rounded-lg text-white disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90 transition-all"
              >
                <PaperAirplaneIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
          
          <p className="text-xs text-gray-600 text-center mt-3">
            Verified Mode: Powered by Gemini & Chroma RAG. Answers are strictly based on uploaded data.
          </p>
        </div>
      </div>
    </main>
  );
};

export default ChatArea;