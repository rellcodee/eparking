'use client';

import React from 'react';
import { ProtectedShell } from '@/components/protected-shell';
import { AreaTab } from '@/components/admin/area-tab';

export default function AdminAreaPage() {
  return (
    <ProtectedShell
      allowedRoles={['admin']}
      title="Area Parkir"
      subtitle="Kelola blok parkir & kapasitas slot ITC Depok City"
    >
      <AreaTab />
    </ProtectedShell>
  );
}

