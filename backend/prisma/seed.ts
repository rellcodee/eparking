import { PrismaClient, RoleUser, JenisKendaraan } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Memulai seeding database E-Parking...');

  const hashedPassword = await bcrypt.hash('password123', 10);

  // 1. Buat User Awal (Admin, Petugas, Owner, Customer) - idempoten & password ter-hash
  await prisma.tb_user.upsert({
    where: { username: 'admin' },
    update: { password: hashedPassword },
    create: {
      nama_lengkap: 'Administrator E-Parking',
      username: 'admin',
      password: hashedPassword,
      role: RoleUser.admin,
      status_aktif: true,
    },
  });

  await prisma.tb_user.upsert({
    where: { username: 'petugas1' },
    update: { password: hashedPassword },
    create: {
      nama_lengkap: 'Babeh Mahjong',
      username: 'petugas1',
      password: hashedPassword,
      role: RoleUser.petugas,
      status_aktif: true,
    },
  });

  await prisma.tb_user.upsert({
    where: { username: 'owner1' },
    update: { password: hashedPassword },
    create: {
      nama_lengkap: 'Idham Kholid',
      username: 'owner1',
      password: hashedPassword,
      role: RoleUser.owner,
      status_aktif: true,
    },
  });

  const customer = await prisma.tb_user.upsert({
    where: { username: 'customer1' },
    update: { password: hashedPassword },
    create: {
      nama_lengkap: 'Ahmad Dermawan',
      username: 'customer1',
      password: hashedPassword,
      role: RoleUser.customer,
      status_aktif: true,
    },
  });

  console.log('✅ User berhasil di-seed (password: password123): admin, petugas1, owner1, customer1');

  // 2. Buat Master Area Parkir (Blok A & Blok B) jika belum ada
  const existingAreaA = await prisma.tb_area_parkir.findFirst({
    where: { nama_area: 'Blok A - Ground Floor (Mobil & Motor)' },
  });
  if (!existingAreaA) {
    await prisma.tb_area_parkir.create({
      data: {
        nama_area: 'Blok A - Ground Floor (Mobil & Motor)',
        kapasitas: 20,
        terisi: 0,
        jenis_diizinkan: [JenisKendaraan.mobil, JenisKendaraan.motor],
      },
    });
  } else if (!existingAreaA.jenis_diizinkan) {
    await prisma.tb_area_parkir.update({
      where: { id_area: existingAreaA.id_area },
      data: { jenis_diizinkan: [JenisKendaraan.mobil, JenisKendaraan.motor] },
    });
  }

  const existingAreaB = await prisma.tb_area_parkir.findFirst({
    where: { nama_area: 'Blok B - Basement (Khusus Mobil)' },
  });
  if (!existingAreaB) {
    await prisma.tb_area_parkir.create({
      data: {
        nama_area: 'Blok B - Basement (Khusus Mobil)',
        kapasitas: 30,
        terisi: 0,
        jenis_diizinkan: [JenisKendaraan.mobil],
      },
    });
  } else if (!existingAreaB.jenis_diizinkan) {
    await prisma.tb_area_parkir.update({
      where: { id_area: existingAreaB.id_area },
      data: { jenis_diizinkan: [JenisKendaraan.mobil] },
    });
  }

  console.log('✅ Master Area siap: Blok A (20 slot), Blok B (30 slot)');

  // 3. Buat Master Tarif Parkir (Motor, Mobil, Lainnya) jika belum ada
  const defaultTarifs = [
    { jenis_kendaraan: JenisKendaraan.motor, tarif_per_jam: 2000 },
    { jenis_kendaraan: JenisKendaraan.mobil, tarif_per_jam: 5000 },
    { jenis_kendaraan: JenisKendaraan.lainnya, tarif_per_jam: 8000 },
  ];

  for (const t of defaultTarifs) {
    const existing = await prisma.tb_tarif.findFirst({
      where: { jenis_kendaraan: t.jenis_kendaraan },
    });
    if (!existing) {
      await prisma.tb_tarif.create({ data: t });
    }
  }

  console.log('✅ Master Tarif siap: Motor Rp2.000, Mobil Rp5.000, Lainnya Rp8.000');

  // 4. Buat Kendaraan di Garasi Customer1 jika belum ada
  const defaultVehicles = [
    {
      plat_nomor: 'B 1234 ABC',
      jenis_kendaraan: JenisKendaraan.mobil,
      warna: 'Hitam Metalik',
      pemilik: customer.nama_lengkap,
      id_user: customer.id_user,
    },
    {
      plat_nomor: 'B 5678 XYZ',
      jenis_kendaraan: JenisKendaraan.motor,
      warna: 'Putih',
      pemilik: customer.nama_lengkap,
      id_user: customer.id_user,
    },
  ];

  for (const v of defaultVehicles) {
    const existing = await prisma.tb_kendaraan.findFirst({
      where: { plat_nomor: v.plat_nomor, id_user: customer.id_user },
    });
    if (!existing) {
      await prisma.tb_kendaraan.create({ data: v });
    }
  }

  console.log('✅ Kendaraan Garasi siap: B 1234 ABC (Mobil), B 5678 XYZ (Motor)');
  console.log('🎉 Seeding selesai! Database siap untuk testing.');
}

main()
  .catch((e) => {
    console.error('❌ Error saat seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
