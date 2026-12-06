'use client';

import React from 'react';
import { ProtectedShell } from '@/components/protected-shell';
import { UsersTab } from '@/components/admin/users-tab';

export default function AdminUsersPage() {
  return (
    <ProtectedShell
      allowedRoles={['admin']}
      title="Manajemen Pengguna"
      subtitle="Kelola akun admin, petugas, owner, dan status akses pengguna"
    >
      <UsersTab />
    </ProtectedShell>
  );
}

