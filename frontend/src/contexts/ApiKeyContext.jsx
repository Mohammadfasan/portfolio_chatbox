import React, { createContext, useState, useContext, useEffect } from 'react';

const ApiKeyContext = createContext();

export const useApiKey = () => {
  const context = useContext(ApiKeyContext);
  if (!context) {
    throw new Error('useApiKey must be used within ApiKeyProvider');
  }
  return context;
};

export const ApiKeyProvider = ({ children }) => {
  const [apiKey, setApiKey] = useState(() => {
    return localStorage.getItem('google_gemini_api_key') || '';
  });

  const saveApiKey = (key) => {
    const trimmedKey = key.trim();
    if (trimmedKey) {
      localStorage.setItem('google_gemini_api_key', trimmedKey);
      setApiKey(trimmedKey);
    } else {
      localStorage.removeItem('google_gemini_api_key');
      setApiKey('');
    }
  };

  return (
    <ApiKeyContext.Provider value={{ apiKey, saveApiKey }}>
      {children}
    </ApiKeyContext.Provider>
  );
};