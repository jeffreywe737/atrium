import type { Metadata, Viewport } from 'next';
import '../ui/styles/legacy.css';
import '../ui/styles/features.css';

export const metadata: Metadata = {
  title: 'Atrium — Homes & 3D Walkthroughs in Lebanon',
  description: 'Walk through homes in 3D, meet the agent inside the house, and see every fact before you visit. Prototype: all data is simulated.',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#ffffff' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
