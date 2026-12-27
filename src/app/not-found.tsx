import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="narrow">
      <div className="message">
        <h1>This page doesn’t exist.</h1>
        <p>The link may be old or mistyped.</p>
        <Link className="button" href="/" prefetch={false}>
          See Bangalore Bistro reviews
        </Link>
      </div>
    </main>
  );
}
