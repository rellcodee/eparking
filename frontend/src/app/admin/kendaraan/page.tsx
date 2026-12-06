'use client';

import React from 'react';
import { ProtectedShell } from '@/components/protected-shell';
import { KendaraanTab } from '@/components/admin/kendaraan-tab';

export default function AdminKendaraanPage() {
  return (
    <ProtectedShell
      allowedRoles={['admin']}
      title="Kendaraan Global"
      subtitle="Data seluruh kendaraan terdaftar dari Customer maupun Go-Show"
    >
      <KendaraanTab />
    </ProtectedShell>
  );
}

