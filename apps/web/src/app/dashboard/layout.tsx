'use client';

import { SessionGate } from '@/components/session-gate';
import { Sidebar } from '@/components/sidebar';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <SessionGate>
      <div className="min-h-screen md:pl-64">
        <Sidebar />
        <main className="mx-auto max-w-6xl p-4 pt-16 md:p-8">{children}</main>
      </div>
    </SessionGate>
  );
}
