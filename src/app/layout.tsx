import type { Metadata } from 'next';
import './globals.css';
import { CartProvider } from '@/context/CartContext';
import { AuthProvider } from '@/context/AuthContext';
import LayoutShell from '@/components/LayoutShell';

export const metadata: Metadata = {
  title: 'LineStitch Factory | Ludhiana Winterwear Manufacturer & Digital Wholesale Showroom',
  description:
    'Official Digital Wholesale Showroom of LineStitch Factory (Est. 2004). Direct Ludhiana manufacturers of Gents, Ladies & Kids Winterwear with backward integrated fabric manufacturing.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 selection:bg-indigo-500 selection:text-white">
        <AuthProvider>
          <CartProvider>
            <LayoutShell>{children}</LayoutShell>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
