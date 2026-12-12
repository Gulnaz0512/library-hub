'use client';

export default function AppError({ reset }: { reset: () => void }) {
  return <main className="standalone"><h1>Something went wrong</h1><p>The page could not be loaded.</p><button className="button primary" onClick={reset}>Try again</button></main>;
}
