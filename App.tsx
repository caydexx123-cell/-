import React from 'react';
import OceanBackground from './components/OceanBackground';
import ChatInterface from './components/ChatInterface';

const App: React.FC = () => {
  return (
    <main className="relative w-full h-screen overflow-hidden flex items-center justify-center">
      <OceanBackground />
      <ChatInterface />
    </main>
  );
};

export default App;