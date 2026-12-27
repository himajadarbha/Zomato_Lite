import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/figtree';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Bangalore restaurant reviews', template: '%s | Bangalore restaurant reviews' },
  description: 'Browse restaurants in Bangalore and see how diners rate the food and the restaurant.',
};

export const viewport: Viewport = { themeColor: '#dcebe3' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}
