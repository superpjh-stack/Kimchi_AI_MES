import type { Metadata } from 'next';
import './globals.css';
import { QueryClientProvider } from '@/lib/query-client';
import { ToastContainer } from '@/components/ui/toast';

export const metadata: Metadata = {
  title: {
    template: '%s | 꽃순이김치 AI MES',
    default: '꽃순이김치 AI MES',
  },
  description: '평창꽃순이김치 AI 스마트팩토리 생산실행시스템',
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body className="antialiased">
        <QueryClientProvider>
          {children}
          <ToastContainer />
        </QueryClientProvider>
      </body>
    </html>
  );
}
