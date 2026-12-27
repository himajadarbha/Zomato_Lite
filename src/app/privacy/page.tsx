import type { Metadata } from 'next';
import Link from 'next/link';
import { DEFAULT_SLUG } from '@/lib/shared';

export const metadata: Metadata = { title: 'Privacy and contact' };

export default function PrivacyPage() {
  const email = process.env.CONTACT_EMAIL;
  return (
    <main className="narrow prose">
      <Link className="back" href={`/restaurant/${DEFAULT_SLUG}`}>
        Back to Bangalore Bistro
      </Link>
      <h1>Privacy and contact</h1>

      <h2>What we keep</h2>
      <p>
        Your ratings, cuisine, area, comment and optional name. We also keep coded versions of your network address
        and of a random number saved in a cookie on your device. The codes cannot be read back.
      </p>

      <h2>Why we keep it</h2>
      <p>To show your review, and to limit repeat or fake reviews. We also count page visits, without identifying you.</p>

      <h2>What others see</h2>
      <p>Your name or “Guest”, your ratings, cuisine, area, comment and the date.</p>

      <h2>Where it is stored</h2>
      <p>In a database in Singapore.</p>

      <h2>When a review is not shown</h2>
      <p>
        Reviews can be held or hidden for abuse, spam or private information. They are never hidden for a low score.
      </p>

      <h2>Change or remove your review</h2>
      <p>
        {email ? (
          <>
            Email <a href={`mailto:${email}`}>{email}</a> with the date of your review and what it says.
          </>
        ) : (
          'Ask a member of staff at the restaurant.'
        )}
      </p>
    </main>
  );
}
