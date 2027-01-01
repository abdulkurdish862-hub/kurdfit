import type { MoodActionEntry } from "../../utils/gogginsEngine";

export type GogginsSectionTab =
  | "mental"
  | "physical"
  | "discipline"
  | "squad"
  | "ai_pro"
  | "elite"
  | "gps";

export interface MirrorSticker {
  id: string;
  text: string;
  x: number; // 0..100 %
  y: number; // 0..100 %
  resolved: boolean;
}

export interface CookieItem {
  id: string;
  text: string;
  createdAt: string;
}

export interface CallousItem {
  id: string;
  text: string;
  date: string;
}

export interface ZeroExcuseEntry {
  id: string;
  text: string;
  date: string;
}

export interface SoulItem {
  id: string;
  rival: string;
  reason: string;
  date: string;
}

export interface PainPoint {
  zone: string;
  labelKu: string;
  labelEn: string;
  severity: "soreness" | "warning" | "injury";
  note: string;
  date: string;
}

export interface TimeBlockItem {
  id: string;
  timeRange: string;
  task: string;
  done: boolean;
}

export interface NonNegItem {
  id: string;
  label: string;
  done: boolean;
}

export interface AfterActionReport {
  id: string;
  date: string;
  softMoment: string;
  improvement: string;
  tomorrowMission: string;
}

export interface SleepAuditEntry {
  id: string;
  date: string;
  bedTime: string;
  wakeTime: string;
  targetWake: string;
  energy: number;
  penaltyReps: number;
}

export interface SquadMember {
  id: string;
  name: string;
  streak: number;
  doneToday: boolean;
  overtimeMin: number;
  pullups: number;
  hellDays: number;
}

export interface DuelRecord {
  id: string;
  opponent: string;
  metric: string;
  myScore: number;
  oppScore: number;
  daysLeft: number;
}

export interface FutureLetter {
  id: string;
  text: string;
  createdAt: string;
  unlockIso: string;
}

export interface FuelLogEntry {
  id: string;
  food: string;
  tag: "fuel" | "pleasure";
  time: string;
}

export interface BookLogEntry {
  id: string;
  title: string;
  pagesRead: number;
  targetPages: number;
}

export interface WhyVaultItem {
  id: string;
  caption: string;
  imageDataUrl?: string;
}

export interface GogginsOsState {
  darkestMode: boolean;
  // Section 1: Mental
  mirrorPhotoUrl: string | null;
  mirrorStickers: MirrorSticker[];
  cookies: CookieItem[];
  callousLogs: CallousItem[];
  zeroExcuseLogs: ZeroExcuseEntry[];
  souls: SoulItem[];
  lifeExpectancy: number;
  // Section 2: Physical
  hellWeekDay: number; // 0..7
  hellWeekDoneToday: boolean;
  fourByFourStartIso: string | null;
  fourByFourCompletedLegs: number[];
  overtimeTotalMin: number;
  pullupsToday: number;
  pullupsMonth: number;
  pullupsAllTime: number;
  coldPlungeCount: number;
  coldPlungeHistory: Array<{ id: string; sec: number; mood: string; date: string }>;
  painLogs: PainPoint[];
  indoorSteps: number;
  // Section 3: Discipline
  timeBlocks: TimeBlockItem[];
  nonNegotiables: NonNegItem[];
  nonNegStreak: number;
  brutalAlarmTime: string;
  brutalAlarmEnabled: boolean;
  doomscrollLimitMin: number;
  doomscrollUsedMin: number;
  sleepAudits: SleepAuditEntry[];
  pledgeAmountIqd: number;
  pledgeCharity: string;
  pledgeActive: boolean;
  afterActionReports: AfterActionReport[];
  moodActions: MoodActionEntry[];
  // Section 4: Squad & Social
  lieProofLogs: Array<{ id: string; task: string; proofType: "photo" | "gps"; detail: string; date: string }>;
  squad: SquadMember[];
  duels: DuelRecord[];
  fourAmCount: number;
  sugarFreeDays: number;
  noSocialDays: number;
  futureLetters: FutureLetter[];
  surpriseChecksEnabled: boolean;
  // Section 5: AI & Pro
  books: BookLogEntry[];
  fuelLogs: FuelLogEntry[];
  whyVault: WhyVaultItem[];
}

export function createDefaultGogginsState(): GogginsOsState {
  return {
    darkestMode: true,
    mirrorPhotoUrl: null,
    mirrorStickers: [],
    cookies: [],
    callousLogs: [],
    zeroExcuseLogs: [],
    souls: [],
    lifeExpectancy: 80,
    hellWeekDay: 0,
    hellWeekDoneToday: false,
    fourByFourStartIso: null,
    fourByFourCompletedLegs: [],
    overtimeTotalMin: 0,
    pullupsToday: 0,
    pullupsMonth: 0,
    pullupsAllTime: 0,
    coldPlungeCount: 0,
    coldPlungeHistory: [],
    painLogs: [],
    indoorSteps: 0,
    timeBlocks: [
      { id: "tb1", timeRange: "04:30 – 05:00", task: "Wake up · Zero snooze · Cold face wash", done: false },
      { id: "tb2", timeRange: "05:00 – 06:00", task: "Hard run or brutal bodyweight circuit", done: false },
      { id: "tb3", timeRange: "06:00 – 06:30", task: "Cold shower & stretching", done: false },
    ],
    nonNegotiables: [
      { id: "nn1", label: "4:30 AM Wake Up (Zero Snooze)", done: false },
      { id: "nn2", label: "60 Minutes Hard Training", done: false },
      { id: "nn3", label: "Zero Sugar / Clean Fuel", done: false },
    ],
    nonNegStreak: 0,
    brutalAlarmTime: "04:30",
    brutalAlarmEnabled: false,
    doomscrollLimitMin: 20,
    doomscrollUsedMin: 0,
    sleepAudits: [],
    pledgeAmountIqd: 25000,
    pledgeCharity: "Local Charity / Orphanage",
    pledgeActive: false,
    afterActionReports: [],
    moodActions: [],
    lieProofLogs: [],
    squad: [
      { id: "sq-me", name: "YOU", streak: 0, doneToday: false, overtimeMin: 0, pullups: 0, hellDays: 0 },
    ],
    duels: [],
    fourAmCount: 0,
    sugarFreeDays: 0,
    noSocialDays: 0,
    futureLetters: [],
    surpriseChecksEnabled: false,
    books: [],
    fuelLogs: [],
    whyVault: [],
  };
}

export function playGogginsGong(enabled = true) {
  if (!enabled || typeof window === "undefined") return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(110, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(55, ctx.currentTime + 0.9);
    sub.type = "triangle";
    sub.frequency.setValueAtTime(220, ctx.currentTime);
    sub.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + 0.65);
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.95);
    osc.connect(gain);
    sub.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    sub.start();
    osc.stop(ctx.currentTime + 1);
    sub.stop(ctx.currentTime + 1);
    osc.onended = () => void ctx.close();
  } catch {
    // ignore audio block
  }
}
