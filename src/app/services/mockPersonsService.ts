// src/app/services/mockPersonsService.ts
import { MOCK_CONFIG } from "../config/testMode";

type PersonLog = {
  id: number;
  person: string;
  confidence: number;
  detection_time: string;
  face_image_url: string;
};

// Sample Persian names
const GUEST_NAMES = ["ناشناس", "مهمان ناشناس", "بازدیدکننده", "مراجعه‌کننده", "مهمان ویژه", "ناشناس", "بازاریاب", "مشتری"];

const EMPLOYEE_NAMES = ["علی محمدی", "سارا احمدی", "محمد رضایی", "زهرا کریمی", "حسین نوری", "مریم حسینی", "رضا مرادی", "فاطمه زارع", "مهدی عباسی", "الناز موسوی", "امیر تهرانی", "نیلوفر صادقی"];

const generateMockFaceImage = (seed: number): string => {
  // Generate a simple avatar-style image
  const canvas = document.createElement("canvas");
  canvas.width = 100;
  canvas.height = 100;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Generate a consistent color based on seed
    const hue = (seed * 50) % 360;
    const bgColor = `hsl(${hue}, 70%, 30%)`;
    const fgColor = `hsl(${hue}, 80%, 60%)`;

    // Draw background
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, 100, 100);

    // Draw face shape
    ctx.fillStyle = fgColor;
    ctx.beginPath();
    ctx.arc(50, 50, 40, 0, Math.PI * 2);
    ctx.fill();

    // Draw eyes
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(35, 40, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(65, 40, 5, 0, Math.PI * 2);
    ctx.fill();

    // Draw pupils
    ctx.fillStyle = "#000000";
    ctx.beginPath();
    ctx.arc(35, 40, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(65, 40, 2, 0, Math.PI * 2);
    ctx.fill();

    // Draw mouth
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(50, 60, 15, 0.1, Math.PI - 0.1);
    ctx.stroke();
  }

  return canvas.toDataURL("image/png");
};

export const generateMockPersons = (count: number = 20): PersonLog[] => {
  const persons: PersonLog[] = [];
  const now = new Date();

  for (let i = 0; i < count; i++) {
    const isGuest = Math.random() > 0.5;
    const name = isGuest ? GUEST_NAMES[Math.floor(Math.random() * GUEST_NAMES.length)] : EMPLOYEE_NAMES[Math.floor(Math.random() * EMPLOYEE_NAMES.length)];

    // Random time within last 24 hours
    const timeOffset = Math.random() * 24 * 60 * 60 * 1000;
    const detectionTime = new Date(now.getTime() - timeOffset);

    persons.push({
      id: i + 1,
      person: name,
      confidence: Math.floor(Math.random() * 15) + 85, // 85-99%
      detection_time: detectionTime.toISOString(),
      face_image_url: generateMockFaceImage(i),
    });
  }

  // Sort by detection time (newest first)
  return persons.sort((a, b) => new Date(b.detection_time).getTime() - new Date(a.detection_time).getTime());
};

// Initial mock data
export const mockPersonsData = {
  guests: generateMockPersons(8).filter((p) => p.person === "ناشناس" || p.person.includes("مهمان") || p.person.includes("بازدید")),
  employees: generateMockPersons(8).filter((p) => p.person !== "ناشناس" && !p.person.includes("مهمان") && !p.person.includes("بازدید")),
};
