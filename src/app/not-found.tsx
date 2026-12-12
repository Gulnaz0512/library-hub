import Link from 'next/link';

export default function NotFound() {
  return <main className="standalone"><h1>Page not found</h1><p>The page you requested is unavailable.</p><Link className="button primary" href="/dashboard">Back to dashboard</Link></main>;
}
