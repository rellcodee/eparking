'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { Camera, CameraRotate, X } from '@phosphor-icons/react';
import { AlertBanner } from './alert-banner';
import { BrandLoader } from './brand-loader';

interface CameraOption {
  id: string;
  label: string;
}

interface QrScannerModalProps {
  open: boolean;
  title?: string;
  subtitle?: string;
  onScan: (decodedText: string) => void;
  onClose: () => void;
}

function formatCameraError(err: unknown): string {
  const raw =
    typeof err === 'string'
      ? err
      : err instanceof Error
        ? err.message
        : err && typeof err === 'object' && 'message' in err
          ? String((err as { message?: unknown }).message ?? '')
          : String(err ?? '');

  const lower = raw.toLowerCase();

  if (lower.includes('notallowed') || lower.includes('permission')) {
    return 'Izin kamera ditolak. Klik ikon kamera/gembok di address bar browser lalu pilih Izinkan (Allow), kemudian klik Coba Lagi.';
  }
  if (lower.includes('notfound') || lower.includes('requested device not found')) {
    return 'Tidak ada kamera yang terdeteksi pada perangkat ini. Pastikan webcam terpasang atau gunakan input manual/scanner USB.';
  }
  if (
    lower.includes('notreadable') ||
    lower.includes('could not start video') ||
    lower.includes('trackstarterror') ||
    lower.includes('in use')
  ) {
    return 'Kamera sedang digunakan aplikasi atau tab browser lain. Tutup aplikasi/tab tersebut lalu klik Coba Lagi.';
  }
  if (lower.includes('secure context') || lower.includes('https')) {
    return 'Kamera membutuhkan HTTPS atau localhost. Buka halaman via link HTTPS (ngrok) jika mengakses dari HP.';
  }

  return raw.trim() || 'Gagal mengakses kamera perangkat.';
}

