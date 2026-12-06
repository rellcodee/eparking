'use client';

import React from 'react';
import { ProtectedShell } from '@/components/protected-shell';
import { LogTab } from '@/components/admin/log-tab';

export default function AdminLogPage() {
  return (
    <ProtectedShell
      allowedRoles={['admin']}
      title="Log Aktivitas"
      subtitle="Audit aktivitas login, master data, dan transaksi gerbang"
    >
      <LogTab />
    </ProtectedShell>
  );
}

