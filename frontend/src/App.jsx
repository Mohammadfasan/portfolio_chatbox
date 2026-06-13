import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import ChatArea from './components/ChatArea';
import { ApiKeyProvider } from './contexts/ApiKeyContext';
import { Toaster } from 'react-hot-toast';

function App() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    document.title = "Fasan's Portfolio AI Assistant";
  }, []);

  return (
    <ApiKeyProvider>
      <div className="relative min-h-screen bg-[#0b0f19] overflow-hidden">
        {/* Animated Background Orbs */}
        <div className="fixed w-[500px] h-[500px] bg-primary/15 rounded-full blur-[100px] -top-24 -left-24 pointer-events-none animate-float" />
        <div className="fixed w-[400px] h-[400px] bg-purple-500/12 rounded-full blur-[100px] -bottom-12 right-[20%] pointer-events-none animate-float" style={{ animationDelay: '2s' }} />
        <div className="fixed w-[300px] h-[300px] bg-cyan-500/10 rounded-full blur-[100px] top-[30%] -right-12 pointer-events-none animate-float" style={{ animationDelay: '4s' }} />
        
        <div className="relative z-10 flex h-screen backdrop-blur-[16px] bg-[#0b0f19]/60">
          <Sidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />
          <ChatArea sidebarCollapsed={sidebarCollapsed} />
        </div>
        
        <Toaster 
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              background: '#1e293b',
              color: '#f8fafc',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '8px',
            },
          }}
        />
      </div>
    </ApiKeyProvider>
  );
}

export default App;