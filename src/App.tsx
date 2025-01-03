import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import LandingPage from './components/LandingPage';
import ToolPage from './components/ToolPage';
import { AnalyticsProvider } from './components/providers/AnalyticsProvider';
import { BuyMeCoffeeButton } from './components/ui/BuyMeCoffeeButton';

function App() {
  return (
    <Router>
      <AnalyticsProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/tool" element={<ToolPage />} />
        </Routes>
        <BuyMeCoffeeButton />
      </AnalyticsProvider>
    </Router>
  );
}

export default App;