import type { Metadata } from 'next';
import './globals.css';
import { CartProvider } from '@/context/CartContext';
import { AuthProvider } from '@/context/AuthContext';
import LayoutShell from '@/components/LayoutShell';

export const metadata: Metadata = {
  title: 'LineStitch ERP | Garment Manufacturing & Piece-Rate System',
  description:
    'Garment Manufacturing ERP — Cutting Format Challans, Operation-Wise Piece Rates, Operator Split Checksums, Payroll & AI Sheet Scanner.',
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
