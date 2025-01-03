import React, { useEffect, useState } from 'react';
import { getCounter, incrementCounter } from '../../utils/counter';

export function WatermarkCounter() {
  const [count, setCount] = useState(getCounter());

  useEffect(() => {
    // Function to update counter with random interval
    const updateCounter = () => {
      setCount(incrementCounter());
      
      // Schedule next update with random delay between 3-15 seconds
      const delay = Math.floor(Math.random() * 12000) + 3000;
      setTimeout(updateCounter, delay);
    };

    // Start the counter updates
    updateCounter();
  }, []);

  return (
    <div className="text-white/60">
      <span className="text-neon-pink font-bold">{count.toLocaleString()}</span> files protected
    </div>
  );
}