export function QrScannerModal({
  open,
  title = 'Scan QR / Barcode',
  subtitle = 'Arahkan kamera ke QR Code atau barcode pada tiket',
  onScan,
  onClose,
}: QrScannerModalProps) {
  const reactId = useId();
  const readerElementId = `eparking-qr-reader-${reactId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const [starting, setStarting] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cameras, setCameras] = useState<CameraOption[]>([]);
  const [cameraIdx, setCameraIdx] = useState<number | null>(null);
  const [retrySeed, setRetrySeed] = useState(0);

  const onScanRef = useRef(onScan);
  const onCloseRef = useRef(onClose);
  const handledRef = useRef(false);

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;

    handledRef.current = false;

    let cancelled = false;
    let html5QrCode: import('html5-qrcode').Html5Qrcode | null = null;
    let isRunning = false;

    const safeStop = async (
      instance: import('html5-qrcode').Html5Qrcode | null,
    ) => {
      if (!instance) return;
      try {
        if (isRunning) {
          isRunning = false;
          await instance.stop();
        }
        instance.clear();
      } catch {
        // Abaikan error cleanup
      }
    };

    const startScanner = async () => {
      await Promise.resolve();
      if (cancelled) return;
      setStarting(true);
      setErrorMsg(null);

      if (typeof window !== 'undefined' && !window.isSecureContext) {
        setErrorMsg(
          'Kamera membutuhkan koneksi HTTPS atau localhost. Buka lewat ngrok/HTTPS jika mengakses dari HP.',
        );
        setStarting(false);
        return;
      }

      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        setErrorMsg('Browser ini tidak mendukung akses kamera.');
        setStarting(false);
        return;
      }

      try {
        const { Html5Qrcode } = await import('html5-qrcode');
        if (cancelled) return;

        const scanner = new Html5Qrcode(readerElementId, { verbose: false });
        html5QrCode = scanner;

        const scanConfig = {
          fps: 12,
          qrbox: { width: 230, height: 230 },
          aspectRatio: 1,
        };

        const handleSuccess = (decodedText: string) => {
          if (handledRef.current || cancelled) return;
          const cleaned = decodedText.trim();
          if (!cleaned) return;

          handledRef.current = true;
          safeStop(scanner).finally(() => {
            onScanRef.current(cleaned);
            onCloseRef.current();
          });
        };

        // Susun kandidat kamera berurutan: pilihan manual -> kamera belakang -> kamera depan/webcam
        const targets: Array<string | MediaTrackConstraints> = [];
        if (cameraIdx !== null && cameras[cameraIdx]) {
          targets.push(cameras[cameraIdx].id);
        } else {
          targets.push({ facingMode: 'environment' });
          targets.push({ facingMode: 'user' });
        }

        let lastError: unknown = null;
        let started = false;

        for (const target of targets) {
          if (cancelled) return;
          try {
            await scanner.start(target, scanConfig, handleSuccess, () => {});
            if (cancelled) {
              isRunning = true;
              await safeStop(scanner);
              return;
            }
            isRunning = true;
            started = true;
            break;
          } catch (err) {
            lastError = err;
          }
        }

        // Fallback terakhir: coba enumerasi device ID eksplisit (berguna untuk webcam USB/browser tertentu)
        if (!started && !cancelled) {
          const detected = await Html5Qrcode.getCameras().catch(() => []);
          for (const cam of detected) {
            if (cancelled) return;
            try {
              await scanner.start(cam.id, scanConfig, handleSuccess, () => {});
              if (cancelled) {
                isRunning = true;
                await safeStop(scanner);
                return;
              }
              isRunning = true;
              started = true;
              break;
            } catch (err) {
              lastError = err;
            }
          }
        }

        if (!started) {
          throw lastError ?? new Error('Kamera tidak tersedia');
        }

        // Setelah izin kamera aktif, ambil daftar semua kamera untuk tombol switch kamera
        const detected = await Html5Qrcode.getCameras().catch(() => []);
        if (!cancelled) {
          setCameras(
            detected.map((c) => ({
              id: c.id,
              label: c.label || 'Kamera',
            })),
          );
          setStarting(false);
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(formatCameraError(err));
          setStarting(false);
        }
      }
    };

    startScanner();

    return () => {
      cancelled = true;
      void safeStop(html5QrCode);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, cameraIdx, retrySeed, readerElementId]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="bg-white rounded-3xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-[#E6F7E8] text-[#00AA13] flex items-center justify-center shrink-0">
              <Camera size={20} weight="duotone" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-sm text-[#101828] truncate">
                {title}
              </h3>
              <p className="text-[11px] text-slate-500 truncate">{subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {cameras.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setCameraIdx((prev) =>
                    prev === null ? 1 : (prev + 1) % cameras.length,
                  )
                }
                title="Ganti kamera"
                className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-[#00AA13] transition cursor-pointer"
              >
                <CameraRotate size={18} weight="bold" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup kamera"
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            >
              <X size={18} weight="bold" />
            </button>
          </div>
        </div>

        {/* Camera Viewport */}
        <div className="p-5 space-y-4">
          {errorMsg && <AlertBanner variant="error" message={errorMsg} />}

          <div className="relative rounded-2xl overflow-hidden bg-[#101828] min-h-[260px] flex items-center justify-center">
            {starting && !errorMsg && (
              <div className="absolute inset-0 z-10 bg-[#F5F6F8] flex items-center justify-center">
                <BrandLoader size="sm" />
              </div>
            )}

            <div id={readerElementId} className="w-full" />
          </div>

          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
            <span>Mendukung QR Code & Barcode 1D</span>
            <div className="flex items-center gap-2">
              {errorMsg && (
                <button
                  type="button"
                  onClick={() => setRetrySeed((n) => n + 1)}
                  className="px-4 py-2 rounded-full bg-[#E6F7E8] hover:bg-[#d4f2d8] text-[#00880D] font-bold transition cursor-pointer"
                >
                  Coba Lagi
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
