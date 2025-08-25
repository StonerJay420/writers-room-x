import './globals.css';
import { ReactNode } from 'react';
import Header from './(shell)/Header';
import { NotificationsProvider } from '../context/NotificationsContext';

export const metadata = {
  title: {
    default: "Writers’ Room X",
    template: "%s | Writers’ Room X",
  },
  description: 'Collaborative writing with AI assistance',
  themeColor: '#0B0C10',
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  // Environment override for accent colors
  const primary = process.env.NEXT_PUBLIC_ACCENT_PRIMARY || '#8A2BE2';
  const secondary = process.env.NEXT_PUBLIC_ACCENT_SECONDARY || '#00FFFF';
  return (
    <html lang="en" className="dark">
      <body
        className="bg-bg-default text-text-primary flex flex-col min-h-screen"
        style={{
          '--color-accent-primary': primary,
          '--color-accent-secondary': secondary,
        } as any}
      >
        {/* Wrap the entire app in the NotificationsProvider so
            notifications are available globally. */}
        <NotificationsProvider>
          {/* If read‑only mode is enabled via environment, display a
              banner at the top of the page. */}
          {process.env.NEXT_PUBLIC_READONLY === 'true' && (
            <div className="bg-yellow-600 text-black text-sm text-center py-1">
              Read‑Only Mode
            </div>
          )}
          <Header />
          <main className="flex-1">{children}</main>
          <footer className="py-4 px-4 border-t border-gray-700 text-center text-xs text-gray-500">
            Writers’ Room X — © J. N. Scott
          </footer>
        </NotificationsProvider>
      </body>
    </html>
  );
}