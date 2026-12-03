import type { Metadata } from 'next';
import { SiteNav } from '@/components/layout/site-nav';
import { getCurrentUser } from '@/lib/auth';
import './fonts.css';
import './globals.css';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://wtihub.vercel.app'),
  title: 'WTI HUB · Copa WTI',
  description: 'Hub oficial dos servidores WTI e da Copa WTI.',
  icons: {
    icon: '/logo.png',
    shortcut: '/logo.png',
    apple: '/logo.png',
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-[#070911] font-sans text-[#f8fafc] antialiased selection:bg-[#2bb8ff] selection:text-[#070911]">
        <div className="flex min-h-screen flex-col">
          <SiteNav
            user={user ? {
              username: user.username,
              display_name: user.display_name,
              role: user.role,
            } : null}
          />
          <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-6 sm:px-8 sm:py-10">
            {children}
          </main>
          {user && (
            <footer className="border-t border-white/10 bg-[#05070d] py-6">
              <div className="mx-auto flex w-full max-w-[1380px] flex-col items-center justify-between gap-3 px-4 text-xs text-slate-400 sm:flex-row sm:px-8">
                <div className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#4ade80] shadow-[0_0_8px_#4ade80]" />
                  <span className="font-mono font-bold tracking-wider text-slate-200">
                    WTI HUB // ENX-EXT-10.ENX.HOST:10139
                  </span>
                </div>
                <p className="font-mono text-[11px] text-slate-500">
                  COPA WTI · TEMPORADA 01 · FORMATO SINGLES 6V6
                </p>
              </div>
            </footer>
          )}
        </div>
      </body>
    </html>
  );
}
