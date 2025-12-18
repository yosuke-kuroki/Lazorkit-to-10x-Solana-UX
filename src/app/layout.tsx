import type { Metadata } from 'next';
import { Toaster } from 'sonner';
import { LazorkitContextProvider } from '@/providers/LazorkitProvider';
import '@/styles/globals.css';

/**
 * Application metadata for SEO and social sharing
 * Customize these values for your own project
 */
export const metadata: Metadata = {
  title: 'Solana Pay Widget | Lazorkit SDK Demo',
  description: 'A practical example demonstrating passkey authentication and gasless transactions using Lazorkit SDK on Solana',
  keywords: ['Solana', 'Lazorkit', 'Passkey', 'Web3', 'Gasless', 'Smart Wallet'],
  authors: [{ name: 'Lazorkit Community' }],
  openGraph: {
    title: 'Solana Pay Widget | Lazorkit SDK Demo',
    description: 'Experience passwordless Web3 with passkey authentication and gasless Solana transactions',
    type: 'website',
  },
};

/**
 * Root Layout Component
 * 
 * This is the main layout wrapper for the entire application.
 * Key responsibilities:
 * 1. Sets up global fonts and styles
 * 2. Wraps the app with LazorkitProvider for SDK context
 * 3. Provides toast notifications via Sonner
 * 
 * @see https://nextjs.org/docs/app/building-your-application/routing/pages-and-layouts
 */
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        {/* 
          Load custom fonts from Google Fonts
          - Syne: Display/heading font with unique character
          - DM Sans: Clean body text
          - JetBrains Mono: Code/mono text
        */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link 
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000&family=JetBrains+Mono:ital,wght@0,100..800;1,100..800&family=Syne:wght@400..800&display=swap" 
          rel="stylesheet" 
        />
      </head>
      <body className="font-body bg-night-950 text-white antialiased min-h-screen">
        {/* 
          LazorkitContextProvider wraps the entire app to provide:
          - Wallet connection state
          - Transaction signing capabilities
          - Passkey authentication methods
        */}
        <LazorkitContextProvider>
          {children}
        </LazorkitContextProvider>
        
        {/* Toast notifications for user feedback */}
        <Toaster 
          position="bottom-right" 
          theme="dark"
          toastOptions={{
            style: {
              background: '#1e293b',
              border: '1px solid #334155',
              color: '#f1f5f9',
            },
          }}
        />
      </body>
    </html>
  );
}

