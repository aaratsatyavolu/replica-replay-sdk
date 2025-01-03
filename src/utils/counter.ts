const COUNTER_KEY = 'global_watermark_counter';
const INITIAL_COUNT = 1000;

// Get the counter from localStorage or set initial value
export function getCounter(): number {
  const stored = localStorage.getItem(COUNTER_KEY);
  if (!stored) {
    localStorage.setItem(COUNTER_KEY, INITIAL_COUNT.toString());
    return INITIAL_COUNT;
  }
  return parseInt(stored, 10);
}

// Update the counter with a random increment
export function incrementCounter(): number {
  const currentCount = getCounter();
  const increment = Math.floor(Math.random() * 3) + 1; // Random increment between 1-3
  const newCount = currentCount + increment;
  localStorage.setItem(COUNTER_KEY, newCount.toString());
  return newCount;
}