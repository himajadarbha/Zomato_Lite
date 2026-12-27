'use client';

export default function ErrorPage() {
  return (
    <main className="narrow">
      <div className="message" role="alert">
        <h1>This page didn’t load.</h1>
        <p>The problem is on our side. Please try again in a minute.</p>
        <button className="button" onClick={() => window.location.reload()}>
          Try again
        </button>
      </div>
    </main>
  );
}
