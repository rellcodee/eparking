-- CreateTable
CREATE TABLE `tb_user` (
    `id_user` VARCHAR(191) NOT NULL,
    `nama_lengkap` VARCHAR(100) NOT NULL,
    `username` VARCHAR(50) NOT NULL,
    `password` VARCHAR(255) NOT NULL,
    `role` ENUM('admin', 'petugas', 'owner', 'customer') NOT NULL,
    `status_aktif` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `tb_user_username_key`(`username`),
    PRIMARY KEY (`id_user`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_area_parkir` (
    `id_area` VARCHAR(191) NOT NULL,
    `nama_area` VARCHAR(100) NOT NULL,
    `kapasitas` INTEGER NOT NULL,
    `terisi` INTEGER NOT NULL DEFAULT 0,
    `jenis_diizinkan` JSON NULL,

    PRIMARY KEY (`id_area`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_tarif` (
    `id_tarif` VARCHAR(191) NOT NULL,
    `jenis_kendaraan` ENUM('motor', 'mobil', 'lainnya') NOT NULL,
    `tarif_per_jam` INTEGER NOT NULL,

    PRIMARY KEY (`id_tarif`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_kendaraan` (
    `id_kendaraan` VARCHAR(191) NOT NULL,
    `plat_nomor` VARCHAR(20) NOT NULL,
    `jenis_kendaraan` ENUM('motor', 'mobil', 'lainnya') NOT NULL,
    `warna` VARCHAR(30) NOT NULL,
    `pemilik` VARCHAR(100) NOT NULL,
    `id_user` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`id_kendaraan`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_transaksi` (
    `id_parkir` VARCHAR(191) NOT NULL,
    `id_kendaraan` VARCHAR(191) NOT NULL,
    `waktu_masuk` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `waktu_keluar` DATETIME(3) NULL,
    `id_tarif` VARCHAR(191) NULL,
    `durasi_jam` INTEGER NULL,
    `biaya_total` INTEGER NULL,
    `status` ENUM('masuk', 'keluar') NOT NULL DEFAULT 'masuk',
    `id_user` VARCHAR(191) NOT NULL,
    `id_area` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`id_parkir`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_pembayaran` (
    `id_pembayaran` VARCHAR(191) NOT NULL,
    `id_parkir` VARCHAR(191) NOT NULL,
    `order_id` VARCHAR(100) NOT NULL,
    `metode` ENUM('cash', 'qris') NOT NULL,
    `nominal` INTEGER NOT NULL,
    `uang_diterima` INTEGER NULL,
    `kembalian` INTEGER NULL,
    `status` ENUM('pending', 'paid', 'expired', 'failed') NOT NULL DEFAULT 'pending',
    `qr_string` TEXT NULL,
    `payment_url` TEXT NULL,
    `dibayar_di_gerbang` BOOLEAN NOT NULL DEFAULT true,
    `waktu_bayar` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `tb_pembayaran_order_id_key`(`order_id`),
    PRIMARY KEY (`id_pembayaran`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_log_aktivitas` (
    `id_log` VARCHAR(191) NOT NULL,
    `id_user` VARCHAR(191) NOT NULL,
    `aktivitas` TEXT NOT NULL,
    `waktu_aktivitas` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id_log`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tb_notifikasi` (
    `id_notifikasi` VARCHAR(191) NOT NULL,
    `id_user` VARCHAR(191) NOT NULL,
    `judul` VARCHAR(120) NOT NULL,
    `pesan` TEXT NOT NULL,
    `tipe` ENUM('info', 'success', 'warning', 'payment') NOT NULL DEFAULT 'info',
    `link` VARCHAR(255) NULL,
    `is_read` BOOLEAN NOT NULL DEFAULT false,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `tb_notifikasi_id_user_is_read_created_at_idx`(`id_user`, `is_read`, `created_at`),
    PRIMARY KEY (`id_notifikasi`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `tb_kendaraan` ADD CONSTRAINT `tb_kendaraan_id_user_fkey` FOREIGN KEY (`id_user`) REFERENCES `tb_user`(`id_user`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_transaksi` ADD CONSTRAINT `tb_transaksi_id_kendaraan_fkey` FOREIGN KEY (`id_kendaraan`) REFERENCES `tb_kendaraan`(`id_kendaraan`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_transaksi` ADD CONSTRAINT `tb_transaksi_id_tarif_fkey` FOREIGN KEY (`id_tarif`) REFERENCES `tb_tarif`(`id_tarif`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_transaksi` ADD CONSTRAINT `tb_transaksi_id_user_fkey` FOREIGN KEY (`id_user`) REFERENCES `tb_user`(`id_user`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_transaksi` ADD CONSTRAINT `tb_transaksi_id_area_fkey` FOREIGN KEY (`id_area`) REFERENCES `tb_area_parkir`(`id_area`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_pembayaran` ADD CONSTRAINT `tb_pembayaran_id_parkir_fkey` FOREIGN KEY (`id_parkir`) REFERENCES `tb_transaksi`(`id_parkir`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_log_aktivitas` ADD CONSTRAINT `tb_log_aktivitas_id_user_fkey` FOREIGN KEY (`id_user`) REFERENCES `tb_user`(`id_user`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tb_notifikasi` ADD CONSTRAINT `tb_notifikasi_id_user_fkey` FOREIGN KEY (`id_user`) REFERENCES `tb_user`(`id_user`) ON DELETE CASCADE ON UPDATE CASCADE;
