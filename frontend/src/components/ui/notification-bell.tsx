'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowSquareOut,
  Bell,
  CheckCircle,
  Checks,
  CreditCard,
  Envelope,
  EnvelopeOpen,
  Info,
  Trash,
  WarningCircle,
} from '@phosphor-icons/react';
import { apiFetch } from '@/lib/api';
import type {
  NotifikasiItem,
  NotifikasiResponse,
  TipeNotifikasi,
} from '@/types/api';

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(
    0,
    Math.floor((Date.now() - new Date(iso).getTime()) / 1000),
  );
  if (diffSec < 60) return 'Baru saja';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  return new Date(iso).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
  });
}

function formatFullDateTime(iso: string): string {
  return new Date(iso).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const TYPE_STYLE_MAP: Record<
  TipeNotifikasi,
  {
    label: string;
    bg: string;
    text: string;
    icon: React.ComponentType<{ size?: number; weight?: 'duotone' }>;
  }
> = {
  payment: {
    label: 'Pembayaran',
    bg: 'bg-[#E6F7E8]',
    text: 'text-[#00AA13]',
    icon: CreditCard,
  },
  success: {
    label: 'Berhasil',
    bg: 'bg-[#E6F7E8]',
    text: 'text-[#00AA13]',
    icon: CheckCircle,
  },
  warning: {
    label: 'Peringatan',
    bg: 'bg-amber-100',
    text: 'text-amber-700',
    icon: WarningCircle,
  },
  info: {
    label: 'Informasi',
    bg: 'bg-sky-100',
    text: 'text-sky-700',
    icon: Info,
  },
};

export function NotificationBell() {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);

  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotifikasiItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selectedItem, setSelectedItem] = useState<NotifikasiItem | null>(null);

  const fetchNotifications = useCallback(async () => {
    try {
      const data = await apiFetch<NotifikasiResponse>('/notifikasi?limit=25');
      setItems(data.items);
      setUnreadCount(data.unread_count);
    } catch {
      // Abaikan error polling agar tidak mengganggu shell utama
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiFetch<NotifikasiResponse>('/notifikasi?limit=25')
      .then((data) => {
        if (!active) return;
        setItems(data.items);
        setUnreadCount(data.unread_count);
      })
      .catch(() => {});

    const onRefreshSignal = () => {
      // Beri jeda singkat agar write backend selesai sebelum membaca ulang
      window.setTimeout(() => {
        fetchNotifications();
      }, 200);
    };

    window.addEventListener('eparking:notifications-refresh', onRefreshSignal);

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchNotifications();
      }
    }, 20000);

    return () => {
      active = false;
      window.removeEventListener(
        'eparking:notifications-refresh',
        onRefreshSignal,
      );
      window.clearInterval(timer);
    };
  }, [fetchNotifications]);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
        setSelectedItem(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (selectedItem) {
          setSelectedItem(null);
        } else {
          setOpen(false);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, selectedItem]);

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (!next) {
      setSelectedItem(null);
    } else {
      setLoading(true);
      fetchNotifications().finally(() => setLoading(false));
    }
  };

  const applyReadState = async (item: NotifikasiItem, nextRead: boolean) => {
    if (item.is_read === nextRead) return;

    setItems((prev) =>
      prev.map((n) =>
        n.id_notifikasi === item.id_notifikasi ? { ...n, is_read: nextRead } : n,
      ),
    );
    setSelectedItem((prev) =>
      prev?.id_notifikasi === item.id_notifikasi
        ? { ...prev, is_read: nextRead }
        : prev,
    );
    setUnreadCount((prev) =>
      nextRead ? Math.max(0, prev - 1) : prev + 1,
    );

    try {
      await apiFetch(
        `/notifikasi/${item.id_notifikasi}/${nextRead ? 'read' : 'unread'}`,
        { method: 'PATCH' },
      );
    } catch {
      fetchNotifications();
    }
  };

  const handleOpenItem = async (item: NotifikasiItem) => {
    const opened = item.is_read ? item : { ...item, is_read: true };
    setSelectedItem(opened);
    if (!item.is_read) {
      await applyReadState(item, true);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setSelectedItem((prev) => (prev ? { ...prev, is_read: true } : null));
    setUnreadCount(0);
    try {
      await apiFetch('/notifikasi/read-all', { method: 'PATCH' });
    } catch {
      fetchNotifications();
    }
  };

  const handleDeleteOne = async (
    item: NotifikasiItem,
    e?: React.MouseEvent,
  ) => {
    e?.stopPropagation();
    setItems((prev) =>
      prev.filter((n) => n.id_notifikasi !== item.id_notifikasi),
    );
    if (!item.is_read) {
      setUnreadCount((prev) => Math.max(0, prev - 1));
    }
    if (selectedItem?.id_notifikasi === item.id_notifikasi) {
      setSelectedItem(null);
    }

    try {
      await apiFetch(`/notifikasi/${item.id_notifikasi}`, { method: 'DELETE' });
    } catch {
      fetchNotifications();
    }
  };

  const handleDeleteAll = async () => {
    if (items.length === 0) return;
    setItems([]);
    setSelectedItem(null);
    setUnreadCount(0);
    try {
      await apiFetch('/notifikasi', { method: 'DELETE' });
    } catch {
      fetchNotifications();
    }
  };

  const handleNavigateLink = (link: string) => {
    setOpen(false);
    setSelectedItem(null);
    router.push(link);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label="Notifikasi"
        aria-expanded={open}
        className={`relative w-10 h-10 rounded-full border flex items-center justify-center transition cursor-pointer ${
          open
            ? 'bg-[#E6F7E8] border-[#00AA13]/40 text-[#00880D]'
            : unreadCount > 0
              ? 'bg-red-50/70 border-red-200 text-[#101828] hover:bg-red-50'
              : 'bg-[#F5F6F8] border-slate-200 text-slate-600 hover:bg-white hover:text-[#101828]'
        }`}
      >
        <Bell size={19} weight={unreadCount > 0 ? 'fill' : 'duotone'} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex items-center justify-center">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
            <span className="relative min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums ring-2 ring-white shadow-xs">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2.5 w-[calc(100vw-2rem)] sm:w-[400px] max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl shadow-slate-900/12 overflow-hidden z-40">
          {selectedItem ? (
            /* Tampilan Detail Pesan Saat Dibuka */
            (() => {
              const style =
                TYPE_STYLE_MAP[selectedItem.tipe] ?? TYPE_STYLE_MAP.info;
              const Icon = style.icon;

              return (
                <div className="flex flex-col">
                  <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedItem(null)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#101828] cursor-pointer"
                    >
                      <ArrowLeft size={15} weight="bold" />
                      <span>Kembali</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          applyReadState(selectedItem, !selectedItem.is_read)
                        }
                        title={
                          selectedItem.is_read
                            ? 'Tandai belum dibaca'
                            : 'Tandai sudah dibaca'
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200/80 text-[11px] font-semibold text-slate-700 transition cursor-pointer"
                      >
                        {selectedItem.is_read ? (
                          <>
                            <Envelope size={13} weight="bold" />
                            <span>Belum dibaca</span>
                          </>
                        ) : (
                          <>
                            <EnvelopeOpen size={13} weight="bold" />
                            <span>Tandai dibaca</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteOne(selectedItem)}
                        title="Hapus notifikasi ini"
                        className="p-1.5 rounded-full text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                      >
                        <Trash size={15} weight="bold" />
                      </button>
                    </div>
                  </div>

                  <div className="p-5 space-y-4">
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${style.bg} ${style.text}`}
                      >
                        <Icon size={20} weight="duotone" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${style.bg} ${style.text}`}
                          >
                            {style.label}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {formatFullDateTime(selectedItem.created_at)}
                          </span>
                        </div>
                        <h4 className="text-sm font-extrabold text-[#101828] leading-snug">
                          {selectedItem.judul}
                        </h4>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed bg-[#F5F6F8] rounded-2xl p-3.5 border border-slate-200/60">
                      {selectedItem.pesan}
                    </p>

                    {selectedItem.link && (
                      <button
                        type="button"
                        onClick={() => handleNavigateLink(selectedItem.link!)}
                        className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-[#00AA13] hover:bg-[#008E10] text-white text-xs font-bold transition cursor-pointer"
                      >
                        <span>Buka Halaman Terkait</span>
                        <ArrowSquareOut size={15} weight="bold" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })()
          ) : (
            /* Tampilan Daftar Notifikasi */
            <>
              <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-extrabold text-[#101828]">
                    Notifikasi
                  </h3>
                  {unreadCount > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-50 text-red-600 text-[10px] font-bold tabular-nums">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                      {unreadCount} baru
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#00AA13] hover:text-[#00880D] cursor-pointer"
                    >
                      <Checks size={14} weight="bold" />
                      <span>Tandai semua</span>
                    </button>
                  )}

                  {items.length > 0 && (
                    <button
                      type="button"
                      onClick={handleDeleteAll}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash size={13} weight="bold" />
                      <span>Hapus semua</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
                {loading && items.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-400">
                    Memuat notifikasi...
                  </div>
                ) : items.length === 0 ? (
                  <div className="py-10 px-6 text-center space-y-2">
                    <div className="w-11 h-11 rounded-2xl bg-[#E6F7E8] text-[#00AA13] flex items-center justify-center mx-auto">
                      <Bell size={20} weight="duotone" />
                    </div>
                    <p className="text-xs font-bold text-[#101828]">
                      Belum ada notifikasi
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Notifikasi booking, pembatalan, keluar parkir, dan pembayaran akan muncul di sini.
                    </p>
                  </div>
                ) : (
                  items.map((item) => {
                    const style =
                      TYPE_STYLE_MAP[item.tipe] ?? TYPE_STYLE_MAP.info;
                    const Icon = style.icon;
                    return (
                      <div
                        key={item.id_notifikasi}
                        onClick={() => handleOpenItem(item)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleOpenItem(item);
                          }
                        }}
                        className={`group w-full text-left px-4 py-3.5 flex items-start gap-3 transition cursor-pointer ${
                          item.is_read
                            ? 'bg-white hover:bg-slate-50/80'
                            : 'bg-red-50/35 hover:bg-red-50/55'
                        }`}
                      >
                        <div className="relative shrink-0 mt-0.5">
                          <div
                            className={`w-9 h-9 rounded-2xl flex items-center justify-center ${style.bg} ${style.text}`}
                          >
                            <Icon size={18} weight="duotone" />
                          </div>
                          {!item.is_read && (
                            <span
                              aria-label="Belum dibaca"
                              className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-white"
                            />
                          )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-start justify-between gap-2">
                            <p
                              className={`text-xs leading-snug ${
                                item.is_read
                                  ? 'font-semibold text-slate-700'
                                  : 'font-extrabold text-[#101828]'
                              }`}
                            >
                              {item.judul}
                            </p>
                            <span className="text-[10px] font-medium text-slate-400 shrink-0">
                              {formatRelativeTime(item.created_at)}
                            </span>
                          </div>

                          <p className="text-[11px] text-slate-600 leading-relaxed line-clamp-2">
                            {item.pesan}
                          </p>

                          <div className="flex items-center justify-between pt-1">
                            <span className="text-[10px] font-semibold text-[#00AA13]">
                              Klik untuk buka pesan
                            </span>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  applyReadState(item, !item.is_read);
                                }}
                                title={
                                  item.is_read
                                    ? 'Tandai belum dibaca'
                                    : 'Tandai sudah dibaca'
                                }
                                className="p-1 rounded-lg text-slate-400 hover:text-[#00AA13] hover:bg-[#E6F7E8] transition cursor-pointer"
                              >
                                {item.is_read ? (
                                  <Envelope size={14} weight="bold" />
                                ) : (
                                  <EnvelopeOpen size={14} weight="bold" />
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={(e) => handleDeleteOne(item, e)}
                                title="Hapus pesan"
                                className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                              >
                                <Trash size={14} weight="bold" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
