import React from 'react';
import { Upload, Type, Download } from 'lucide-react';

const steps = [
  {
    icon: Upload,
    title: 'Upload',
    description: 'Drop your PDF or image file',
  },
  {
    icon: Type,
    title: 'Customize',
    description: 'Add your watermark text',
  },
  {
    icon: Download,
    title: 'Download',
    description: 'Get your protected file',
  },
];

export function ProcessSection() {
  return (
    <div className="py-8 sm:py-16 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-black via-neon-purple/10 to-black" />
      
      <div className="relative z-10 max-w-5xl mx-auto px-4">
        <div className="text-center mb-6 sm:mb-8">
          <h2 className="text-3xl sm:text-4xl font-bold mb-2 text-glow">How it works</h2>
          <p className="text-sm sm:text-base text-gray-400">Three simple steps to protect your work</p>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-6">
          {steps.map((step, index) => (
            <div
              key={index}
              className="group relative bg-gradient-to-br from-white/5 to-white/10 p-3 sm:p-8 rounded-xl sm:rounded-3xl border border-white/10 backdrop-blur-xl hover:scale-105 transition-all duration-300 text-center"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-neon-pink/10 to-neon-blue/10 rounded-xl sm:rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative">
                <div className="w-8 h-8 sm:w-16 sm:h-16 bg-gradient-to-br from-neon-pink to-neon-purple rounded-lg sm:rounded-2xl flex items-center justify-center mb-2 sm:mb-6 mx-auto group-hover:scale-110 transition-transform">
                  <step.icon className="w-4 h-4 sm:w-8 sm:h-8 text-white" />
                </div>
                <h3 className="text-sm sm:text-2xl font-semibold mb-1 sm:mb-2 text-white">{step.title}</h3>
                <p className="text-xs sm:text-base text-gray-400 leading-tight sm:leading-normal">{step.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}