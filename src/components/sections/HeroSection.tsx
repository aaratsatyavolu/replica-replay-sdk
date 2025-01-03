import React from 'react';
import { ArrowRight, Shield, Zap, FileType } from 'lucide-react';
import { Link } from 'react-router-dom';

export function HeroSection() {
  return (
    <div className="relative min-h-[85vh] flex items-center justify-center overflow-hidden px-4">
      {/* Background Effects */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 -left-1/4 w-[800px] h-[800px] bg-neon-pink/20 rounded-full blur-[160px] animate-pulse" />
        <div className="absolute bottom-1/4 -right-1/4 w-[800px] h-[800px] bg-neon-blue/20 rounded-full blur-[160px] animate-pulse delay-1000" />
      </div>

      {/* Grid Pattern */}
      <div className="absolute inset-0" style={{
        backgroundImage: 'linear-gradient(rgba(255, 45, 149, 0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 45, 149, 0.1) 1px, transparent 1px)',
        backgroundSize: '40px 40px',
        opacity: 0.2,
      }} />

      <div className="relative z-10 max-w-6xl mx-auto text-center">
        {/* Floating Badge */}
        <div className="bg-white/10 backdrop-blur-xl px-6 py-3 rounded-full border border-white/10 mb-8 inline-flex items-center gap-2">
          <Shield className="w-5 h-5 text-neon-pink" />
          <span className="text-sm md:text-base font-medium">Protect your work instantly</span>
        </div>

        {/* Main Title */}
        <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-bold mb-8 leading-tight">
          <span className="block bg-clip-text text-transparent bg-gradient-to-r from-neon-pink via-neon-purple to-neon-blue animate-glow">
            Free Watermarks
          </span>
          <span className="text-xl sm:text-2xl md:text-3xl lg:text-4xl block mt-6 text-gray-400">
            Secure your digital content in seconds
          </span>
        </h1>

        {/* CTA Button */}
        <Link
          to="/tool"
          className="group relative inline-flex items-center gap-2 bg-gradient-to-r from-neon-pink to-neon-purple px-8 py-4 rounded-full text-lg md:text-xl font-medium overflow-hidden transition-all duration-300 hover:scale-105 neon-border w-full sm:w-auto justify-center"
        >
          <span className="relative z-10">Add Watermark</span>
          <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          <div className="absolute inset-0 bg-gradient-to-r from-neon-purple to-neon-pink opacity-0 group-hover:opacity-100 transition-opacity" />
        </Link>

        {/* Features Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-6 mt-12">
          {[
            { 
              icon: Zap,
              title: 'Fast & Free',
              description: 'No registration required'
            },
            {
              icon: Shield,
              title: 'Secure',
              description: 'Files processed locally'
            },
            {
              icon: FileType,
              title: 'Multiple Formats',
              description: 'PDF, JPG, PNG & more'
            }
          ].map((feature, index) => (
            <div key={index} className="bg-white/5 backdrop-blur-xl rounded-xl sm:rounded-2xl p-3 sm:p-6 border border-white/10">
              <div className="w-8 h-8 sm:w-12 sm:h-12 mx-auto mb-2 sm:mb-4 bg-gradient-to-br from-neon-pink to-neon-purple rounded-lg sm:rounded-xl flex items-center justify-center">
                <feature.icon className="w-4 h-4 sm:w-6 sm:h-6 text-white" />
              </div>
              <h3 className="text-sm sm:text-xl font-semibold mb-1 sm:mb-2 text-white">{feature.title}</h3>
              <p className="text-xs sm:text-base text-gray-400 leading-tight sm:leading-normal">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}