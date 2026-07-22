"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import ComboBox from "../ui/ComboBox";
import { authFetch } from "@/app/providers/AuthProvider";
import { URLs, buildUrl } from "../../config/urls";
import { normalizeApiList } from "../../utils/apiResponse";
import { parsePaginatedResponse } from "../../utils/locationApi";
import { readApiResponseError } from "../../utils/apiError";
import { toastError, toastSuccess } from "../../utils/alerts";
import { isRoomResponse, type RoomResponse } from "../../types/location";
import styles from "./AppModal.module.css";

interface Personnel {
  id: number;
  fname: string;
  lname: string;
  national_code: string;
}

interface GrantMultipleAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  baseUrl?: string;
  onAccessChange?: () => void;
}

const personName = (person?: Personnel) =>
  person ? `${person.fname} ${person.lname}`.trim() || "پرسنل" : "پرسنل";

export default function GrantMultipleAccessModal({
  isOpen,
  onClose,
  onAccessChange,
}: GrantMultipleAccessModalProps) {
  const [personnel, setPersonnel] = useState<Personnel[]>([]);
  const [rooms, setRooms] = useState<RoomResponse[]>([]);
  const [selectedPersonnelId, setSelectedPersonnelId] = useState<number | null>(null);
  const [personnelRooms, setPersonnelRooms] = useState<Set<number>>(new Set());
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [accessLoading, setAccessLoading] = useState(false);
  const [processingRoomId, setProcessingRoomId] = useState<number | null>(null);
  const [changed, setChanged] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [personnelResponse, roomResponse] = await Promise.all([
        authFetch(buildUrl(`${URLs.fastapi.personnel}/`, { offset: 0, limit: 1000, contract: "current" })),
        authFetch(buildUrl(`${URLs.fastapi.rooms}/`, { offset: 0, limit: 1000 })),
      ]);
      if (!personnelResponse.ok) throw await readApiResponseError(personnelResponse, "خطا در دریافت پرسنل");
      if (!roomResponse.ok) throw await readApiResponseError(roomResponse, "خطا در دریافت اماکن");
      const [personnelPayload, roomPayload] = await Promise.all([
        personnelResponse.json(),
        roomResponse.json(),
      ]);
      setPersonnel(normalizeApiList<Personnel>(personnelPayload, ["items"]));
      setRooms(parsePaginatedResponse(roomPayload, isRoomResponse).items);
    } catch (error) {
      toastError(error instanceof Error ? error.message : "خطا در بارگذاری اطلاعات", "خطا");
      setPersonnel([]);
      setRooms([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchPersonnelRooms = useCallback(async (personnelId: number) => {
    setAccessLoading(true);
    try {
      const response = await authFetch(
        URLs.fastapi.personnelRooms(personnelId),
      );
      if (!response.ok) throw await readApiResponseError(response, "خطا در دریافت دسترسی‌ها");
      const payload: unknown = await response.json();
      const roomRows = parsePaginatedResponse(payload, isRoomResponse).items;
      setPersonnelRooms(new Set(roomRows.map((room) => room.id)));
    } catch (error) {
      toastError(error instanceof Error ? error.message : "خطا در دریافت دسترسی‌ها", "خطا");
      setPersonnelRooms(new Set());
    } finally {
      setAccessLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedPersonnelId(null);
    setPersonnelRooms(new Set());
    setChanged(false);
    void fetchData();
  }, [fetchData, isOpen]);

  useEffect(() => {
    if (!isOpen || !selectedPersonnelId) return;
    void fetchPersonnelRooms(selectedPersonnelId);
  }, [fetchPersonnelRooms, isOpen, selectedPersonnelId]);

  const handleClose = () => {
    if (changed) onAccessChange?.();
    onClose();
  };

  const toggleRoom = async (room: RoomResponse) => {
    if (!selectedPersonnelId || processingRoomId !== null) return;
    const hasAccess = personnelRooms.has(room.id);
    setProcessingRoomId(room.id);
    try {
      const response = await authFetch(
        hasAccess
          ? URLs.fastapi.revokeRoomAccess(room.id, selectedPersonnelId)
          : URLs.fastapi.grantRoomAccess(room.id, selectedPersonnelId),
        { method: "POST" },
      );
      if (!response.ok) {
        throw await readApiResponseError(
          response,
          hasAccess ? "خطا در لغو دسترسی" : "خطا در اعطای دسترسی",
        );
      }
      setPersonnelRooms((current) => {
        const next = new Set(current);
        if (hasAccess) next.delete(room.id);
        else next.add(room.id);
        return next;
      });
      setChanged(true);
      toastSuccess(hasAccess ? `دسترسی به «${room.name}» لغو شد` : `دسترسی به «${room.name}» اعطا شد`);
    } catch (error) {
      toastError(error instanceof Error ? error.message : "خطا در تغییر دسترسی", "خطا");
    } finally {
      setProcessingRoomId(null);
    }
  };

  const filteredRooms = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("fa-IR");
    if (!query) return rooms;
    return rooms.filter((room) =>
      `${room.name} ${room.description ?? ""}`.toLocaleLowerCase("fa-IR").includes(query),
    );
  }, [rooms, search]);

  const personnelOptions = useMemo(
    () => personnel.map((person) => ({ value: person.id, label: `${personName(person)} (${person.national_code})` })),
    [personnel],
  );

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onMouseDown={handleClose} role="presentation">
      <section
        className={`${styles.modalCard} ${styles.modalLarge} app-modal-card`}
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="grant-multiple-title"
        dir="rtl"
      >
        <header className={styles.header}>
          <div className={styles.headerCopy}>
            <span className={styles.eyebrow}>دسترسی پرسنل</span>
            <h2 id="grant-multiple-title" className={styles.title}>تخصیص اماکن به پرسنل</h2>
            <p className={styles.description}>یک پرسنل را انتخاب و دسترسی او به اماکن را مدیریت کنید.</p>
          </div>
          <button type="button" className={styles.closeButton} onClick={handleClose} aria-label="بستن">×</button>
        </header>

        <div className={styles.body}>
          <ComboBox
            options={personnelOptions}
            value={selectedPersonnelId}
            onChange={(value) => {
              setSelectedPersonnelId(value);
              setSearch("");
            }}
            label="پرسنل"
            loading={loading}
            width="100%"
          />

          {selectedPersonnelId && (
            <div className={styles.fieldsList}>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="room-search">جستجوی اماکن</label>
                <input
                  id="room-search"
                  className={styles.input}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>

              {accessLoading ? (
                <div className={styles.loadingBox}>در حال دریافت دسترسی‌ها...</div>
              ) : (
                <div className={styles.list}>
                  {filteredRooms.map((room) => {
                    const hasAccess = personnelRooms.has(room.id);
                    const processing = processingRoomId === room.id;
                    return (
                      <div key={room.id} className={styles.itemRow}>
                        <div className={styles.itemMain}>
                          <strong>{room.name}</strong>
                          <span className={styles.fieldHint}>{room.description || "بدون توضیحات"}</span>
                        </div>
                        <button
                          type="button"
                          className={hasAccess ? styles.revokeAction : styles.grantAction}
                          onClick={() => void toggleRoom(room)}
                          disabled={processing || processingRoomId !== null}
                        >
                          {processing ? "..." : hasAccess ? "لغو دسترسی" : "اعطای دسترسی"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <footer className={styles.footer}>
          <button type="button" className={styles.primaryAction} onClick={handleClose}>بستن</button>
        </footer>
      </section>
    </div>
  );
}
