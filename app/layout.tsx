import type {Metadata} from 'next';
import {Plus_Jakarta_Sans, Playfair_Display, IBM_Plex_Mono} from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-serif',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'TutorDesk — Home Tuition & Academy Manager',
  description:
    'Automated student fees, attendance, exam marks, and classical parent result cards for home tutors.',
  openGraph: {
    title: 'TutorDesk — Home Tuition & Academy Manager',
    description:
      'Automated student fees, attendance, exam marks, and classical parent result cards for home tutors.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TutorDesk — Home Tuition & Academy Manager',
    description:
      'Automated student fees, attendance, exam marks, and classical parent result cards for home tutors.',
  },
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html
      lang="en"
      className={`dark ${plusJakarta.variable} ${playfair.variable} ${ibmPlexMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="bg-[#09090B] text-stone-100 font-sans antialiased selection:bg-[#C8A24A]/35 selection:text-white"
      >
        {children}
      </body>
    </html>
  );
}
