import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from 'next/font/google';
import CinematicIntro from '@/components/CinematicIntro';
import ScrollResetManager from '@/components/ScrollResetManager';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Phiro — 3D Furniture CGI, Digital Twins & Visual Asset Platform',
  description:
    'Redesigned Danish CGI visualization platform for Phiro featuring a 120,000-asset virtualized media library, Canvas 360-degree render viewer, real-time Three.js PBR configurator, and unified React/Jinja2 design system.',
  openGraph: {
    title: 'Phiro — 3D Furniture CGI, Digital Twins & Visual Asset Platform',
    description:
      'Photorealistic 3D furniture visualization, 0.1 mm scanning, interactive 360-degree & WebGL product viewers, and high-scale visual asset management.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Phiro — 3D Furniture CGI, Digital Twins & Visual Asset Platform',
    description:
      'Photorealistic 3D furniture visualization, interactive 360-degree & WebGL product viewers, and high-scale DAM platform.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable} scroll-smooth`}
    >
      <body
        suppressHydrationWarning
        className="font-sans bg-[#F7F6F3] text-[#171715] antialiased selection:bg-[#234B6E] selection:text-white"
      >
        <ScrollResetManager />
        <CinematicIntro />
        {children}
      </body>
    </html>
  );
}
