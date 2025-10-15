import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import LandingPage from './components/LandingPage';
import ToolPage from './components/ToolPage';
import { AnalyticsProvider } from './components/providers/AnalyticsProvider';
import { StatsigProvider } from './components/providers/StatsigProvider';
import { BuyMeCoffeeButton } from './components/ui/BuyMeCoffeeButton';

function App() {
  return (
    <Router>
      <StatsigProvider>
        <AnalyticsProvider>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/tool" element={<ToolPage />} />
          </Routes>
          <BuyMeCoffeeButton />
        </AnalyticsProvider>
      </StatsigProvider>
    </Router>
  );
}

export default App;