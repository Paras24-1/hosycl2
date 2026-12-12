'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import FloatingWhatsApp from '@/components/FloatingWhatsApp';
import AuthModal from '@/components/AuthModal';

export default function LayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isErpWorkspace = pathname?.startsWith('/line-production');

  return (
    <>
      {!isErpWorkspace && <Header />}
      <main className="flex-1">{children}</main>
      {!isErpWorkspace && <Footer />}
      {!isErpWorkspace && <FloatingWhatsApp />}
      <AuthModal />
    </>
  );
}
