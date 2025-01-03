import confetti from 'canvas-confetti';

export function triggerConfetti() {
  const count = 200;
  const defaults = {
    origin: { y: 0.7 },
    zIndex: 9999,
  };

  function fire(particleRatio: number, opts: confetti.Options) {
    confetti({
      ...defaults,
      ...opts,
      particleCount: Math.floor(count * particleRatio),
    });
  }

  // Send confetti from both sides
  fire(0.25, {
    spread: 26,
    startVelocity: 55,
    origin: { x: 0.2 },
    colors: ['#FF2D95', '#00F0FF', '#8A2BE2'],
  });

  fire(0.25, {
    spread: 26,
    startVelocity: 55,
    origin: { x: 0.8 },
    colors: ['#FF2D95', '#00F0FF', '#8A2BE2'],
  });

  // Send some confetti straight up
  fire(0.2, {
    spread: 60,
    decay: 0.91,
    scalar: 0.8,
    origin: { x: 0.5 },
    colors: ['#FF2D95', '#00F0FF', '#8A2BE2'],
  });

  // Finale burst
  setTimeout(() => {
    fire(0.3, {
      spread: 100,
      decay: 0.91,
      scalar: 1.2,
      origin: { x: 0.5 },
      colors: ['#FF2D95', '#00F0FF', '#8A2BE2'],
    });
  }, 250);
}