import React from 'react';
import { HeroSection } from './sections/HeroSection';
import { ProcessSection } from './sections/ProcessSection';
import { ExampleSection } from './sections/ExampleSection';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-black text-white">
      <HeroSection />
      <ProcessSection />
      <ExampleSection />
    </div>
  );
}