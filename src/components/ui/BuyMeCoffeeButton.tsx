import React from 'react';
import { Coffee } from 'lucide-react';

export function BuyMeCoffeeButton() {
  return (
    <a
      href="https://buymeacoffee.com/aarat"
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-4 right-4 z-50 group flex items-center gap-2 bg-[#FFDD00] text-[#000000] px-4 py-2 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
    >
      <Coffee className="w-5 h-5" />
      <span className="text-sm font-medium">Support this free tool</span>
    </a>
  );
}