import React from 'react';

export function ExampleSection() {
  // Reduced number of watermarks and improved spacing
  const watermarks = Array.from({ length: 16 }).map((_, i) => (
    <div 
      key={i} 
      className="absolute text-white text-sm md:text-base font-bold opacity-20 whitespace-nowrap"
      style={{
        left: `${(i % 4) * 33}%`,
        top: `${Math.floor(i / 4) * 33}%`,
        transform: 'rotate(-45deg)',
      }}
    >
      Copyright
    </div>
  ));

  // Preload images
  React.useEffect(() => {
    const imageUrl = "https://images.unsplash.com/photo-1682687220742-aba13b6e50ba?w=800&auto=format&fit=crop";
    new Image().src = imageUrl;
  }, []);

  return (
    <div className="py-16 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-black via-neon-blue/10 to-black" />
      
      <div className="relative z-10 max-w-5xl mx-auto px-4">
        <div className="text-center mb-8">
          <h2 className="text-4xl font-bold text-white mb-2 text-glow">See it in action</h2>
          <p className="text-gray-400">Before and after watermarking</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="group relative">
            <div className="absolute inset-0 bg-gradient-to-r from-neon-pink to-neon-purple rounded-3xl blur-2xl opacity-20 group-hover:opacity-30 transition-opacity" />
            <div className="relative bg-white/5 p-1 rounded-3xl border border-white/10 backdrop-blur-xl">
              <img 
                src="https://images.unsplash.com/photo-1682687220742-aba13b6e50ba?w=800&auto=format&fit=crop"
                alt="Original"
                className="rounded-2xl w-full object-cover aspect-[4/3]"
                loading="eager"
              />
              <div className="absolute top-4 left-4 bg-black/50 backdrop-blur-md px-4 py-2 rounded-full border border-white/10">
                <span className="text-white font-medium">Original</span>
              </div>
            </div>
          </div>

          <div className="group relative">
            <div className="absolute inset-0 bg-gradient-to-r from-neon-blue to-neon-purple rounded-3xl blur-2xl opacity-20 group-hover:opacity-30 transition-opacity" />
            <div className="relative bg-white/5 p-1 rounded-3xl border border-white/10 backdrop-blur-xl">
              <div className="relative">
                <img 
                  src="https://images.unsplash.com/photo-1682687220742-aba13b6e50ba?w=800&auto=format&fit=crop"
                  alt="With Watermark"
                  className="rounded-2xl w-full object-cover aspect-[4/3]"
                  loading="eager"
                />
                <div className="absolute inset-0 overflow-hidden rounded-2xl">
                  {watermarks}
                </div>
              </div>
              <div className="absolute top-4 left-4 bg-black/50 backdrop-blur-md px-4 py-2 rounded-full border border-white/10">
                <span className="text-white font-medium">Watermarked</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}