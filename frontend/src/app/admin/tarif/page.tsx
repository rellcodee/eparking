'use client';

import React from 'react';
import { ProtectedShell } from '@/components/protected-shell';
import { TarifTab } from '@/components/admin/tarif-tab';

export default function AdminTarifPage() {
  return (
    <ProtectedShell
      allowedRoles={['admin']}
      title="Tarif Parkir"
      subtitle="Atur skema tarif per jam sesuai kategori kendaraan"
    >
      <TarifTab />
    </ProtectedShell>
  );
}

