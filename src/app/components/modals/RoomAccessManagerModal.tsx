"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import ComboBox from "../ui/ComboBox";
import { authFetch } from "@/app/providers/AuthProvider";
import { URLs, buildUrl } from "../../config/urls";
import { normalizeApiList } from "../../utils/apiResponse";
import { parsePaginatedResponse } from "../../utils/locationApi";
import { readApiResponseError } from "../../utils/apiError";
import { toastError, toastSuccess } from "../../utils/alerts";
import {
  isPersonnelRoomAccessRecord,
  parseRoomResponse,
  type RoomResponse,
} from "../../types/location";
import styles from "./AppModal.module.css";

interface Personnel {
  id: number;
  fname: string;
  lname: string;
  national_code: string;
  department_name?: string | null;
}

interface RoomAccessManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  baseUrl?: string;
  onAccessChange?: () => void;
}

const getPersonName = (person?: Personnel) =>
  person ? `${person.fname} ${person.lname}`.trim() || "پرسنل" : "پرسنل";

export default function RoomAccessManagerModal({
  isOpen,
  onClose,
  onAccessChange,
}: RoomAccessManagerModalProps) {
  const [rooms, setRooms] = useState<RoomResponse[]>([]);
  const [personnel, setPersonnel] = useState<Personnel[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null);
  const [roomPersonnel, setRoomPersonnel] = useState<Set<number>>(new Set());
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [accessLoading, setAccessLoading] = useState(false);
  const [processingPersonId, setProcessingPersonId] = useState<number | null>(null);
  const [hasChanges, setHasChanges] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [roomsResponse, personnelResponse] = await Promise.all([
        authFetch(buildUrl(`${URLs.fastapi.rooms}/`, { skip: 0, limit: 1000 })),
        authFetch(buildUrl(`${URLs.fastapi.personnel}/`, { skip: 0, limit: 1000 })),
      ]);

      if (!roomsResponse.ok) throw await readApiResponseError(roomsResponse, "خطا در دریافت اماکن");
      if (!personnelResponse.ok) throw await readApiResponseError(personnelResponse, "خطا در دریافت پرسنل");

      const [roomPayload, personnelPayload] = await Promise.all([
        roomsResponse.json(),
        personnelResponse.json(),
      ]);
      setRooms(parsePaginatedResponse(roomPayload, parseRoomResponse).items);
      setPersonnel(normalizeApiList<Personnel>(personnelPayload, ["items"]));
    } catch (error) {
      toastError(error instanceof Error ? error.message : "خطا در بارگذاری اطلاعات", "خطا");
      setRooms([]);
      setPersonnel([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchRoomPersonnel = useCallback(async (roomId: number) => {
    setAccessLoading(true);
    try {
      const response = await authFetch(URLs.fastapi.roomPersonnel(roomId));
      if (!response.ok) throw await readApiResponseError(response, "خطا در دریافت دسترسی‌ها");
      const payload: unknown = await response.json();
      const records = parsePaginatedResponse(
        payload,
        (value) => (isPersonnelRoomAccessRecord(value) ? value : null),
      ).items;
      setRoomPersonnel(new Set(records.map((record) => record.personnel_id)));
    } catch (error) {
      toastError(error instanceof Error ? error.message : "خطا در دریافت دسترسی‌ها", "خطا");
      setRoomPersonnel(new Set());
    } finally {
      setAccessLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setHasChanges(false);
    setSelectedRoomId(null);
    setRoomPersonnel(new Set());
    void fetchData();
  }, [fetchData, isOpen]);

  useEffect(() => {
    if (!isOpen || !selectedRoomId) return;
    void fetchRoomPersonnel(selectedRoomId);
  }, [fetchRoomPersonnel, isOpen, selectedRoomId]);

  const handleClose = () => {
    if (hasChanges) onAccessChange?.();
    onClose();
  };

  const togglePersonnelAccess = async (personId: number, hasAccess: boolean) => {
    if (!selectedRoomId || processingPersonId !== null) return;
    setProcessingPersonId(personId);
    try {
      const response = await authFetch(
        hasAccess
          ? URLs.fastapi.revokeRoomAccess(selectedRoomId, personId)
          : URLs.fastapi.grantRoomAccess(selectedRoomId, personId),
        { method: "POST" },
      );
      if (!response.ok) {
        throw await readApiResponseError(
          response,
          hasAccess ? "خطا در لغو دسترسی" : "خطا در اعطای دسترسی",
        );
      }

      setRoomPersonnel((current) => {
        const next = new Set(current);
        if (hasAccess) next.delete(personId);
        else next.add(personId);
        return next;
      });
      setHasChanges(true);
      const person = personnel.find((item) => item.id === personId);
      toastSuccess(
        hasAccess
          ? `دسترسی ${getPersonName(person)} لغو شد`
          : `دسترسی ${getPersonName(person)} اعطا شد`,
      );
    } catch (error) {
      toastError(error instanceof Error ? error.message : "خطا در تغییر دسترسی", "خطا");
    } finally {
      setProcessingPersonId(null);
    }
  };

  const filteredPersonnel = useMemo(() => {
    const query = searchTerm.trim().toLocaleLowerCase("fa-IR");
    if (!query) return personnel;
    return personnel.filter((person) =>
      `${person.fname} ${person.lname} ${person.national_code} ${person.department_name ?? ""}`
        .toLocaleLowerCase("fa-IR")
        .includes(query),
    );
  }, [personnel, searchTerm]);

  const roomOptions = useMemo(
    () => rooms.map((room) => ({ value: room.id, label: room.name })),
    [rooms],
  );

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onMouseDown={handleClose} role="presentation">
      <section
        className={`${styles.modalCard} ${styles.modalLarge} app-modal-card`}
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="room-access-title"
        dir="rtl"
      >
        <header className={styles.header}>
          <div className={styles.headerCopy}>
            <span className={styles.eyebrow}>کنترل دسترسی</span>
            <h2 id="room-access-title" className={styles.title}>مدیریت دسترسی اماکن</h2>
            <p className={styles.description}>اعطا و لغو دسترسی با مسیرهای فعلی rooms انجام می‌شود.</p>
          </div>
          <button type="button" className={styles.closeButton} onClick={handleClose} aria-label="بستن">×</button>
        </header>

        <div className={styles.body}>
          <ComboBox
            options={roomOptions}
            value={selectedRoomId}
            onChange={(value) => {
              setSelectedRoomId(value);
              setSearchTerm("");
            }}
            label="انتخاب اماکن"
            loading={loading}
            width="100%"
          />

          {selectedRoomId && (
            <div className={styles.fieldsList}>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="room-access-search">جستجوی پرسنل</label>
                <input
                  id="room-access-search"
                  className={styles.input}
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="نام، کد ملی یا واحد"
                />
              </div>

              {accessLoading ? (
                <div className={styles.loadingBox}>در حال دریافت دسترسی‌ها...</div>
              ) : filteredPersonnel.length === 0 ? (
                <div className={styles.emptyState}>پرسنلی یافت نشد.</div>
              ) : (
                <div className={styles.list}>
                  {filteredPersonnel.map((person) => {
                    const hasAccess = roomPersonnel.has(person.id);
                    const isProcessing = processingPersonId === person.id;
                    return (
                      <div key={person.id} className={styles.itemRow}>
                        <div className={styles.itemMain}>
                          <strong>{getPersonName(person)}</strong>
                          <span className={styles.fieldHint}>
                            {person.national_code} {person.department_name ? `• ${person.department_name}` : ""}
                          </span>
                        </div>
                        <button
                          type="button"
                          className={hasAccess ? styles.revokeAction : styles.grantAction}
                          onClick={() => void togglePersonnelAccess(person.id, hasAccess)}
                          disabled={isProcessing || processingPersonId !== null}
                        >
                          {isProcessing ? "..." : hasAccess ? "لغو دسترسی" : "اعطای دسترسی"}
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
