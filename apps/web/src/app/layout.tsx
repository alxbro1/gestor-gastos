import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import './globals.css';
import { Providers } from './providers';
import { AppIntroSplash } from '@/shared/ui/AppIntroSplash';

export const metadata: Metadata = {
  title: 'Gestor de Gastos Compartidos',
  description: 'Gestor de gastos e ingresos personal y compartido con cotización blue',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-slate-50 antialiased font-sans">
        <AppIntroSplash />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
