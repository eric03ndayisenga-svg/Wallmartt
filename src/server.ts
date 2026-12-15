import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import compression from 'compression';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'walmart-db.json');
const DB_BACKUP_FILE = path.join(DATA_DIR, 'walmart-db.backup.json');
const SESSION_SECRET_FILE = path.join(DATA_DIR, '.session-secret');

interface ServerUser {
  id: string;
  phone: string;
  password: string;
  balance: number;
  totalIncome: number;
  totalWithdrawn: number;
  totalRecharged: number;
  vipLevel: number;
  referralCode: string;
  referredBy?: string;
  teamCountLevel1: number;
  teamCountLevel2: number;
  teamCountLevel3: number;
  teamCommission: number;
  teamCommissionLevel1?: number;
  teamCommissionLevel2?: number;
  teamCommissionLevel3?: number;
  freeSpins: number;
  lastSpinDate?: string;
  lastCheckInDate?: string;
  checkInCount?: number;
  checkInBonusTotal?: number;
  hasClaimedWelcomeBonus: boolean;
  isAdmin: boolean;
  isBanned?: boolean;
  createdAt: string;
  redeemedCodes: string[];
  claimedInviteMilestones?: number[];
  payoutMethod?: 'mtn' | 'airtel';
  payoutPhone?: string;
  payoutName?: string;
}

interface ServerProduct {
  id: string;
  vipLevel: number;
  nameRw: string;
  nameEn: string;
  price: number;
  dailyIncome: number;
  cycleDays: number;
  totalIncome: number;
  tasksPerDay: number;
  popular?: boolean;
  descriptionRw: string;
  descriptionEn: string;
}

interface ServerInvestment {
  id: string;
  userId: string;
  productId: string;
  productName: string;
  vipLevel: number;
  amountInvested: number;
  amount: number;
  dailyIncome: number;
  cycleDays: number;
  daysRemaining: number;
  datePurchased: string;
  status: 'active' | 'completed';
  totalIncomeEarned: number;
  purchasedAt?: number;
  lastClaimAt?: number;
}

interface ServerTransaction {
  id: string;
  userId: string;
  requestId?: string;
  reviewedBy?: string;
  type: string;
  amount: number;
  status: 'completed' | 'pending' | 'rejected';
  timestamp: string;
  description: string;
  phone?: string;
  method?: 'mtn' | 'airtel' | 'system';
  txHash?: string;
}

interface ServerRecharge {
  id: string;
  userId: string;
  userPhone: string;
  amount: number;
  paymentMethod: 'mtn' | 'airtel';
  transactionId: string;
  senderPhone: string;
  timestamp: string;
  createdAtMs?: number;
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy?: string;
  reviewedAt?: string;
  note?: string;
  gateway?: 'manual' | 'intouch' | 'paypack';
  intouchTxId?: string;
  gatewayStatus?: string;
  gatewayMessage?: string;
}

interface ServerWithdraw {
  id: string;
  userId: string;
  userPhone: string;
  amount: number;
  fee: number;
  netAmount: number;
  paymentMethod: 'mtn' | 'airtel';
  recipientPhone: string;
  recipientName: string;
  timestamp: string;
  createdAtMs?: number;
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy?: string;
  reviewedAt?: string;
  gateway?: 'manual' | 'intouch' | 'paypack';
  intouchTxId?: string;
  gatewayStatus?: string;
  gatewayMessage?: string;
}

interface ServerCode {
  id: string;
  code: string;
  amount: number;
  maxUses?: number;
  usedCount: number;
  isActive: boolean;
  descriptionRw: string;
  descriptionEn: string;
  createdAt: string;
}

interface ServerSettings {
  mtnNumber: string;
  airtelNumber: string;
  mtnName: string;
  airtelName: string;
  minDeposit: number;
  minWithdrawal: number;
  withdrawalFeePercent: number;
  broadcastMessage: string;
  supportPhone: string;
  telegramGroup: string;
  telegramSupport: string;
  telegramChannel: string;
  whatsappSupport: string;
  paymentGatewayMode?: 'manual' | 'intouch_auto' | 'paypack_auto';
  intouchUsername?: string;
  intouchAccountNo?: string;
  intouchPartnerPasswordSet?: boolean;
  intouchCallbackUrl?: string;
  paypackClientId?: string;
  paypackClientSecretSet?: boolean;
  paypackWebhookSecretSet?: boolean;
  autoApproveIntouchDeposits?: boolean;
  autoDisburseIntouchWithdrawals?: boolean;
  autoDailyProfitEnabled?: boolean;
  autoPollPendingSeconds?: number;
}

interface ServerGatewayLog {
  id: string;
  timestamp: string;
  event: string;
  status: 'success' | 'pending' | 'error' | 'info';
  reference?: string;
  amount?: number;
  message: string;
}

interface DatabaseShape {
  users: ServerUser[];
  products: ServerProduct[];
  investments: ServerInvestment[];
  transactions: ServerTransaction[];
  recharges: ServerRecharge[];
  withdrawals: ServerWithdraw[];
  redemptionCodes: ServerCode[];
  settings: ServerSettings;
  intouchPartnerPassword?: string;
  paypackClientSecret?: string;
  paypackWebhookSecret?: string;
  gatewayLogs?: ServerGatewayLog[];
  lastResetAt?: number;
}

const ADMIN_PHONE = '0798751222';
const ADMIN_PASS = (process.env.WALMART_ADMIN_PASSWORD || '12345').trim();

const INITIAL_SETTINGS: ServerSettings = {
  mtnNumber: '0793002388',
  airtelNumber: '0793002388',
  mtnName: 'Walmart Retail (MTN MoMo Official)',
  airtelName: 'Walmart Retail (Airtel Money Official)',
  minDeposit: 1000,
  minWithdrawal: 1000,
  withdrawalFeePercent: 4,
  broadcastMessage:
    'Welcome to Walmart · Smart Supercenters & Fulfillment Logistics · Welcome Bonus RWF 1,750 + 2 Spins · VIP 1 (RWF 3,500 -> +500 RWF/day · 365 days) · 24/7 Withdrawals (4% fee) via MTN MoMo & Airtel Money',
  supportPhone: '',
  telegramGroup: 'https://t.me/walmart_group_chat',
  telegramSupport: 'https://t.me/Walmart_support',
  telegramChannel: 'https://t.me/walmart_channel',
  whatsappSupport: 'https://t.me/Walmart_support',
  paymentGatewayMode: 'manual',
  intouchUsername: '',
  intouchAccountNo: '0793002388',
  intouchPartnerPasswordSet: false,
  intouchCallbackUrl: '',
  paypackClientId: '',
  paypackClientSecretSet: false,
  paypackWebhookSecretSet: false,
  autoApproveIntouchDeposits: true,
  autoDisburseIntouchWithdrawals: false,
  autoDailyProfitEnabled: true,
  autoPollPendingSeconds: 20,
};

const INITIAL_PRODUCTS: ServerProduct[] = [
  {
    id: 'vip-1',
    vipLevel: 1,
    nameRw: 'Walmart Gourmet Burger & Deli',
    nameEn: 'Walmart Gourmet Burger & Deli',
    price: 3500,
    dailyIncome: 500,
    cycleDays: 365,
    totalIncome: 182500,
    tasksPerDay: 1,
    popular: true,
    descriptionRw:
      'Umugabane mu bucuruzi bwa burger ziryoshye, amafiriti n’ibyo kurya byihuse bya Walmart byinjiza +500 RWF buri munsi mu minsi 365.',
    descriptionEn:
      'Starter Walmart gourmet burger & hot deli counter delivering +500 RWF automated daily income for 365 days.',
  },
  {
    id: 'vip-2',
    vipLevel: 2,
    nameRw: 'Walmart Chilled Drinks & Juice Bar',
    nameEn: 'Walmart Chilled Drinks & Juice Bar',
    price: 6000,
    dailyIncome: 1200,
    cycleDays: 365,
    totalIncome: 438000,
    tasksPerDay: 1,
    popular: true,
    descriptionRw:
      'Ubucuruzi bw’ibinyobwa bikonje, imitobe y’imbuto, fanta n’ikawa ikonje bya Walmart byinjiza +1,200 RWF buri munsi mu minsi 365.',
    descriptionEn:
      'High-demand Walmart chilled juices, sparkling sodas, and iced beverages bar delivering RWF 1,200 daily returns across 365 days.',
  },
  {
    id: 'vip-3',
    vipLevel: 3,
    nameRw: 'Walmart Fresh Food & Bakery Market',
    nameEn: 'Walmart Fresh Food & Bakery Market',
    price: 12500,
    dailyIncome: 3300,
    cycleDays: 365,
    totalIncome: 1204500,
    tasksPerDay: 1,
    popular: true,
    descriptionRw:
      'Isoko ry’ibiribwa bishya, imbuto, imboga n’imigati myiza ya Walmart byinjiza RWF 3,300 buri munsi mu minsi 365.',
    descriptionEn:
      'High-turnover Walmart fresh produce, organic groceries & artisan bakery showcase generating RWF 3,300 daily returns over 365 days.',
  },
  {
    id: 'vip-4',
    vipLevel: 4,
    nameRw: 'Walmart Cars & Electric Delivery Fleet',
    nameEn: 'Walmart Cars & Electric Delivery Fleet',
    price: 25000,
    dailyIncome: 5500,
    cycleDays: 365,
    totalIncome: 2007500,
    tasksPerDay: 1,
    popular: true,
    descriptionRw:
      'Imodoka nshya z’ubucuruzi n’izitwara ibicuruzwa bya Walmart zinjiza RWF 5,500 buri munsi mu minsi 365.',
    descriptionEn:
      'Modern Walmart electric SUV & commercial delivery van fleet serving express customer dispatches over 365 days.',
  },
  {
    id: 'vip-5',
    vipLevel: 5,
    nameRw: 'Walmart Supercenter Electronics & Home',
    nameEn: 'Walmart Supercenter Electronics & Home',
    price: 45000,
    dailyIncome: 10000,
    cycleDays: 365,
    totalIncome: 3650000,
    tasksPerDay: 1,
    popular: false,
    descriptionRw:
      'Isoko rinini rya Walmart ricuruza ibikoresho byo mu rugo, tereviziyo, n’ibiribwa ryinjiza RWF 10,000 buri munsi mu minsi 365.',
    descriptionEn:
      'Full-aisle Walmart electronics, home appliances & retail department earning steady RWF 10,000 daily across 365 days.',
  },
  {
    id: 'vip-6',
    vipLevel: 6,
    nameRw: 'Walmart Smart Express Retail Store',
    nameEn: 'Walmart Smart Express Retail Store',
    price: 95000,
    dailyIncome: 21500,
    cycleDays: 365,
    totalIncome: 7847500,
    tasksPerDay: 1,
    popular: false,
    descriptionRw:
      'Iduka ryihuse rya Walmart rifite uburyo bugezweho bwo kwishyura no gucuruza ryinjiza RWF 21,500 buri munsi mu minsi 365.',
    descriptionEn:
      'Smart automated Walmart express store counter delivering RWF 21,500 daily yield over 365 days.',
  },
  {
    id: 'vip-7',
    vipLevel: 7,
    nameRw: 'Walmart TV, Tech & Home Appliances',
    nameEn: 'Walmart TV, Tech & Home Appliances',
    price: 600000,
    dailyIncome: 150000,
    cycleDays: 365,
    totalIncome: 54750000,
    tasksPerDay: 1,
    popular: false,
    descriptionRw:
      'Ubucuruzi bwa tereviziyo nini, mudasobwa, telefone n’ibikoresho bigezweho byo mu rugo bya Walmart byinjiza RWF 150,000 buri munsi mu minsi 365.',
    descriptionEn:
      'Walmart electronics showroom offering smart TVs, laptops, smartphones & kitchen appliances generating RWF 150,000 daily over 365 days.',
  },
  {
    id: 'vip-8',
    vipLevel: 8,
    nameRw: 'Walmart Auto Showroom & SUV Center',
    nameEn: 'Walmart Auto Showroom & SUV Center',
    price: 1600000,
    dailyIncome: 700000,
    cycleDays: 365,
    totalIncome: 255500000,
    tasksPerDay: 1,
    popular: false,
    descriptionRw:
      'Ikigo cy’imodoka nshya za SUV na pickup z’ubucuruzi za Walmart kinjiza RWF 700,000 buri munsi mu minsi 365.',
    descriptionEn:
      'Flagship Walmart automotive showroom & commercial SUV fleet center delivering RWF 700,000 daily returns over 365 days.',
  },
  {
    id: 'vip-9',
    vipLevel: 9,
    nameRw: 'Walmart Deli Bakery, Pizza & Cafe',
    nameEn: 'Walmart Deli Bakery, Pizza & Cafe',
    price: 3000000,
    dailyIncome: 1500000,
    cycleDays: 365,
    totalIncome: 547500000,
    tasksPerDay: 1,
    popular: false,
    descriptionRw:
      'Iduka rya burger, pizza, imigati ishyushye, n’ikawa ikonje ya Walmart rinjiza RWF 1,500,000 buri munsi mu minsi 365.',
    descriptionEn:
      'Artisan Walmart deli bakery, gourmet pizza counter & iced cafe plaza generating RWF 1,500,000 daily across 365 days.',
  },
  {
    id: 'vip-10',
    vipLevel: 10,
    nameRw: 'Walmart Flagship Green Superstore Plaza',
    nameEn: 'Walmart Flagship Green Superstore Plaza',
    price: 5000000,
    dailyIncome: 2600000,
    cycleDays: 365,
    totalIncome: 949000000,
    tasksPerDay: 1,
    popular: false,
    descriptionRw:
      'Ikigo gikuru cy’ubucuruzi cya Walmart gihuriwemo ibiribwa, ibinyobwa, burger, imodoka n’ibikoresho mu minsi 365.',
    descriptionEn:
      'Flagship green-and-white Walmart Superstore Plaza uniting groceries, dining, electronics, and auto fleets 24/7 over 365 days.',
  },
];

function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function isHashedPassword(stored: string): boolean {
  return typeof stored === 'string' && stored.startsWith('scrypt:') && stored.split(':').length === 3;
}

function verifyPassword(plain: string, stored: string): { valid: boolean; needsRehash: boolean } {
  if (!plain || !stored) return { valid: false, needsRehash: false };
  if (isHashedPassword(stored)) {
    const [, salt, hexHash] = stored.split(':');
    if (!salt || !hexHash) return { valid: false, needsRehash: false };
    try {
      const derived = crypto.scryptSync(plain, salt, 64);
      const storedBuf = Buffer.from(hexHash, 'hex');
      if (derived.length !== storedBuf.length) return { valid: false, needsRehash: false };
      return { valid: crypto.timingSafeEqual(derived, storedBuf), needsRehash: false };
    } catch {
      return { valid: false, needsRehash: false };
    }
  }
  const plainBuf = Buffer.from(plain, 'utf8');
  const storedBuf = Buffer.from(stored, 'utf8');
  if (plainBuf.length !== storedBuf.length) return { valid: false, needsRehash: false };
  return { valid: crypto.timingSafeEqual(plainBuf, storedBuf), needsRehash: true };
}

function loadOrCreateSessionSecret(): string {
  const envSecret = String(
    process.env.WALMART_SESSION_SECRET || process.env.AUTEL_SESSION_SECRET || process.env.LIME_SESSION_SECRET || ''
  ).trim();
  if (envSecret.length >= 32) return envSecret;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(SESSION_SECRET_FILE)) {
      const existing = fs.readFileSync(SESSION_SECRET_FILE, 'utf-8').trim();
      if (existing.length >= 32) return existing;
    }
    const fresh = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(SESSION_SECRET_FILE, fresh, { encoding: 'utf-8', mode: 0o600 });
    return fresh;
  } catch {
    return crypto.createHash('sha256').update(`${ADMIN_PHONE}:${ADMIN_PASS}:walmart-session`).digest('hex');
  }
}

const SESSION_SECRET = loadOrCreateSessionSecret();

function createSeedDatabase(): DatabaseShape {
  return {
    users: [
      {
        id: 'admin-0798751222',
        phone: ADMIN_PHONE,
        password: hashPassword(ADMIN_PASS),
        balance: 0,
        totalIncome: 0,
        totalWithdrawn: 0,
        totalRecharged: 0,
        vipLevel: 0,
        referralCode: 'WALMART751222',
        teamCountLevel1: 0,
        teamCountLevel2: 0,
        teamCountLevel3: 0,
        teamCommission: 0,
        teamCommissionLevel1: 0,
        teamCommissionLevel2: 0,
        teamCommissionLevel3: 0,
        freeSpins: 0,
        checkInCount: 0,
        checkInBonusTotal: 0,
        hasClaimedWelcomeBonus: true,
        isAdmin: true,
        createdAt: '2026-01-10',
        redeemedCodes: [],
      },
    ],
    products: INITIAL_PRODUCTS,
    investments: [],
    transactions: [],
    recharges: [],
    withdrawals: [],
    redemptionCodes: [
      {
        id: 'code-official-1',
        code: 'WALMART-2026',
        amount: 1750,
        maxUses: 200,
        usedCount: 0,
        isActive: true,
        descriptionRw: 'Official welcome bonus voucher issued directly by Walmart management.',
        descriptionEn: 'Official welcome bonus voucher issued directly by Walmart management.',
        createdAt: '2026-10-10',
      },
      {
        id: 'code-official-2',
        code: 'WALMART-PRO',
        amount: 3500,
        maxUses: 100,
        usedCount: 0,
        isActive: true,
        descriptionRw: 'Official Walmart Retail & Fulfillment Logistics adoption voucher.',
        descriptionEn: 'Official Walmart Retail & Fulfillment Logistics adoption voucher.',
        createdAt: '2026-10-10',
      },
    ],
    settings: INITIAL_SETTINGS,
    lastResetAt: Date.now(),
  };
}

function loadDb(): DatabaseShape {
  const tryReadJson = (filePath: string): DatabaseShape | null => {
    try {
      if (!fs.existsSync(filePath)) return null;
      const raw = fs.readFileSync(filePath, 'utf-8');
      if (!raw.trim()) return null;
      const parsed = JSON.parse(raw) as DatabaseShape;
      if (!parsed || !Array.isArray(parsed.users)) return null;
      return parsed;
    } catch {
      return null;
    }
  };

  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const parsed = tryReadJson(DB_FILE) || tryReadJson(DB_BACKUP_FILE);
    if (!parsed) {
      const seed = createSeedDatabase();
      fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf-8');
      return seed;
    }
    let migrated = !fs.existsSync(DB_FILE);
    // Ensure admin exists and migrate legacy 0793002387 / 0793002388 admin -> 0798751222
    const legacyAdminIdx = parsed.users.findIndex(
      (u) =>
        u.phone === '0793002387' ||
        u.phone === '0793002388' ||
        u.id === 'admin-0793002387' ||
        u.id === 'admin-0793002388'
    );
    if (legacyAdminIdx !== -1) {
      parsed.users[legacyAdminIdx].id = 'admin-0798751222';
      parsed.users[legacyAdminIdx].phone = ADMIN_PHONE;
      parsed.users[legacyAdminIdx].isAdmin = true;
      parsed.users[legacyAdminIdx].referralCode = 'WALMART751222';
      migrated = true;
    }
    const adminIdx = parsed.users.findIndex((u) => u.phone === ADMIN_PHONE);
    if (adminIdx === -1) {
      parsed.users.unshift(createSeedDatabase().users[0]);
      migrated = true;
    } else {
      const adminCheck = verifyPassword(ADMIN_PASS, parsed.users[adminIdx].password);
      if (!adminCheck.valid || adminCheck.needsRehash) {
        parsed.users[adminIdx].password = hashPassword(ADMIN_PASS);
        migrated = true;
      }
      if (!parsed.users[adminIdx].isAdmin) {
        parsed.users[adminIdx].isAdmin = true;
        migrated = true;
      }
      if (!parsed.users[adminIdx].referralCode?.startsWith('WALMART') || parsed.users[adminIdx].referralCode === 'WALMART793002') {
        parsed.users[adminIdx].referralCode = 'WALMART751222';
        migrated = true;
      }
    }
    if (parsed.settings) {
      if (parsed.settings.mtnNumber === '0793002387' || parsed.settings.mtnNumber === '0798751222') {
        parsed.settings.mtnNumber = '0793002388';
        migrated = true;
      }
      if (parsed.settings.airtelNumber === '0793002387' || parsed.settings.airtelNumber === '0798751222') {
        parsed.settings.airtelNumber = '0793002388';
        migrated = true;
      }
    }
    // Ensure hashed passwords & WALMART invite prefixes for all users
    for (const u of parsed.users) {
      if (u.password && !isHashedPassword(u.password)) {
        u.password = hashPassword(u.password);
        migrated = true;
      }
      if (u.referralCode && !u.referralCode.toUpperCase().startsWith('WALMART')) {
        u.referralCode = `WALMART${normalizePhone(u.phone).slice(-6) || 'MEMBER'}`.toUpperCase();
        migrated = true;
      }
    }
    const isLegacyTelegram = (val?: string) =>
      !val ||
      (/_support|_channel/i.test(val) && !/\bwalmart_channel\b|Walmart_support/i.test(val));
    const isOldGroupUrl = (val?: string) =>
      !val || !/walmart_group_chat/i.test(val);
    const isLegacyBrandText = (val?: string) =>
      !val || !/walmart/i.test(val);
    if (
      !parsed.settings ||
      !parsed.settings.mtnNumber ||
      !parsed.settings.airtelNumber ||
      !parsed.settings.intouchAccountNo ||
      parsed.settings.minDeposit !== 1000 ||
      parsed.settings.minWithdrawal !== 1000 ||
      parsed.settings.withdrawalFeePercent !== 4 ||
      isOldGroupUrl(parsed.settings.telegramGroup) ||
      isLegacyTelegram(parsed.settings.telegramSupport) ||
      isLegacyTelegram(parsed.settings.telegramChannel) ||
      isLegacyBrandText(parsed.settings.mtnName) ||
      isLegacyBrandText(parsed.settings.airtelName) ||
      isLegacyBrandText(parsed.settings.broadcastMessage)
    ) {
      parsed.settings = {
        ...INITIAL_SETTINGS,
        ...(parsed.settings || {}),
        mtnNumber: parsed.settings?.mtnNumber || INITIAL_SETTINGS.mtnNumber,
        airtelNumber: parsed.settings?.airtelNumber || INITIAL_SETTINGS.airtelNumber,
        intouchAccountNo: parsed.settings?.intouchAccountNo || INITIAL_SETTINGS.intouchAccountNo,
        minDeposit: INITIAL_SETTINGS.minDeposit,
        minWithdrawal: INITIAL_SETTINGS.minWithdrawal,
        withdrawalFeePercent: INITIAL_SETTINGS.withdrawalFeePercent,
        telegramGroup: isOldGroupUrl(parsed.settings?.telegramGroup)
          ? INITIAL_SETTINGS.telegramGroup
          : parsed.settings!.telegramGroup,
        telegramSupport: isLegacyTelegram(parsed.settings?.telegramSupport)
          ? INITIAL_SETTINGS.telegramSupport
          : parsed.settings!.telegramSupport,
        telegramChannel: isLegacyTelegram(parsed.settings?.telegramChannel)
          ? INITIAL_SETTINGS.telegramChannel
          : parsed.settings!.telegramChannel,
        whatsappSupport: isLegacyTelegram(parsed.settings?.whatsappSupport)
          ? INITIAL_SETTINGS.whatsappSupport
          : parsed.settings!.whatsappSupport,
        mtnName: isLegacyBrandText(parsed.settings?.mtnName)
          ? INITIAL_SETTINGS.mtnName
          : parsed.settings!.mtnName,
        airtelName: isLegacyBrandText(parsed.settings?.airtelName)
          ? INITIAL_SETTINGS.airtelName
          : parsed.settings!.airtelName,
        broadcastMessage: isLegacyBrandText(parsed.settings?.broadcastMessage)
          ? INITIAL_SETTINGS.broadcastMessage
          : parsed.settings!.broadcastMessage,
      };
      migrated = true;
    }
    if (
      !Array.isArray(parsed.products) ||
      parsed.products.length !== INITIAL_PRODUCTS.length ||
      parsed.products.some(
        (p) =>
          p.vipLevel === 0 ||
          !/walmart/i.test(p.nameEn || '') ||
          !/walmart/i.test(p.descriptionEn || '') ||
          p.cycleDays !== 365 ||
          p.totalIncome !== p.dailyIncome * 365 ||
          (p.id === 'vip-1' && (p.price !== 3500 || p.dailyIncome !== 500 || p.cycleDays !== 365 || p.totalIncome !== 182500))
      )
    ) {
      parsed.products = INITIAL_PRODUCTS.map((initProd) => ({ ...initProd }));
      migrated = true;
    }
    if (Array.isArray(parsed.investments)) {
      for (const inv of parsed.investments) {
        if (inv.productName && !/walmart/i.test(inv.productName)) {
          const matchedProd = INITIAL_PRODUCTS.find((p) => p.id === inv.productId);
          if (matchedProd) {
            inv.productName = matchedProd.nameEn;
          }
          migrated = true;
        }
        if (inv.cycleDays && inv.cycleDays !== 365) {
          const prevCycle = inv.cycleDays;
          const daysElapsed = Math.max(0, prevCycle - (inv.daysRemaining ?? prevCycle));
          inv.cycleDays = 365;
          inv.daysRemaining = Math.max(0, 365 - daysElapsed);
          if (inv.daysRemaining === 0) inv.status = 'completed';
          migrated = true;
        }
      }
    }
    if (
      !Array.isArray(parsed.redemptionCodes) ||
      parsed.redemptionCodes.some(
        (c) =>
          !/^WALMART-/i.test(c.code || '') ||
          (c.code === 'WALMART-2026' && c.amount !== 1750) ||
          (c.code === 'WALMART-PRO' && c.amount !== 3500) ||
          !/walmart/i.test(`${c.descriptionRw || ''} ${c.descriptionEn || ''}`)
      )
    ) {
      const seedCodes = createSeedDatabase().redemptionCodes;
      const customCodes = (parsed.redemptionCodes || []).filter(
        (c) => /^WALMART-/i.test(c.code || '') && c.code !== 'WALMART-2026' && c.code !== 'WALMART-PRO'
      );
      const existingCodeSet = new Set(customCodes.map((c) => c.code.toUpperCase()));
      const mergedCodes = [
        ...seedCodes.filter((c) => !existingCodeSet.has(c.code.toUpperCase())),
        ...customCodes,
      ];
      parsed.redemptionCodes = mergedCodes;
      migrated = true;
    }
    if (migrated) {
      try {
        fs.writeFileSync(DB_FILE, JSON.stringify(parsed, null, 2), 'utf-8');
      } catch {
        // non-fatal
      }
    }
    return parsed;
  } catch {
    const seed = createSeedDatabase();
    return seed;
  }
}

let db: DatabaseShape = loadDb();

function saveDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const serialized = JSON.stringify(db);
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, serialized, 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
  void fs.promises.writeFile(DB_BACKUP_FILE, serialized, 'utf-8').catch(() => {
    // non-fatal backup write
  });
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
}

function toIntRwf(val: unknown): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num);
}

const DAY_MS = 24 * 60 * 60 * 1000;
let isProcessingAutoPayouts = false;

function getInvestmentCycleAnchor(inv: ServerInvestment, fallbackNow: number): number {
  if (typeof inv.lastClaimAt === 'number' && Number.isFinite(inv.lastClaimAt) && inv.lastClaimAt > 0) {
    return inv.lastClaimAt;
  }
  if (typeof inv.purchasedAt === 'number' && Number.isFinite(inv.purchasedAt) && inv.purchasedAt > 0) {
    return inv.purchasedAt;
  }
  const idMatch = /^inv-(\d{10,15})/.exec(inv.id || '');
  if (idMatch) {
    const ts = Number(idMatch[1]);
    if (Number.isFinite(ts) && ts > 0) return ts;
  }
  const parsedDate = Date.parse(inv.datePurchased || '');
  if (Number.isFinite(parsedDate) && parsedDate > 0) {
    return parsedDate;
  }
  return fallbackNow;
}

function processDueInvestmentPayouts(targetUserId?: string): { paidUsers: Set<string>; totalPayouts: number } {
  const paidUsers = new Set<string>();
  let totalPayouts = 0;
  if (isProcessingAutoPayouts) return { paidUsers, totalPayouts };

  isProcessingAutoPayouts = true;
  try {
    const nowMs = Date.now();
    let mutated = false;
    const existingAutoTxIds = new Set<string>();
    for (const t of db.transactions) {
      if (t.id.startsWith('tx-auto-')) existingAutoTxIds.add(t.id);
    }

    for (const inv of db.investments) {
      if (targetUserId && inv.userId !== targetUserId) continue;
      if (inv.status !== 'active' || inv.daysRemaining <= 0) continue;

      const user = db.users.find((u) => u.id === inv.userId);
      if (!user || user.isBanned) continue;

      const anchorMs = getInvestmentCycleAnchor(inv, nowMs);
      if (!inv.purchasedAt) {
        inv.purchasedAt = anchorMs;
        mutated = true;
      }
      if (!inv.lastClaimAt) {
        inv.lastClaimAt = anchorMs;
        mutated = true;
      }

      const elapsed = nowMs - anchorMs;
      if (elapsed < DAY_MS) continue;

      const duePeriods = Math.min(inv.daysRemaining, Math.floor(elapsed / DAY_MS));
      if (duePeriods <= 0) continue;

      const dailyReward = Math.max(0, toIntRwf(inv.dailyIncome));
      let creditedDays = 0;

      for (let step = 1; step <= duePeriods; step++) {
        const cycleTs = anchorMs + step * DAY_MS;
        const txId = `tx-auto-${inv.id}-${cycleTs}`;
        if (existingAutoTxIds.has(txId)) {
          continue;
        }
        existingAutoTxIds.add(txId);
        creditedDays += 1;
        db.transactions.unshift({
          id: txId,
          userId: user.id,
          type: 'task_earning',
          amount: dailyReward,
          status: 'completed',
          timestamp: new Date(cycleTs).toLocaleString('en-GB'),
          description: `Auto Daily Yield VIP ${inv.vipLevel} (24h Auto)`,
        });
      }

      if (creditedDays > 0 && dailyReward > 0) {
        const totalCredit = toIntRwf(dailyReward * creditedDays);
        user.balance = toIntRwf(user.balance) + totalCredit;
        user.totalIncome = toIntRwf(user.totalIncome) + totalCredit;
        inv.totalIncomeEarned = toIntRwf(inv.totalIncomeEarned || 0) + totalCredit;
        paidUsers.add(user.id);
        totalPayouts += creditedDays;
      }

      inv.lastClaimAt = anchorMs + duePeriods * DAY_MS;
      inv.daysRemaining = Math.max(0, inv.daysRemaining - duePeriods);
      if (inv.daysRemaining <= 0) {
        inv.status = 'completed';
      }
      mutated = true;
    }

    if (mutated) {
      saveDb();
    }
  } finally {
    isProcessingAutoPayouts = false;
  }

  for (const uid of paidUsers) {
    notifyUserSync(uid, 'auto_payout');
  }
  if (paidUsers.size > 0) {
    notifyAdminState('auto_payout');
  }

  return { paidUsers, totalPayouts };
}

const activeAdminTokens = new Set<string>();
const ADMIN_SECRET_FALLBACK = crypto.createHash('sha256').update(`${ADMIN_PHONE}:${ADMIN_PASS}:walmart-salt`).digest('hex');

function issueAdminToken(): string {
  const exp = Date.now() + 30 * 24 * 60 * 60 * 1000;
  const nonce = crypto.randomBytes(12).toString('hex');
  const body = `${exp}.${nonce}`;
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(`admin:${body}`).digest('base64url');
  const token = `adm.${body}.${sig}`;
  activeAdminTokens.add(token);
  return token;
}

function isValidAdminToken(token: string): boolean {
  if (!token) return false;
  if (activeAdminTokens.has(token) || token === ADMIN_SECRET_FALLBACK) return true;
  if (token.startsWith('adm.')) {
    const parts = token.split('.');
    if (parts.length !== 4) return false;
    const [, expStr, nonce, sig] = parts;
    const exp = Number(expStr || 0);
    if (!exp || Date.now() > exp || !nonce || !sig) return false;
    try {
      const expectedSig = crypto
        .createHmac('sha256', SESSION_SECRET)
        .update(`admin:${expStr}.${nonce}`)
        .digest('base64url');
      const sigBuf = Buffer.from(sig, 'utf8');
      const expBuf = Buffer.from(expectedSig, 'utf8');
      return sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);
    } catch {
      return false;
    }
  }
  return false;
}

function verifyExportSig(exportSig: string): boolean {
  if (!exportSig || !exportSig.includes('.')) return false;
  const [expStr, sig] = exportSig.split('.');
  const exp = Number(expStr || 0);
  if (!exp || Date.now() > exp || !sig) return false;
  try {
    const expectedSig = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(`export:${expStr}`)
      .digest('base64url');
    const sigBuf = Buffer.from(sig, 'utf8');
    const expBuf = Buffer.from(expectedSig, 'utf8');
    return sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);
  } catch {
    return false;
  }
}

interface UserTokenPayload {
  uid: string;
  phone: string;
  role: 'admin' | 'user';
  iat: number;
  exp: number;
}

function issueUserToken(user: ServerUser): string {
  const now = Date.now();
  const payloadObj: UserTokenPayload = {
    uid: user.id,
    phone: user.phone,
    role: user.isAdmin ? 'admin' : 'user',
    iat: now,
    exp: now + 30 * 24 * 60 * 60 * 1000, // 30 days
  };
  const encoded = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyUserToken(token: string): UserTokenPayload | null {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  try {
    const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
    const sigBuf = Buffer.from(sig, 'utf8');
    const expBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as UserTokenPayload;
    if (!parsed || !parsed.uid || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    if (parsed.role !== 'admin' && db.lastResetAt && parsed.iat < db.lastResetAt) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function extractUserTokenFromRequest(req: Request): string {
  const authHeader = String(req.headers.authorization || '');
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const headerToken = String(req.headers['x-user-token'] || '').trim();
  if (headerToken) return headerToken;
  return String(req.query.token || '').trim();
}

interface AuthenticatedRequest extends Request {
  authUserId?: string;
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const token = String(req.headers['x-admin-token'] || '');
  if (isValidAdminToken(token)) {
    next();
    return;
  }
  const userPayload = verifyUserToken(extractUserTokenFromRequest(req));
  if (userPayload?.role === 'admin') {
    next();
    return;
  }
  res.status(401).json({ error: 'Admin authorization required' });
}

function requireUserAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const userToken = extractUserTokenFromRequest(req);
  const payload = verifyUserToken(userToken);
  if (payload) {
    const requestedId = String(req.body?.userId || req.query?.userId || '');
    if (requestedId && requestedId !== payload.uid && payload.role !== 'admin') {
      res.status(403).json({ error: 'Session mismatch' });
      return;
    }
    req.authUserId = requestedId || payload.uid;
    next();
    return;
  }

  const adminToken = String(req.headers['x-admin-token'] || '');
  if (isValidAdminToken(adminToken)) {
    req.authUserId = String(req.body?.userId || req.query?.userId || 'admin-0798751222');
    next();
    return;
  }

  res.status(401).json({ error: 'Authentication required. Please log in again.' });
}

function sanitizeUser(u: ServerUser) {
  const { password: _pw, ...safe } = u;
  return safe;
}

function normalizePhone(raw: string): string {
  let clean = String(raw || '').trim().replace(/[\s\-()]+/g, '');
  if (clean.startsWith('+250')) {
    clean = '0' + clean.slice(4);
  } else if (clean.startsWith('250') && clean.length >= 12) {
    clean = '0' + clean.slice(3);
  } else if (clean.length === 9 && clean.startsWith('7')) {
    clean = '0' + clean;
  }
  return clean;
}

function maskPhone(raw: string): string {
  const clean = normalizePhone(raw);
  if (clean.length >= 9) {
    const body = clean.startsWith('0') ? clean.slice(1) : clean;
    return `+250 ${body.slice(0, 2)}***${body.slice(-3)}`;
  }
  return '+250 78***356';
}

function normalizeReferralCodePrefix(code?: string): string {
  const clean = String(code || '').trim().toUpperCase();
  if (!clean) return '';
  return clean;
}

function findReferrerByCode(code?: string, excludeIds: string[] = []): ServerUser | undefined {
  const clean = String(code || '').trim().toUpperCase();
  if (!clean || clean === 'WALMART') return undefined;
  const normalizedPhone = normalizePhone(clean);
  return db.users.find(
    (u) =>
      !excludeIds.includes(u.id) &&
      (u.referralCode.toUpperCase() === clean ||
        u.phone === clean ||
        (normalizedPhone.length >= 9 && u.phone === normalizedPhone))
  );
}

function linkUserReferralHierarchy(newUser: ServerUser, rawInviteCode?: string) {
  const l1 = findReferrerByCode(rawInviteCode, [newUser.id]);
  if (!l1) return;
  newUser.referredBy = l1.referralCode;
  l1.teamCountLevel1 += 1;

  const l2 = findReferrerByCode(l1.referredBy, [newUser.id, l1.id]);
  if (l2) {
    l2.teamCountLevel2 += 1;
    const l3 = findReferrerByCode(l2.referredBy, [newUser.id, l1.id, l2.id]);
    if (l3) {
      l3.teamCountLevel3 += 1;
    }
  }
}

function creditReferralCommissions(investor: ServerUser, investAmount: number, productNameRw: string) {
  const nowStr = new Date().toLocaleString('en-GB');
  const maskedInvestor = maskPhone(investor.phone);
  const safeInvestAmount = Math.max(0, toIntRwf(investAmount));
  if (safeInvestAmount <= 0) return;

  const l1 = findReferrerByCode(investor.referredBy, [investor.id]);
  if (!l1) return;

  const bonus1 = Math.round(safeInvestAmount * 0.29);
  if (bonus1 > 0) {
    l1.balance = toIntRwf(l1.balance) + bonus1;
    l1.totalIncome = toIntRwf(l1.totalIncome) + bonus1;
    l1.teamCommission = toIntRwf(l1.teamCommission) + bonus1;
    l1.teamCommissionLevel1 = toIntRwf(l1.teamCommissionLevel1 || 0) + bonus1;
    db.transactions.unshift({
      id: makeId('tx-ref1'),
      userId: l1.id,
      type: 'referral_bonus',
      amount: bonus1,
      status: 'completed',
      timestamp: nowStr,
      description: `Komisiyo ya VIP L1 (29%) · ${maskedInvestor} yashoye muri ${productNameRw}`,
    });
  }

  const l2 = findReferrerByCode(l1.referredBy, [investor.id, l1.id]);
  if (!l2) return;

  const bonus2 = Math.round(safeInvestAmount * 0.01);
  if (bonus2 > 0) {
    l2.balance = toIntRwf(l2.balance) + bonus2;
    l2.totalIncome = toIntRwf(l2.totalIncome) + bonus2;
    l2.teamCommission = toIntRwf(l2.teamCommission) + bonus2;
    l2.teamCommissionLevel2 = toIntRwf(l2.teamCommissionLevel2 || 0) + bonus2;
    db.transactions.unshift({
      id: makeId('tx-ref2'),
      userId: l2.id,
      type: 'referral_bonus',
      amount: bonus2,
      status: 'completed',
      timestamp: nowStr,
      description: `Komisiyo ya VIP L2 (1%) · ${maskedInvestor} yashoye muri ${productNameRw}`,
    });
  }

  const l3 = findReferrerByCode(l2.referredBy, [investor.id, l1.id, l2.id]);
  if (!l3) return;

  const bonus3 = Math.round(safeInvestAmount * 0.01);
  if (bonus3 > 0) {
    l3.balance = toIntRwf(l3.balance) + bonus3;
    l3.totalIncome = toIntRwf(l3.totalIncome) + bonus3;
    l3.teamCommission = toIntRwf(l3.teamCommission) + bonus3;
    l3.teamCommissionLevel3 = toIntRwf(l3.teamCommissionLevel3 || 0) + bonus3;
    db.transactions.unshift({
      id: makeId('tx-ref3'),
      userId: l3.id,
      type: 'referral_bonus',
      amount: bonus3,
      status: 'completed',
      timestamp: nowStr,
      description: `Komisiyo ya VIP L3 (1%) · ${maskedInvestor} yashoye muri ${productNameRw}`,
    });
  }
}

function getTeamMembersForUser(user: ServerUser) {
  const myCode = user.referralCode.toUpperCase();
  const invTotals = new Map<string, number>();
  for (const inv of db.investments) {
    invTotals.set(inv.userId, (invTotals.get(inv.userId) || 0) + (inv.amountInvested || inv.amount || 0));
  }

  const l1Users = db.users.filter(
    (u) => u.id !== user.id && u.referredBy?.trim().toUpperCase() === myCode
  );
  const l1Codes = new Set(l1Users.map((u) => u.referralCode.toUpperCase()));
  const l1Ids = new Set(l1Users.map((u) => u.id));

  const l2Users = db.users.filter(
    (u) =>
      u.id !== user.id &&
      !l1Ids.has(u.id) &&
      u.referredBy &&
      l1Codes.has(u.referredBy.trim().toUpperCase())
  );
  const l2Codes = new Set(l2Users.map((u) => u.referralCode.toUpperCase()));
  const l2Ids = new Set(l2Users.map((u) => u.id));

  const l3Users = db.users.filter(
    (u) =>
      u.id !== user.id &&
      !l1Ids.has(u.id) &&
      !l2Ids.has(u.id) &&
      u.referredBy &&
      l2Codes.has(u.referredBy.trim().toUpperCase())
  );

  const mapMember = (u: ServerUser, level: 1 | 2 | 3) => ({
    id: u.id,
    maskedPhone: maskPhone(u.phone),
    level,
    vipLevel: u.vipLevel,
    totalInvested: invTotals.get(u.id) || 0,
    hasDeposited: u.totalRecharged > 0,
    createdAt: u.createdAt,
  });

  return [
    ...l1Users.map((u) => mapMember(u, 1)),
    ...l2Users.map((u) => mapMember(u, 2)),
    ...l3Users.map((u) => mapMember(u, 3)),
  ];
}

interface SseClient {
  res: Response;
  userId?: string;
  isAdmin: boolean;
}

const sseClients = new Set<SseClient>();

function sendSseEvent(res: Response, eventName: string, data: unknown) {
  try {
    res.write(`event: ${eventName}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  } catch {
    // connection closed
  }
}

function buildLiveActivityItems() {
  const realRecharges = db.recharges.map((r) => ({
    id: r.id,
    type: 'deposit' as const,
    maskedPhone: maskPhone(r.senderPhone || r.userPhone),
    amount: r.amount,
    method: r.paymentMethod,
    status: r.status,
    timestamp: r.timestamp,
    isReal: true,
  }));

  const realWithdraws = db.withdrawals.map((w) => ({
    id: w.id,
    type: 'withdraw' as const,
    maskedPhone: maskPhone(w.recipientPhone || w.userPhone),
    amount: w.amount,
    method: w.paymentMethod,
    status: w.status,
    timestamp: w.timestamp,
    isReal: true,
  }));

  return [...realWithdraws, ...realRecharges].slice(0, 12);
}

const INTOUCH_API_BASE = 'https://www.intouchpay.co.rw/api';
const PAYPACK_API_BASE = 'https://payments.paypack.rw/api';
let lastIntouchPollAt = 0;
let lastProfitRunAt = 0;
let isPollingIntouch = false;
let cachedPaypackToken: { access: string; expiresAtMs: number } | null = null;

function getIntouchConfig() {
  const username = String(db.settings.intouchUsername || process.env.INTOUCH_USERNAME || '').trim();
  const accountno = String(db.settings.intouchAccountNo || process.env.INTOUCH_ACCOUNT_NO || '').trim();
  const partnerPassword = String(
    db.intouchPartnerPassword || process.env.INTOUCH_PARTNER_PASSWORD || ''
  ).trim();
  const callbackUrl = String(
    db.settings.intouchCallbackUrl || process.env.INTOUCH_CALLBACK_URL || ''
  ).trim();
  const configured = Boolean(username && accountno && partnerPassword);
  return { username, accountno, partnerPassword, callbackUrl, configured };
}

function getPaypackConfig() {
  const clientId = String(db.settings.paypackClientId || process.env.PAYPACK_CLIENT_ID || '').trim();
  const clientSecret = String(
    db.paypackClientSecret || process.env.PAYPACK_CLIENT_SECRET || ''
  ).trim();
  const webhookSecret = String(
    db.paypackWebhookSecret || process.env.PAYPACK_WEBHOOK_SECRET || ''
  ).trim();
  const configured = Boolean(clientId && clientSecret);
  return { clientId, clientSecret, webhookSecret, configured };
}

function getSafeSettings(): ServerSettings {
  const cfg = getIntouchConfig();
  const payCfg = getPaypackConfig();
  const mode =
    db.settings.paymentGatewayMode === 'paypack_auto'
      ? 'paypack_auto'
      : db.settings.paymentGatewayMode === 'intouch_auto'
        ? 'intouch_auto'
        : 'manual';
  return {
    ...INITIAL_SETTINGS,
    ...db.settings,
    intouchUsername: cfg.username,
    intouchAccountNo: cfg.accountno,
    intouchPartnerPasswordSet: Boolean(cfg.partnerPassword),
    intouchCallbackUrl: cfg.callbackUrl,
    paypackClientId: payCfg.clientId,
    paypackClientSecretSet: Boolean(payCfg.clientSecret),
    paypackWebhookSecretSet: Boolean(payCfg.webhookSecret),
    paymentGatewayMode: mode,
    autoApproveIntouchDeposits: db.settings.autoApproveIntouchDeposits !== false,
    autoDisburseIntouchWithdrawals: Boolean(db.settings.autoDisburseIntouchWithdrawals),
    autoDailyProfitEnabled: db.settings.autoDailyProfitEnabled !== false,
    autoPollPendingSeconds: Math.max(10, Number(db.settings.autoPollPendingSeconds || 20)),
  };
}

function getPublicSafeSettings(): ServerSettings {
  const safe = getSafeSettings();
  return {
    ...safe,
    mtnNumber: '',
    airtelNumber: '',
    intouchUsername: '',
    intouchAccountNo: '',
    paypackClientId: '',
  };
}

function appendGatewayLog(
  event: string,
  status: ServerGatewayLog['status'],
  message: string,
  meta?: { reference?: string; amount?: number }
) {
  if (!Array.isArray(db.gatewayLogs)) {
    db.gatewayLogs = [];
  }
  db.gatewayLogs.unshift({
    id: makeId('gw'),
    timestamp: new Date().toLocaleString('en-GB'),
    event,
    status,
    reference: meta?.reference,
    amount: meta?.amount,
    message,
  });
  if (db.gatewayLogs.length > 100) {
    db.gatewayLogs = db.gatewayLogs.slice(0, 100);
  }
}

function formatIntouchTimestamp(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    String(d.getUTCFullYear()) +
    pad(d.getUTCMonth() + 1) +
    pad(d.getUTCDate()) +
    pad(d.getUTCHours()) +
    pad(d.getUTCMinutes()) +
    pad(d.getUTCSeconds())
  );
}

function buildIntouchPassword(
  username: string,
  accountno: string,
  partnerPassword: string,
  timestamp: string
): string {
  return crypto
    .createHash('sha256')
    .update(`${username}${accountno}${partnerPassword}${timestamp}`)
    .digest('hex');
}

function toIntouchMsisdn(raw: string): string {
  const clean = normalizePhone(raw);
  if (clean.startsWith('0') && clean.length === 10) {
    return `25${clean}`;
  }
  if (clean.startsWith('250') && clean.length === 12) {
    return clean;
  }
  return clean.replace(/^\+/, '');
}

function resolveCallbackUrl(req?: Request): string {
  const cfg = getIntouchConfig();
  if (cfg.callbackUrl && /^https?:\/\//i.test(cfg.callbackUrl)) {
    return cfg.callbackUrl;
  }
  const envOrigin = process.env.APP_URL || process.env.RENDER_EXTERNAL_URL;
  if (envOrigin && /^https?:\/\//i.test(envOrigin)) {
    return `${envOrigin.replace(/\/$/, '')}/api/intouch/callback`;
  }
  if (req) {
    const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
    const host = String(req.headers['x-forwarded-host'] || req.get('host') || '').split(',')[0].trim();
    if (host) {
      return `${proto}://${host}/api/intouch/callback`;
    }
  }
  return '';
}

function classifyIntouchResult(raw: Record<string, unknown>): {
  outcome: 'success' | 'pending' | 'failed';
  statusText: string;
  message: string;
  intouchTxId?: string;
} {
  const statusRaw = String(raw.status ?? raw.Status ?? '').trim();
  const codeRaw = String(raw.responsecode ?? raw.responseCode ?? '').trim();
  const msgRaw = String(raw.message ?? raw.Message ?? raw.statusdesc ?? '').trim();
  const intouchTxId = String(raw.transactionid ?? raw.transactionId ?? '').trim() || undefined;
  const successFlag = raw.success === true || String(raw.success).toLowerCase() === 'true';

  if (
    /^(success|successfull|successful|completed|paid|approved)$/i.test(statusRaw) ||
    codeRaw === '01'
  ) {
    return {
      outcome: 'success',
      statusText: statusRaw || 'Successfull',
      message: msgRaw || 'Transaction confirmed by IntouchPay.',
      intouchTxId,
    };
  }
  if (
    /^(failed|failure|cancelled|canceled|rejected|expired|error|reversed)$/i.test(statusRaw) ||
    ['02', '03', '1001', '1002', '1003', '1005', '400', '401', '403'].includes(codeRaw) ||
    (raw.success === false && !/pending|1000/i.test(`${statusRaw} ${codeRaw} ${msgRaw}`))
  ) {
    return {
      outcome: 'failed',
      statusText: statusRaw || 'Failed',
      message: msgRaw || 'IntouchPay reported transaction failure.',
      intouchTxId,
    };
  }
  if (
    successFlag ||
    codeRaw === '1000' ||
    /pending|initiated|processing|queued/i.test(`${statusRaw} ${msgRaw}`)
  ) {
    return {
      outcome: 'pending',
      statusText: statusRaw || 'Pending',
      message: msgRaw || 'Payment prompt sent to phone. Waiting for PIN approval.',
      intouchTxId,
    };
  }
  return {
    outcome: 'pending',
    statusText: statusRaw || 'Pending',
    message: msgRaw || 'Awaiting confirmation from IntouchPay.',
    intouchTxId,
  };
}

async function callIntouchEndpoint(
  endpoint: 'requestpayment' | 'requestdeposit' | 'gettransactionstatus',
  params: Record<string, string>
): Promise<{ ok: boolean; raw: Record<string, unknown>; error?: string }> {
  const cfg = getIntouchConfig();
  if (!cfg.configured) {
    return { ok: false, raw: {}, error: 'IntouchPay credentials are not configured yet.' };
  }
  const timestamp = formatIntouchTimestamp();
  const password = buildIntouchPassword(cfg.username, cfg.accountno, cfg.partnerPassword, timestamp);
  const body = new URLSearchParams({
    username: cfg.username,
    accountno: cfg.accountno,
    timestamp,
    password,
    ...params,
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(`${INTOUCH_API_BASE}/${endpoint}/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: body.toString(),
      signal: controller.signal,
    });
    const text = await res.text();
    let parsed: Record<string, unknown> = {};
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      parsed = { rawText: text, status: res.ok ? 'Pending' : 'Failed', message: text.slice(0, 180) };
    }
    return { ok: res.ok, raw: parsed };
  } catch (err) {
    return {
      ok: false,
      raw: {},
      error: err instanceof Error ? err.message : 'IntouchPay network request failed',
    };
  } finally {
    clearTimeout(timeout);
  }
}

function approveRechargeAtomic(reqItem: ServerRecharge, reviewerLabel = 'Admin'): boolean {
  if (!reqItem || reqItem.status !== 'pending') return false;
  const user = db.users.find((u) => u.id === reqItem.userId || u.phone === reqItem.userPhone);
  if (!user) return false;

  const reviewedAt = new Date().toLocaleString('en-GB');
  const creditAmt = Math.max(0, toIntRwf(reqItem.amount));
  reqItem.status = 'approved';
  reqItem.reviewedBy = reviewerLabel;
  reqItem.reviewedAt = reviewedAt;
  user.balance = toIntRwf(user.balance) + creditAmt;
  user.totalRecharged = toIntRwf(user.totalRecharged) + creditAmt;

  const tx =
    db.transactions.find((t) => t.requestId === reqItem.id) ||
    db.transactions.find(
      (t) =>
        t.userId === reqItem.userId &&
        t.type === 'deposit' &&
        t.status === 'pending' &&
        t.amount === reqItem.amount
    );
  if (tx) {
    tx.status = 'completed';
    tx.reviewedBy = reviewerLabel;
  } else {
    db.transactions.unshift({
      id: makeId('tx-dep-ok'),
      userId: user.id,
      requestId: reqItem.id,
      type: 'deposit',
      amount: creditAmt,
      status: 'completed',
      reviewedBy: reviewerLabel,
      timestamp: reviewedAt,
      description: `Deposit Approved (${reqItem.paymentMethod.toUpperCase()} · ID: ${reqItem.transactionId})`,
    });
  }
  saveDb();
  notifyUserSync(user.id, 'recharge_approved');
  broadcastLiveActivity();
  notifyAdminState('recharge_approved');
  return true;
}

function rejectRechargeAtomic(
  reqItem: ServerRecharge,
  reviewerLabel = 'Admin',
  reason?: string
): boolean {
  if (!reqItem || reqItem.status !== 'pending') return false;
  const reviewedAt = new Date().toLocaleString('en-GB');
  reqItem.status = 'rejected';
  reqItem.reviewedBy = reviewerLabel;
  reqItem.reviewedAt = reviewedAt;
  if (reason) reqItem.gatewayMessage = reason;
  const tx =
    db.transactions.find((t) => t.requestId === reqItem.id) ||
    db.transactions.find(
      (t) =>
        t.userId === reqItem.userId &&
        t.type === 'deposit' &&
        t.status === 'pending' &&
        t.amount === reqItem.amount
    );
  if (tx) {
    tx.status = 'rejected';
    tx.reviewedBy = reviewerLabel;
  }
  saveDb();
  notifyUserSync(reqItem.userId, 'recharge_rejected');
  broadcastLiveActivity();
  notifyAdminState('recharge_rejected');
  return true;
}

function approveWithdrawalAtomic(wth: ServerWithdraw, reviewerLabel = 'Admin'): boolean {
  if (!wth || wth.status !== 'pending') return false;
  const reviewedAt = new Date().toLocaleString('en-GB');
  wth.status = 'approved';
  wth.reviewedBy = reviewerLabel;
  wth.reviewedAt = reviewedAt;
  const tx =
    db.transactions.find((t) => t.requestId === wth.id) ||
    db.transactions.find(
      (t) =>
        t.userId === wth.userId &&
        t.type === 'withdraw' &&
        t.status === 'pending' &&
        t.amount === wth.amount
    );
  if (tx) {
    tx.status = 'completed';
    tx.reviewedBy = reviewerLabel;
  }
  saveDb();
  notifyUserSync(wth.userId, 'withdrawal_approved');
  broadcastLiveActivity();
  notifyAdminState('withdrawal_approved');
  return true;
}

function rejectWithdrawalAtomic(wth: ServerWithdraw, reviewerLabel = 'Admin'): ServerUser | undefined {
  if (!wth || wth.status !== 'pending') return undefined;
  const reviewedAt = new Date().toLocaleString('en-GB');
  const refundAmt = Math.max(0, toIntRwf(wth.amount));
  wth.status = 'rejected';
  wth.reviewedBy = reviewerLabel;
  wth.reviewedAt = reviewedAt;
  const user = db.users.find((u) => u.id === wth.userId || u.phone === wth.userPhone);
  if (user) {
    user.balance = toIntRwf(user.balance) + refundAmt;
    user.totalWithdrawn = Math.max(0, toIntRwf(user.totalWithdrawn) - refundAmt);
  }
  const tx =
    db.transactions.find((t) => t.requestId === wth.id) ||
    db.transactions.find(
      (t) =>
        t.userId === wth.userId &&
        t.type === 'withdraw' &&
        t.status === 'pending' &&
        t.amount === wth.amount
    );
  if (tx) {
    tx.status = 'rejected';
    tx.reviewedBy = reviewerLabel;
  }
  saveDb();
  if (user) notifyUserSync(user.id, 'withdrawal_rejected');
  broadcastLiveActivity();
  notifyAdminState('withdrawal_rejected');
  return user;
}

async function disburseWithdrawalViaIntouch(
  wth: ServerWithdraw,
  req?: Request,
  reviewerLabel = 'IntouchPay Auto'
): Promise<{ ok: boolean; outcome: 'success' | 'pending' | 'failed'; message: string }> {
  const cfg = getIntouchConfig();
  if (!cfg.configured) {
    return {
      ok: false,
      outcome: 'failed',
      message: 'IntouchPay credentials missing in Admin Panel.',
    };
  }
  const requestTxId = wth.intouchTxId || `WMW${Date.now()}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const callbackUrl = resolveCallbackUrl(req);
  const res = await callIntouchEndpoint('requestdeposit', {
    amount: String(Math.max(100, toIntRwf(wth.netAmount))),
    mobilephone: toIntouchMsisdn(wth.recipientPhone),
    requesttransactionid: requestTxId,
    withdrawcharge: '0',
    reason: 'Walmart Payout',
    sid: '1',
    ...(callbackUrl ? { callbackurl: callbackUrl } : {}),
  });

  wth.gateway = 'intouch';
  wth.intouchTxId = wth.intouchTxId || requestTxId;

  if (res.error) {
    wth.gatewayStatus = 'Error';
    wth.gatewayMessage = res.error;
    appendGatewayLog('Withdraw Disbursement', 'error', res.error, {
      reference: requestTxId,
      amount: wth.netAmount,
    });
    saveDb();
    notifyAdminState('withdrawal_gateway_error');
    return { ok: false, outcome: 'failed', message: res.error };
  }

  const parsed = classifyIntouchResult(res.raw);
  wth.gatewayStatus = parsed.statusText;
  wth.gatewayMessage = parsed.message;
  if (parsed.intouchTxId) {
    wth.note = `Intouch Ref: ${parsed.intouchTxId}`;
  }

  if (parsed.outcome === 'failed') {
    appendGatewayLog('Withdraw Disbursement', 'error', parsed.message, {
      reference: requestTxId,
      amount: wth.netAmount,
    });
    saveDb();
    notifyAdminState('withdrawal_gateway_error');
    return { ok: false, outcome: 'failed', message: parsed.message };
  }

  appendGatewayLog(
    'Withdraw Disbursement',
    parsed.outcome === 'success' ? 'success' : 'pending',
    parsed.message,
    { reference: requestTxId, amount: wth.netAmount }
  );

  if (parsed.outcome === 'success') {
    approveWithdrawalAtomic(wth, reviewerLabel);
  } else {
    saveDb();
    notifyAdminState('withdrawal_processing');
  }
  return { ok: true, outcome: parsed.outcome, message: parsed.message };
}

function classifyPaypackStatus(rawStatus?: string): 'success' | 'pending' | 'failed' {
  const s = String(rawStatus || '').trim();
  if (/^(successful|success|completed|paid|approved)$/i.test(s)) return 'success';
  if (/^(failed|failure|cancelled|canceled|rejected|expired|error|reversed)$/i.test(s)) {
    return 'failed';
  }
  return 'pending';
}

async function getPaypackAccessToken(
  forceRefresh = false
): Promise<{ ok: boolean; token?: string; error?: string }> {
  const cfg = getPaypackConfig();
  if (!cfg.configured) {
    return { ok: false, error: 'Paypack Client ID and Client Secret are not configured yet.' };
  }
  if (!forceRefresh && cachedPaypackToken && Date.now() < cachedPaypackToken.expiresAtMs - 60000) {
    return { ok: true, token: cachedPaypackToken.access };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(`${PAYPACK_API_BASE}/auth/agents/authorize`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
      }),
      signal: controller.signal,
    });
    const raw = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    const access = String(raw.access || '').trim();
    if (!res.ok || !access) {
      const msg = String(raw.message || raw.error || `Paypack auth failed (HTTP ${res.status})`);
      return { ok: false, error: msg };
    }
    const expiresRaw = Number(raw.expires || 0);
    const expiresAtMs =
      expiresRaw > 1e12
        ? expiresRaw
        : expiresRaw > 1e9
          ? expiresRaw * 1000
          : Date.now() + 14 * 60 * 1000;
    cachedPaypackToken = { access, expiresAtMs };
    return { ok: true, token: access };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Paypack authorization request failed',
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function callPaypackEndpoint(
  method: 'GET' | 'POST',
  endpointPath: string,
  body?: Record<string, unknown>,
  idempotencyKey?: string
): Promise<{ ok: boolean; statusCode: number; raw: Record<string, unknown>; error?: string }> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const auth = await getPaypackAccessToken(attempt === 1);
    if (!auth.ok || !auth.token) {
      return { ok: false, statusCode: 401, raw: {}, error: auth.error };
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const headers: Record<string, string> = {
        Accept: 'application/json',
        Authorization: `Bearer ${auth.token}`,
      };
      if (method === 'POST') {
        headers['Content-Type'] = 'application/json';
      }
      if (idempotencyKey) {
        headers['Idempotency-Key'] = idempotencyKey.slice(0, 32);
      }

      const res = await fetch(`${PAYPACK_API_BASE}${endpointPath}`, {
        method,
        headers,
        body: method === 'POST' && body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
      if (res.status === 401 && attempt === 0) {
        cachedPaypackToken = null;
        continue;
      }
      const text = await res.text();
      let parsed: Record<string, unknown> = {};
      try {
        parsed = JSON.parse(text) as Record<string, unknown>;
      } catch {
        parsed = { message: text.slice(0, 200) };
      }
      if (!res.ok) {
        const errMsg = String(
          parsed.message || parsed.error || `Paypack error (HTTP ${res.status})`
        );
        return { ok: false, statusCode: res.status, raw: parsed, error: errMsg };
      }
      return { ok: true, statusCode: res.status, raw: parsed };
    } catch (err) {
      return {
        ok: false,
        statusCode: 502,
        raw: {},
        error: err instanceof Error ? err.message : 'Paypack network request failed',
      };
    } finally {
      clearTimeout(timeout);
    }
  }
  return { ok: false, statusCode: 502, raw: {}, error: 'Paypack authorization failed' };
}

async function disburseWithdrawalViaPaypack(
  wth: ServerWithdraw,
  reviewerLabel = 'Paypack Auto'
): Promise<{ ok: boolean; outcome: 'success' | 'pending' | 'failed'; message: string }> {
  const cfg = getPaypackConfig();
  if (!cfg.configured) {
    return {
      ok: false,
      outcome: 'failed',
      message: 'Paypack Client ID / Secret missing in Admin Panel.',
    };
  }
  const cleanPhone = normalizePhone(wth.recipientPhone);
  const res = await callPaypackEndpoint(
    'POST',
    '/transactions/cashout',
    {
      amount: Math.max(100, toIntRwf(wth.netAmount)),
      number: cleanPhone,
    },
    `WMW${wth.id}`.replace(/[^a-zA-Z0-9_-]/g, '')
  );

  wth.gateway = 'paypack';
  if (res.error) {
    wth.gatewayStatus = 'Error';
    wth.gatewayMessage = res.error;
    appendGatewayLog('Paypack Cashout', 'error', res.error, {
      reference: wth.intouchTxId || wth.id,
      amount: wth.netAmount,
    });
    saveDb();
    notifyAdminState('withdrawal_gateway_error');
    return { ok: false, outcome: 'failed', message: res.error };
  }

  const ref = String(res.raw.ref || wth.intouchTxId || '').trim();
  const statusStr = String(res.raw.status || 'pending');
  const outcome = classifyPaypackStatus(statusStr);
  if (ref) {
    wth.intouchTxId = ref;
    wth.note = `Paypack Ref: ${ref}`;
  }
  wth.gatewayStatus = statusStr;
  wth.gatewayMessage = String(res.raw.message || `Paypack cashout ${statusStr}`);

  if (outcome === 'failed') {
    appendGatewayLog('Paypack Cashout', 'error', wth.gatewayMessage, {
      reference: ref || wth.id,
      amount: wth.netAmount,
    });
    saveDb();
    notifyAdminState('withdrawal_gateway_error');
    return { ok: false, outcome: 'failed', message: wth.gatewayMessage };
  }

  appendGatewayLog(
    'Paypack Cashout',
    outcome === 'success' ? 'success' : 'pending',
    `Disbursement to ${cleanPhone}: ${statusStr}`,
    { reference: ref || wth.id, amount: wth.netAmount }
  );

  if (outcome === 'success') {
    approveWithdrawalAtomic(wth, reviewerLabel);
  } else {
    saveDb();
    notifyAdminState('withdrawal_processing');
  }
  return { ok: true, outcome, message: wth.gatewayMessage };
}

async function pollSinglePaypackRecharge(
  reqItem: ServerRecharge
): Promise<'approved' | 'rejected' | 'pending'> {
  if (reqItem.status !== 'pending') return reqItem.status;
  const cfg = getPaypackConfig();
  if (!cfg.configured) return 'pending';
  const ref = String(reqItem.intouchTxId || reqItem.transactionId || '').trim();
  if (!ref) return 'pending';

  const evRes = await callPaypackEndpoint(
    'GET',
    `/events/transactions?ref=${encodeURIComponent(ref)}&kind=CASHIN`
  );
  let statusStr = '';
  let msg = '';

  const txList = Array.isArray(evRes.raw.transactions) ? evRes.raw.transactions : [];
  if (txList.length > 0) {
    const first = txList[0] as Record<string, unknown>;
    const dataObj =
      first?.data && typeof first.data === 'object'
        ? (first.data as Record<string, unknown>)
        : first;
    statusStr = String(dataObj.status || '');
    msg = String(first.kind || statusStr || '');
  } else {
    const findRes = await callPaypackEndpoint('GET', `/transactions/find/${encodeURIComponent(ref)}`);
    if (!findRes.error) {
      statusStr = String(findRes.raw.status || '');
      msg = String(findRes.raw.message || statusStr || '');
    }
  }

  if (!statusStr) return 'pending';
  const outcome = classifyPaypackStatus(statusStr);
  reqItem.gatewayStatus = statusStr;
  reqItem.gatewayMessage = msg || statusStr;

  if (outcome === 'success' && db.settings.autoApproveIntouchDeposits !== false) {
    approveRechargeAtomic(reqItem, 'Paypack Auto');
    appendGatewayLog(
      'Paypack Auto-Approve',
      'success',
      `Auto-credited RWF ${reqItem.amount.toLocaleString()} for ${reqItem.userPhone}`,
      { reference: ref, amount: reqItem.amount }
    );
    return 'approved';
  }
  if (outcome === 'failed') {
    rejectRechargeAtomic(reqItem, 'Paypack Auto', `Paypack payment ${statusStr}`);
    appendGatewayLog('Paypack Deposit Failed', 'error', `Status: ${statusStr}`, {
      reference: ref,
      amount: reqItem.amount,
    });
    return 'rejected';
  }
  saveDb();
  return 'pending';
}

async function pollSingleIntouchRecharge(reqItem: ServerRecharge): Promise<'approved' | 'rejected' | 'pending'> {
  if (reqItem.status !== 'pending') return reqItem.status;
  const cfg = getIntouchConfig();
  if (!cfg.configured) return 'pending';

  const res = await callIntouchEndpoint('gettransactionstatus', {
    requesttransactionid: reqItem.transactionId,
    ...(reqItem.intouchTxId ? { transactionid: reqItem.intouchTxId } : {}),
  });
  if (res.error) return 'pending';

  const parsed = classifyIntouchResult(res.raw);
  reqItem.gatewayStatus = parsed.statusText;
  reqItem.gatewayMessage = parsed.message;
  if (parsed.intouchTxId && !reqItem.intouchTxId) {
    reqItem.intouchTxId = parsed.intouchTxId;
  }

  if (parsed.outcome === 'success' && db.settings.autoApproveIntouchDeposits !== false) {
    approveRechargeAtomic(reqItem, 'IntouchPay Auto');
    appendGatewayLog('Auto-Approve Deposit', 'success', `Auto-credited RWF ${reqItem.amount.toLocaleString()} for ${reqItem.userPhone}`, {
      reference: reqItem.transactionId,
      amount: reqItem.amount,
    });
    return 'approved';
  }
  if (parsed.outcome === 'failed') {
    rejectRechargeAtomic(reqItem, 'IntouchPay Auto', parsed.message);
    appendGatewayLog('Deposit Failed', 'error', parsed.message, {
      reference: reqItem.transactionId,
      amount: reqItem.amount,
    });
    return 'rejected';
  }
  saveDb();
  return 'pending';
}

async function pollPendingIntouchTransactions(): Promise<{ checked: number; approved: number; rejected: number }> {
  const cfg = getIntouchConfig();
  const payCfg = getPaypackConfig();
  if ((!cfg.configured && !payCfg.configured) || isPollingIntouch) {
    return { checked: 0, approved: 0, rejected: 0 };
  }
  isPollingIntouch = true;
  lastIntouchPollAt = Date.now();
  let checked = 0;
  let approved = 0;
  let rejected = 0;
  try {
    if (cfg.configured) {
      const pendingIntouch = db.recharges.filter(
        (r) => r.status === 'pending' && r.gateway === 'intouch'
      );
      for (const item of pendingIntouch) {
        checked += 1;
        const outcome = await pollSingleIntouchRecharge(item);
        if (outcome === 'approved') approved += 1;
        else if (outcome === 'rejected') rejected += 1;
      }

      const pendingIntouchWithdrawals = db.withdrawals.filter(
        (w) => w.status === 'pending' && w.gateway === 'intouch' && w.intouchTxId
      );
      for (const wth of pendingIntouchWithdrawals) {
        checked += 1;
        const res = await callIntouchEndpoint('gettransactionstatus', {
          requesttransactionid: wth.intouchTxId!,
        });
        if (res.error) continue;
        const parsed = classifyIntouchResult(res.raw);
        wth.gatewayStatus = parsed.statusText;
        wth.gatewayMessage = parsed.message;
        if (parsed.outcome === 'success') {
          approveWithdrawalAtomic(wth, 'IntouchPay Auto');
          appendGatewayLog('Auto-Complete Withdraw', 'success', `Payout RWF ${wth.netAmount.toLocaleString()} sent to ${wth.recipientPhone}`, {
            reference: wth.intouchTxId,
            amount: wth.netAmount,
          });
          approved += 1;
        } else if (parsed.outcome === 'failed') {
          rejectWithdrawalAtomic(wth, 'IntouchPay Auto');
          appendGatewayLog('Withdraw Failed & Refunded', 'error', parsed.message, {
            reference: wth.intouchTxId,
            amount: wth.netAmount,
          });
          rejected += 1;
        }
      }
    }

    if (payCfg.configured) {
      const pendingPaypack = db.recharges.filter(
        (r) => r.status === 'pending' && r.gateway === 'paypack'
      );
      for (const item of pendingPaypack) {
        checked += 1;
        const outcome = await pollSinglePaypackRecharge(item);
        if (outcome === 'approved') approved += 1;
        else if (outcome === 'rejected') rejected += 1;
      }

      const pendingPaypackWithdrawals = db.withdrawals.filter(
        (w) => w.status === 'pending' && w.gateway === 'paypack' && w.intouchTxId
      );
      for (const wth of pendingPaypackWithdrawals) {
        checked += 1;
        const evRes = await callPaypackEndpoint(
          'GET',
          `/events/transactions?ref=${encodeURIComponent(wth.intouchTxId!)}&kind=CASHOUT`
        );
        const txList = Array.isArray(evRes.raw.transactions) ? evRes.raw.transactions : [];
        if (txList.length === 0) continue;
        const first = txList[0] as Record<string, unknown>;
        const dataObj =
          first?.data && typeof first.data === 'object'
            ? (first.data as Record<string, unknown>)
            : first;
        const statusStr = String(dataObj.status || '');
        const outcome = classifyPaypackStatus(statusStr);
        wth.gatewayStatus = statusStr;
        wth.gatewayMessage = `Paypack: ${statusStr}`;
        if (outcome === 'success') {
          approveWithdrawalAtomic(wth, 'Paypack Auto');
          appendGatewayLog('Paypack Auto-Withdraw', 'success', `Payout RWF ${wth.netAmount.toLocaleString()} sent to ${wth.recipientPhone}`, {
            reference: wth.intouchTxId,
            amount: wth.netAmount,
          });
          approved += 1;
        } else if (outcome === 'failed') {
          rejectWithdrawalAtomic(wth, 'Paypack Auto');
          appendGatewayLog('Paypack Withdraw Failed', 'error', wth.gatewayMessage, {
            reference: wth.intouchTxId,
            amount: wth.netAmount,
          });
          rejected += 1;
        }
      }
    }
  } finally {
    isPollingIntouch = false;
  }
  return { checked, approved, rejected };
}

function buildAutomationStats() {
  const cfg = getIntouchConfig();
  const payCfg = getPaypackConfig();
  const mode = getSafeSettings().paymentGatewayMode || 'manual';
  const activeReady =
    mode === 'paypack_auto'
      ? payCfg.configured
      : mode === 'intouch_auto'
        ? cfg.configured
        : cfg.configured || payCfg.configured;
  return {
    gatewayConfigured: activeReady,
    intouchConfigured: cfg.configured,
    paypackConfigured: payCfg.configured,
    paymentGatewayMode: mode,
    pendingIntouchDeposits: db.recharges.filter(
      (r) => r.status === 'pending' && (r.gateway === 'intouch' || r.gateway === 'paypack')
    ).length,
    pendingWithdrawals: db.withdrawals.filter((w) => w.status === 'pending').length,
    lastPollAt: lastIntouchPollAt || undefined,
    lastProfitRunAt: lastProfitRunAt || undefined,
    totalAutoDepositsApproved: db.recharges.filter(
      (r) => r.status === 'approved' && (r.reviewedBy === 'IntouchPay Auto' || r.reviewedBy === 'Paypack Auto')
    ).length,
    totalAutoWithdrawalsPaid: db.withdrawals.filter(
      (w) => w.status === 'approved' && (w.reviewedBy === 'IntouchPay Auto' || w.reviewedBy === 'Paypack Auto')
    ).length,
  };
}

function buildUserSyncPayload(user: ServerUser) {
  return {
    user: sanitizeUser(user),
    investments: db.investments.filter((i) => i.userId === user.id),
    transactions: db.transactions.filter((t) => t.userId === user.id),
    recharges: db.recharges.filter((r) => r.userId === user.id || r.userPhone === user.phone),
    withdrawals: db.withdrawals.filter((w) => w.userId === user.id || w.userPhone === user.phone),
    teamMembers: getTeamMembersForUser(user),
    settings: getPublicSafeSettings(),
    products: db.products,
  };
}

function buildAdminStatePayload() {
  return {
    allUsers: db.users.map(sanitizeUser),
    investments: db.investments,
    transactions: db.transactions,
    rechargeRequests: db.recharges,
    withdrawRequests: db.withdrawals,
    redemptionCodes: db.redemptionCodes,
    products: db.products,
    adminSettings: getSafeSettings(),
    gatewayLogs: db.gatewayLogs || [],
    automationStats: buildAutomationStats(),
  };
}

function broadcastLiveActivity() {
  const payload = { items: buildLiveActivityItems() };
  for (const client of sseClients) {
    sendSseEvent(client.res, 'live_activity', payload);
  }
}

function notifyUserSync(userId: string, reason = 'state_updated') {
  const user = db.users.find((u) => u.id === userId);
  if (!user) return;
  const payload = { ...buildUserSyncPayload(user), reason };
  for (const client of sseClients) {
    if (client.userId === userId) {
      sendSseEvent(client.res, 'user_sync', payload);
    }
  }
}

function notifyReferrerChainSync(user: ServerUser) {
  const l1 = findReferrerByCode(user.referredBy, [user.id]);
  if (l1) {
    notifyUserSync(l1.id, 'team_updated');
    const l2 = findReferrerByCode(l1.referredBy, [user.id, l1.id]);
    if (l2) {
      notifyUserSync(l2.id, 'team_updated');
      const l3 = findReferrerByCode(l2.referredBy, [user.id, l1.id, l2.id]);
      if (l3) {
        notifyUserSync(l3.id, 'team_updated');
      }
    }
  }
}

function notifyAllUsersBootstrap(reason = 'bootstrap_updated') {
  const payload = {
    settings: getPublicSafeSettings(),
    products: db.products,
    resetAt: db.lastResetAt || 0,
    reason,
  };
  for (const client of sseClients) {
    sendSseEvent(client.res, 'bootstrap_update', payload);
    if (client.userId) {
      const targetUser = db.users.find((u) => u.id === client.userId);
      if (targetUser) {
        sendSseEvent(client.res, 'user_sync', { ...buildUserSyncPayload(targetUser), reason });
      } else if (reason === 'users_reset') {
        sendSseEvent(client.res, 'session_reset', { resetAt: db.lastResetAt || Date.now() });
      }
    }
  }
}

function notifyAdminState(reason = 'admin_updated') {
  let hasAdminClient = false;
  for (const client of sseClients) {
    if (client.isAdmin) {
      hasAdminClient = true;
      break;
    }
  }
  if (!hasAdminClient) return;
  const payload = { ...buildAdminStatePayload(), reason };
  for (const client of sseClients) {
    if (client.isAdmin) {
      sendSseEvent(client.res, 'admin_state', payload);
    }
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(
    compression({
      threshold: 1024,
      filter: (req, res) => {
        if (req.path === '/api/events') return false;
        return compression.filter(req, res);
      },
    })
  );
  app.use(cors());
  app.use(
    express.json({
      limit: '1mb',
      verify: (req, _res, buf) => {
        (req as unknown as { rawBody?: Buffer }).rawBody = buf;
      },
    })
  );
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // Process any overdue 24-hour VIP earnings on boot and every 60 seconds automatically
  if (db.settings.autoDailyProfitEnabled !== false) {
    lastProfitRunAt = Date.now();
    processDueInvestmentPayouts();
  }
  setInterval(() => {
    if (db.settings.autoDailyProfitEnabled !== false) {
      lastProfitRunAt = Date.now();
      processDueInvestmentPayouts();
    }
  }, 60 * 1000);

  // Automatic background gateway poller for pending Mobile Money prompts & disbursements (Paypack & IntouchPay)
  setInterval(() => {
    const safeCfg = getSafeSettings();
    const pollIntervalMs = Math.max(10, Number(safeCfg.autoPollPendingSeconds || 20)) * 1000;
    if (Date.now() - lastIntouchPollAt < pollIntervalMs) return;
    const hasPendingGateway =
      db.recharges.some((r) => r.status === 'pending' && (r.gateway === 'intouch' || r.gateway === 'paypack')) ||
      db.withdrawals.some(
        (w) => w.status === 'pending' && (w.gateway === 'intouch' || w.gateway === 'paypack') && w.intouchTxId
      );
    if (hasPendingGateway) {
      void pollPendingIntouchTransactions();
    }
  }, 10 * 1000);

  // Keep SSE heartbeats alive across proxies
  setInterval(() => {
    for (const client of sseClients) {
      try {
        client.res.write(': heartbeat\n\n');
      } catch {
        sseClients.delete(client);
      }
    }
  }, 25000);

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, usersCount: db.users.length });
  });

  app.get('/api/bootstrap', (_req: Request, res: Response) => {
    res.json({
      settings: getPublicSafeSettings(),
      products: db.products,
      resetAt: db.lastResetAt || 0,
    });
  });

  app.get('/api/events', (req: Request, res: Response) => {
    const userToken = String(req.query.token || '').trim();
    const adminToken = String(req.query.adminToken || '').trim();
    const verifiedUser = verifyUserToken(userToken);
    const isAdmin = isValidAdminToken(adminToken) || verifiedUser?.role === 'admin';

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const client: SseClient = {
      res,
      userId: verifiedUser?.uid,
      isAdmin,
    };
    sseClients.add(client);

    sendSseEvent(res, 'connected', {
      ok: true,
      serverTime: Date.now(),
      authenticatedUserId: client.userId || null,
      isAdmin: client.isAdmin,
    });
    sendSseEvent(res, 'live_activity', { items: buildLiveActivityItems() });

    if (client.userId) {
      processDueInvestmentPayouts(client.userId);
      const targetUser = db.users.find((u) => u.id === client.userId);
      if (targetUser) {
        sendSseEvent(res, 'user_sync', { ...buildUserSyncPayload(targetUser), reason: 'initial' });
      }
    }
    if (client.isAdmin) {
      processDueInvestmentPayouts();
      sendSseEvent(res, 'admin_state', { ...buildAdminStatePayload(), reason: 'initial' });
    }

    req.on('close', () => {
      sseClients.delete(client);
    });
  });

  app.post('/api/auth/register', (req: Request, res: Response) => {
    const cleanPhone = normalizePhone(req.body?.phone);
    const password = String(req.body?.password || '').trim();
    const inviteCode = String(req.body?.inviteCode || '').trim().toUpperCase();

    if (!cleanPhone || cleanPhone.length < 9) {
      res.status(400).json({ error: 'Invalid phone number' });
      return;
    }
    if (!password || password.length < 4) {
      res.status(400).json({ error: 'Password must be at least 4 characters' });
      return;
    }
    if (cleanPhone === ADMIN_PHONE) {
      res.status(409).json({ error: 'Account with this phone already exists' });
      return;
    }

    const exists = db.users.find((u) => u.phone === cleanPhone);
    if (exists) {
      res.status(409).json({ error: 'Account with this phone already exists' });
      return;
    }

    const newUser: ServerUser = {
      id: `user-${cleanPhone}`,
      phone: cleanPhone,
      password: hashPassword(password),
      balance: 1750,
      totalIncome: 1750,
      totalWithdrawn: 0,
      totalRecharged: 0,
      vipLevel: 0,
      referralCode: `WALMART${cleanPhone.slice(-6)}`,
      referredBy: undefined,
      teamCountLevel1: 0,
      teamCountLevel2: 0,
      teamCountLevel3: 0,
      teamCommission: 0,
      teamCommissionLevel1: 0,
      teamCommissionLevel2: 0,
      teamCommissionLevel3: 0,
      freeSpins: 2,
      checkInCount: 0,
      checkInBonusTotal: 0,
      hasClaimedWelcomeBonus: true,
      isAdmin: false,
      createdAt: new Date().toISOString().split('T')[0],
      redeemedCodes: [],
    };

    // Update referral hierarchy counts up to 3 levels safely
    linkUserReferralHierarchy(newUser, inviteCode);

    const welcomeTx: ServerTransaction = {
      id: makeId('tx-welcome'),
      userId: newUser.id,
      type: 'welcome_bonus',
      amount: 1750,
      status: 'completed',
      timestamp: new Date().toLocaleString('en-GB'),
      description: 'Welcome Bonus (1,750 RWF)',
    };

    db.users.unshift(newUser);
    db.transactions.unshift(welcomeTx);
    saveDb();
    notifyReferrerChainSync(newUser);
    notifyAdminState('user_registered');

    const userToken = issueUserToken(newUser);
    res.status(201).json({
      user: sanitizeUser(newUser),
      userToken,
      investments: [],
      transactions: [welcomeTx],
    });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const cleanPhone = normalizePhone(req.body?.phone);
    const password = String(req.body?.password || '').trim();

    if (!cleanPhone || cleanPhone.length < 9) {
      res.status(400).json({ error: 'Invalid phone number' });
      return;
    }

    if (cleanPhone === ADMIN_PHONE) {
      const adminUser = db.users.find((u) => u.phone === ADMIN_PHONE) || createSeedDatabase().users[0];
      const pwCheck = verifyPassword(password, adminUser.password);
      if (!pwCheck.valid) {
        res.status(401).json({ error: 'Incorrect password' });
        return;
      }
      processDueInvestmentPayouts(adminUser.id);
      const adminToken = issueAdminToken();
      const userToken = issueUserToken(adminUser);
      res.json({
        user: sanitizeUser(adminUser),
        userToken,
        adminToken,
        investments: db.investments.filter((i) => i.userId === adminUser.id),
        transactions: db.transactions.filter((t) => t.userId === adminUser.id),
        recharges: db.recharges.filter((r) => r.userId === adminUser.id || r.userPhone === adminUser.phone),
        withdrawals: db.withdrawals.filter((w) => w.userId === adminUser.id || w.userPhone === adminUser.phone),
      });
      return;
    }

    let matched = db.users.find((u) => u.phone === cleanPhone);
    if (!matched) {
      const savedAt = Number(req.body?.savedAt || 0);
      const snapshot = req.body?.savedSnapshot;
      const canRestore =
        snapshot &&
        typeof snapshot === 'object' &&
        (!snapshot.phone || normalizePhone(snapshot.phone) === cleanPhone) &&
        password.length >= 4 &&
        savedAt > (db.lastResetAt || 0);

      if (canRestore) {
        const restoredUser: ServerUser = {
          id: `user-${cleanPhone}`,
          phone: cleanPhone,
          password: hashPassword(password),
          balance: Math.max(0, Number(snapshot.balance ?? 1750)),
          totalIncome: Math.max(0, Number(snapshot.totalIncome ?? 1750)),
          totalWithdrawn: Math.max(0, Number(snapshot.totalWithdrawn ?? 0)),
          totalRecharged: Math.max(0, Number(snapshot.totalRecharged ?? 0)),
          vipLevel: Math.min(10, Math.max(0, Number(snapshot.vipLevel ?? 0))),
          referralCode:
            typeof snapshot.referralCode === 'string' && snapshot.referralCode.trim()
              ? normalizeReferralCodePrefix(snapshot.referralCode)
              : `WALMART${cleanPhone.slice(-6)}`,
          referredBy: typeof snapshot.referredBy === 'string' ? snapshot.referredBy : undefined,
          teamCountLevel1: Math.max(0, Number(snapshot.teamCountLevel1 ?? 0)),
          teamCountLevel2: Math.max(0, Number(snapshot.teamCountLevel2 ?? 0)),
          teamCountLevel3: Math.max(0, Number(snapshot.teamCountLevel3 ?? 0)),
          teamCommission: Math.max(0, Number(snapshot.teamCommission ?? 0)),
          teamCommissionLevel1: Math.max(0, Number(snapshot.teamCommissionLevel1 ?? 0)),
          teamCommissionLevel2: Math.max(0, Number(snapshot.teamCommissionLevel2 ?? 0)),
          teamCommissionLevel3: Math.max(0, Number(snapshot.teamCommissionLevel3 ?? 0)),
          freeSpins: Math.max(0, Number(snapshot.freeSpins ?? 2)),
          lastSpinDate: typeof snapshot.lastSpinDate === 'string' ? snapshot.lastSpinDate : undefined,
          lastCheckInDate: typeof snapshot.lastCheckInDate === 'string' ? snapshot.lastCheckInDate : undefined,
          checkInCount: Math.max(0, Number(snapshot.checkInCount ?? 0)),
          checkInBonusTotal: Math.max(0, Number(snapshot.checkInBonusTotal ?? 0)),
          hasClaimedWelcomeBonus: Boolean(snapshot.hasClaimedWelcomeBonus ?? true),
          isAdmin: false,
          createdAt:
            typeof snapshot.createdAt === 'string' && snapshot.createdAt
              ? snapshot.createdAt
              : new Date().toISOString().split('T')[0],
          redeemedCodes: Array.isArray(snapshot.redeemedCodes) ? snapshot.redeemedCodes : [],
          claimedInviteMilestones: Array.isArray(snapshot.claimedInviteMilestones)
            ? snapshot.claimedInviteMilestones
            : [],
          payoutMethod: snapshot.payoutMethod === 'airtel' ? 'airtel' : snapshot.payoutMethod === 'mtn' ? 'mtn' : undefined,
          payoutPhone: typeof snapshot.payoutPhone === 'string' ? snapshot.payoutPhone : undefined,
          payoutName: typeof snapshot.payoutName === 'string' ? snapshot.payoutName : undefined,
        };
        db.users.unshift(restoredUser);
        saveDb();
        notifyAdminState('user_restored');
        matched = restoredUser;
      } else {
        res.status(404).json({
          error: 'Account not found. Please register first.',
          resetAt: db.lastResetAt || 0,
        });
        return;
      }
    }
    if (matched.isBanned) {
      res.status(403).json({ error: 'Account is frozen or suspended' });
      return;
    }
    const pwCheck = verifyPassword(password, matched.password);
    if (!pwCheck.valid) {
      res.status(401).json({ error: 'Incorrect password' });
      return;
    }
    if (pwCheck.needsRehash) {
      matched.password = hashPassword(password);
      saveDb();
    }

    processDueInvestmentPayouts(matched.id);
    const userToken = issueUserToken(matched);
    res.json({
      user: sanitizeUser(matched),
      userToken,
      investments: db.investments.filter((i) => i.userId === matched.id),
      transactions: db.transactions.filter((t) => t.userId === matched.id),
      recharges: db.recharges.filter((r) => r.userId === matched.id || r.userPhone === matched.phone),
      withdrawals: db.withdrawals.filter((w) => w.userId === matched.id || w.userPhone === matched.phone),
      teamMembers: getTeamMembersForUser(matched),
    });
  });

  app.post('/api/auth/restore', (req: Request, res: Response) => {
    const cleanPhone = normalizePhone(req.body?.phone);
    const password = String(req.body?.password || '').trim();
    const savedAt = Number(req.body?.savedAt || 0);
    const snapshot = req.body?.user;

    if (!cleanPhone || cleanPhone.length < 9 || password.length < 4) {
      res.status(400).json({ error: 'Invalid restore payload' });
      return;
    }
    if (cleanPhone === ADMIN_PHONE) {
      if (password !== ADMIN_PASS) {
        res.status(401).json({ error: 'Incorrect password' });
        return;
      }
      const adminUser = db.users.find((u) => u.phone === ADMIN_PHONE) || createSeedDatabase().users[0];
      res.json({
        user: sanitizeUser(adminUser),
        userToken: issueUserToken(adminUser),
        adminToken: issueAdminToken(),
        investments: db.investments.filter((i) => i.userId === adminUser.id),
        transactions: db.transactions.filter((t) => t.userId === adminUser.id),
        recharges: db.recharges.filter((r) => r.userId === adminUser.id || r.userPhone === adminUser.phone),
        withdrawals: db.withdrawals.filter((w) => w.userId === adminUser.id || w.userPhone === adminUser.phone),
        teamMembers: getTeamMembersForUser(adminUser),
      });
      return;
    }
    if (db.lastResetAt && savedAt <= db.lastResetAt) {
      res.status(410).json({ error: 'Account reset by admin', resetAt: db.lastResetAt });
      return;
    }

    const existing = db.users.find((u) => u.phone === cleanPhone);
    if (existing) {
      const pwCheck = verifyPassword(password, existing.password);
      if (!pwCheck.valid) {
        res.status(401).json({ error: 'Invalid password for restore' });
        return;
      }
      if (pwCheck.needsRehash) {
        existing.password = hashPassword(password);
        saveDb();
      }
      processDueInvestmentPayouts(existing.id);
      res.json({
        user: sanitizeUser(existing),
        userToken: issueUserToken(existing),
        investments: db.investments.filter((i) => i.userId === existing.id),
        transactions: db.transactions.filter((t) => t.userId === existing.id),
        recharges: db.recharges.filter((r) => r.userId === existing.id || r.userPhone === existing.phone),
        withdrawals: db.withdrawals.filter((w) => w.userId === existing.id || w.userPhone === existing.phone),
        teamMembers: getTeamMembersForUser(existing),
      });
      return;
    }

    const restoredUser: ServerUser = {
      id: `user-${cleanPhone}`,
      phone: cleanPhone,
      password: hashPassword(password),
      balance: Math.max(0, Number(snapshot?.balance ?? 1750)),
      totalIncome: Math.max(0, Number(snapshot?.totalIncome ?? 1750)),
      totalWithdrawn: Math.max(0, Number(snapshot?.totalWithdrawn ?? 0)),
      totalRecharged: Math.max(0, Number(snapshot?.totalRecharged ?? 0)),
      vipLevel: Math.min(10, Math.max(0, Number(snapshot?.vipLevel ?? 0))),
      referralCode:
        typeof snapshot?.referralCode === 'string' && snapshot.referralCode.trim()
          ? normalizeReferralCodePrefix(snapshot.referralCode)
          : `WALMART${cleanPhone.slice(-6)}`,
      referredBy: typeof snapshot?.referredBy === 'string' ? snapshot.referredBy : undefined,
      teamCountLevel1: Math.max(0, Number(snapshot?.teamCountLevel1 ?? 0)),
      teamCountLevel2: Math.max(0, Number(snapshot?.teamCountLevel2 ?? 0)),
      teamCountLevel3: Math.max(0, Number(snapshot?.teamCountLevel3 ?? 0)),
      teamCommission: Math.max(0, Number(snapshot?.teamCommission ?? 0)),
      teamCommissionLevel1: Math.max(0, Number(snapshot?.teamCommissionLevel1 ?? 0)),
      teamCommissionLevel2: Math.max(0, Number(snapshot?.teamCommissionLevel2 ?? 0)),
      teamCommissionLevel3: Math.max(0, Number(snapshot?.teamCommissionLevel3 ?? 0)),
      freeSpins: Math.max(0, Number(snapshot?.freeSpins ?? 2)),
      lastSpinDate: typeof snapshot?.lastSpinDate === 'string' ? snapshot.lastSpinDate : undefined,
      lastCheckInDate: typeof snapshot?.lastCheckInDate === 'string' ? snapshot.lastCheckInDate : undefined,
      checkInCount: Math.max(0, Number(snapshot?.checkInCount ?? 0)),
      checkInBonusTotal: Math.max(0, Number(snapshot?.checkInBonusTotal ?? 0)),
      hasClaimedWelcomeBonus: Boolean(snapshot?.hasClaimedWelcomeBonus ?? true),
      isAdmin: false,
      createdAt:
        typeof snapshot?.createdAt === 'string' && snapshot.createdAt
          ? snapshot.createdAt
          : new Date().toISOString().split('T')[0],
      redeemedCodes: Array.isArray(snapshot?.redeemedCodes) ? snapshot.redeemedCodes : [],
      claimedInviteMilestones: Array.isArray(snapshot?.claimedInviteMilestones)
        ? snapshot.claimedInviteMilestones
        : [],
      payoutMethod: snapshot?.payoutMethod === 'airtel' ? 'airtel' : snapshot?.payoutMethod === 'mtn' ? 'mtn' : undefined,
      payoutPhone: typeof snapshot?.payoutPhone === 'string' ? snapshot.payoutPhone : undefined,
      payoutName: typeof snapshot?.payoutName === 'string' ? snapshot.payoutName : undefined,
    };

    db.users.unshift(restoredUser);
    saveDb();
    notifyAdminState('user_restored');
    res.json({
      user: sanitizeUser(restoredUser),
      userToken: issueUserToken(restoredUser),
      investments: [],
      transactions: [],
      recharges: [],
      withdrawals: [],
      teamMembers: getTeamMembersForUser(restoredUser),
    });
  });

  app.get('/api/live-activity', (_req: Request, res: Response) => {
    res.json({ items: buildLiveActivityItems() });
  });

  app.get('/api/user/sync', requireUserAuth, (req: AuthenticatedRequest, res: Response) => {
    const userId = String(req.authUserId || req.query.userId || '');
    const user = db.users.find((u) => u.id === userId);
    if (!user) {
      res.status(404).json({ error: 'User not found', resetAt: db.lastResetAt || 0 });
      return;
    }
    processDueInvestmentPayouts(user.id);
    res.json(buildUserSyncPayload(user));
  });

  app.post('/api/user/welcome-bonus', requireUserAuth, (req: AuthenticatedRequest, res: Response) => {
    const userId = String(req.authUserId || req.body?.userId || '');
    const user = db.users.find((u) => u.id === userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    if (!user.hasClaimedWelcomeBonus) {
      user.balance = toIntRwf(user.balance) + 1750;
      user.totalIncome = toIntRwf(user.totalIncome) + 1750;
      user.freeSpins = toIntRwf(user.freeSpins) + 2;
      user.hasClaimedWelcomeBonus = true;
      const tx: ServerTransaction = {
        id: makeId('tx-welcome'),
        userId: user.id,
        type: 'welcome_bonus',
        amount: 1750,
        status: 'completed',
        timestamp: new Date().toLocaleString('en-GB'),
        description: 'Welcome Bonus (1,750 RWF)',
      };
      db.transactions.unshift(tx);
      saveDb();
      notifyUserSync(user.id);
      notifyAdminState('user_updated');
    }
    res.json({
      user: sanitizeUser(user),
      transactions: db.transactions.filter((t) => t.userId === user.id),
    });
  });

  app.post('/api/user/check-in', requireUserAuth, (req: AuthenticatedRequest, res: Response) => {
    const userId = String(req.authUserId || req.body?.userId || '');
    const user = db.users.find((u) => u.id === userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const today = new Date().toISOString().split('T')[0];
    if (user.lastCheckInDate === today) {
      res.status(409).json({ error: 'Already checked in today' });
      return;
    }
    const existingCheckInTxs = db.transactions.filter(
      (t) => t.userId === user.id && t.description?.toLowerCase().includes('check-in')
    );
    const prevCount = user.checkInCount ?? existingCheckInTxs.length;
    const prevBonus =
      user.checkInBonusTotal ?? existingCheckInTxs.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

    user.lastCheckInDate = today;
    user.balance = toIntRwf(user.balance) + 100;
    user.totalIncome = toIntRwf(user.totalIncome) + 100;
    user.checkInCount = prevCount + 1;
    user.checkInBonusTotal = toIntRwf(prevBonus) + 100;
    const tx: ServerTransaction = {
      id: makeId('tx-chk'),
      userId: user.id,
      type: 'task_earning',
      amount: 100,
      status: 'completed',
      timestamp: new Date().toLocaleString('en-GB'),
      description: 'Daily Check-in (+100 RWF)',
    };
    db.transactions.unshift(tx);
    saveDb();
    notifyUserSync(user.id);
    notifyAdminState('user_updated');
    res.json({
      user: sanitizeUser(user),
      transactions: db.transactions.filter((t) => t.userId === user.id),
    });
  });

  app.post('/api/user/change-password', requireUserAuth, (req: AuthenticatedRequest, res: Response) => {
    const userId = String(req.authUserId || req.body?.userId || '');
    const currentPassword = String(req.body?.currentPassword || req.body?.oldPassword || '').trim();
    const newPassword = String(req.body?.newPassword || '').trim();
    const user = db.users.find((u) => u.id === userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    if (!currentPassword || !newPassword || newPassword.length < 4) {
      res.status(400).json({ error: 'New password must be at least 4 characters' });
      return;
    }
    const pwCheck = verifyPassword(currentPassword, user.password);
    if (!pwCheck.valid) {
      res.status(401).json({ error: 'Current password is incorrect' });
      return;
    }
    user.password = hashPassword(newPassword);
    saveDb();
    res.json({ ok: true });
  });

  app.post('/api/user/claim-invite-milestone', requireUserAuth, (_req: AuthenticatedRequest, res: Response) => {
    res.status(410).json({
      error: 'Invite rewards follow the official 29% (Lv1), 1% (Lv2), and 1% (Lv3) VIP investment commissions.',
    });
  });

  app.post('/api/user/spin', requireUserAuth, (req: AuthenticatedRequest, res: Response) => {
    const userId = String(req.authUserId || req.body?.userId || '');
    const amount = 0;
    const rawDelta = Number(req.body?.freeSpinsDelta ?? -1);
    const freeSpinsDelta = Number.isFinite(rawDelta) && rawDelta < 0 ? -1 : 0;
    const user = db.users.find((u) => u.id === userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    if (freeSpinsDelta < 0 && user.freeSpins <= 0) {
      res.status(400).json({ error: 'No Lucky Wheel spins remaining' });
      return;
    }
    user.balance = toIntRwf(user.balance) + amount;
    user.totalIncome = toIntRwf(user.totalIncome) + amount;
    user.freeSpins = Math.max(0, user.freeSpins + freeSpinsDelta);
    user.lastSpinDate = new Date().toISOString().split('T')[0];
    if (amount > 0) {
      db.transactions.unshift({
        id: makeId('tx-spin'),
        userId: user.id,
        type: 'spin_bonus',
        amount,
        status: 'completed',
        timestamp: new Date().toLocaleString('en-GB'),
        description: 'Lucky Wheel Prize (Walmart Lucky Wheel)',
      });
    }
    saveDb();
    notifyUserSync(user.id);
    notifyAdminState('user_updated');
    res.json({
      user: sanitizeUser(user),
      transactions: db.transactions.filter((t) => t.userId === user.id),
    });
  });

  app.post('/api/user/redeem-code', requireUserAuth, (req: AuthenticatedRequest, res: Response) => {
    const userId = String(req.authUserId || req.body?.userId || '');
    const codeStr = String(req.body?.code || '').trim().toUpperCase();
    const user = db.users.find((u) => u.id === userId);
    if (!user) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }
    const matched = db.redemptionCodes.find((c) => c.code.toUpperCase() === codeStr);
    if (!matched) {
      res.status(404).json({ success: false, reason: 'invalid' });
      return;
    }
    if (!matched.isActive) {
      res.status(400).json({ success: false, reason: 'inactive' });
      return;
    }
    if (user.redeemedCodes.includes(matched.code)) {
      res.status(400).json({ success: false, reason: 'already_redeemed' });
      return;
    }
    if (matched.maxUses && matched.usedCount >= matched.maxUses) {
      res.status(400).json({ success: false, reason: 'limit_reached' });
      return;
    }

    const codeAmt = Math.max(0, toIntRwf(matched.amount));
    user.balance = toIntRwf(user.balance) + codeAmt;
    user.totalIncome = toIntRwf(user.totalIncome) + codeAmt;
    user.redeemedCodes.push(matched.code);
    matched.usedCount += 1;

    db.transactions.unshift({
      id: makeId('tx-code'),
      userId: user.id,
      type: 'gift_code',
      amount: codeAmt,
      status: 'completed',
      timestamp: new Date().toLocaleString('en-GB'),
      description: `Gift Code Redeemed (${matched.code})`,
    });

    saveDb();
    notifyUserSync(user.id);
    notifyAdminState('code_redeemed');
    res.json({
      success: true,
      amount: codeAmt,
      user: sanitizeUser(user),
      transactions: db.transactions.filter((t) => t.userId === user.id),
    });
  });

  app.post('/api/user/invest', requireUserAuth, (req: AuthenticatedRequest, res: Response) => {
    const userId = String(req.authUserId || req.body?.userId || '');
    const productId = String(req.body?.productId || '');
    const lang: 'en' = 'en';
    const user = db.users.find((u) => u.id === userId);
    const product = db.products.find((p) => p.id === productId);
    if (!user || !product) {
      res.status(404).json({ error: 'User or product not found' });
      return;
    }
    processDueInvestmentPayouts(user.id);
    const productPrice = Math.max(0, toIntRwf(product.price));
    const nowMs = Date.now();
    const rapidDuplicate = db.investments.some(
      (inv) =>
        inv.userId === user.id &&
        inv.productId === product.id &&
        Math.abs(nowMs - (inv.purchasedAt || 0)) < 3000
    );
    if (rapidDuplicate) {
      res.status(409).json({
        error: `VIP ${product.vipLevel} activation already processed. Please check My Store.`,
      });
      return;
    }
    if (toIntRwf(user.balance) < productPrice || productPrice <= 0) {
      res.status(400).json({ error: 'Insufficient balance' });
      return;
    }

    user.balance = toIntRwf(user.balance) - productPrice;
    user.vipLevel = Math.max(user.vipLevel, product.vipLevel);

    const newInv: ServerInvestment = {
      id: makeId('inv'),
      userId: user.id,
      productId: product.id,
      productName: lang === 'rw' ? product.nameRw : product.nameEn,
      vipLevel: product.vipLevel,
      amount: productPrice,
      amountInvested: productPrice,
      dailyIncome: toIntRwf(product.dailyIncome),
      cycleDays: product.cycleDays,
      daysRemaining: product.cycleDays,
      totalIncomeEarned: 0,
      datePurchased: new Date(nowMs).toISOString().split('T')[0],
      purchasedAt: nowMs,
      lastClaimAt: nowMs,
      status: 'active',
    };

    db.investments.unshift(newInv);
    db.transactions.unshift({
      id: makeId('tx-buy'),
      userId: user.id,
      type: 'product_purchase',
      amount: productPrice,
      status: 'completed',
      timestamp: new Date().toLocaleString('en-GB'),
      description: `VIP ${product.vipLevel} Purchase (${product.nameEn})`,
    });

    // Credit 29% (L1), 1% (L2), 1% (L3) referral commissions immediately to inviters
    creditReferralCommissions(user, productPrice, product.nameEn);

    saveDb();
    notifyUserSync(user.id, 'investment_created');
    notifyReferrerChainSync(user);
    notifyAdminState('investment_created');
    res.json({
      user: sanitizeUser(user),
      investments: db.investments.filter((i) => i.userId === user.id),
      transactions: db.transactions.filter((t) => t.userId === user.id),
      teamMembers: getTeamMembersForUser(user),
    });
  });

  app.post('/api/user/claim-task', requireUserAuth, (req: AuthenticatedRequest, res: Response) => {
    const userId = String(req.authUserId || req.body?.userId || '');
    const investmentId = String(req.body?.investmentId || '');
    const user = db.users.find((u) => u.id === userId);
    const inv = db.investments.find((i) => i.id === investmentId && i.userId === userId);
    if (!user || !inv) {
      res.status(404).json({ error: 'Investment not found' });
      return;
    }

    const { totalPayouts } = processDueInvestmentPayouts(user.id);
    if (totalPayouts === 0 && inv.status === 'active') {
      const anchor = getInvestmentCycleAnchor(inv, Date.now());
      if (Date.now() - anchor < DAY_MS) {
        res.status(429).json({
          error: 'VIP daily yield credits automatically every 24 hours. Next cycle is not ready yet.',
        });
        return;
      }
    }

    res.json({
      user: sanitizeUser(user),
      investments: db.investments.filter((i) => i.userId === user.id),
      transactions: db.transactions.filter((t) => t.userId === user.id),
    });
  });

  app.post('/api/recharges', requireUserAuth, (req: AuthenticatedRequest, res: Response) => {
    const userId = String(req.authUserId || req.body?.userId || '');
    const amount = toIntRwf(req.body?.amount);
    const method = req.body?.method === 'airtel' ? 'airtel' : 'mtn';
    const senderPhone = normalizePhone(req.body?.senderPhone);
    const rawTxId = String(req.body?.txId || '').trim();
    const txId =
      rawTxId ||
      `DEP-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const user = db.users.find((u) => u.id === userId);
    if (!user || amount < db.settings.minDeposit || amount > 50000000) {
      res.status(400).json({
        error: `Invalid deposit amount (minimum RWF ${db.settings.minDeposit.toLocaleString()})`,
      });
      return;
    }
    if (!senderPhone || senderPhone.length < 9) {
      res.status(400).json({ error: 'Invalid sender phone number' });
      return;
    }
    if (!/^[a-zA-Z0-9._\-]{5,64}$/.test(txId)) {
      res.status(400).json({
        error: 'Valid MoMo / Airtel Transaction ID is required (minimum 5 characters)',
      });
      return;
    }
    if (rawTxId) {
      const duplicateTx = db.recharges.some(
        (r) =>
          r.transactionId.trim().toUpperCase() === txId.toUpperCase() &&
          r.status !== 'rejected'
      );
      if (duplicateTx) {
        res.status(409).json({
          error: 'This Transaction ID has already been submitted.',
        });
        return;
      }
    }

    const nowMs = Date.now();
    const newReq: ServerRecharge = {
      id: makeId('req'),
      userId: user.id,
      userPhone: user.phone,
      amount,
      paymentMethod: method,
      senderPhone,
      transactionId: txId,
      status: 'pending',
      timestamp: new Date(nowMs).toLocaleString('en-GB'),
      createdAtMs: nowMs,
    };
    db.recharges.unshift(newReq);

    db.transactions.unshift({
      id: makeId('tx-dep'),
      userId: user.id,
      requestId: newReq.id,
      type: 'deposit',
      amount,
      status: 'pending',
      timestamp: new Date(nowMs).toLocaleString('en-GB'),
      description: `Deposit (${method.toUpperCase()}: ${senderPhone} · ID: ${txId})`,
    });

    saveDb();
    notifyUserSync(user.id, 'recharge_created');
    broadcastLiveActivity();
    notifyAdminState('recharge_created');
    res.status(201).json({
      recharge: newReq,
      transactions: db.transactions.filter((t) => t.userId === user.id),
    });
  });

  // AUTOMATIC DEPOSIT STK PUSH (PAYPACK RWANDA OR INTOUCHPAY)
  const handleAutoDepositInitiate = async (req: AuthenticatedRequest, res: Response) => {
    const userId = String(req.authUserId || req.body?.userId || '');
    const amount = toIntRwf(req.body?.amount);
    const method = req.body?.method === 'airtel' ? 'airtel' : 'mtn';
    const senderPhone = normalizePhone(req.body?.senderPhone);

    const user = db.users.find((u) => u.id === userId);
    if (!user || amount < db.settings.minDeposit || amount > 50000000) {
      res.status(400).json({
        error: `Invalid deposit amount (minimum RWF ${db.settings.minDeposit.toLocaleString()})`,
      });
      return;
    }
    if (!/^07[2389]\d{7}$/.test(senderPhone)) {
      res.status(400).json({ error: 'Enter a valid 10-digit Rwanda MoMo / Airtel phone number' });
      return;
    }

    const activeMode = getSafeSettings().paymentGatewayMode;
    const requestTxId = `WMD${Date.now()}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    if (activeMode === 'paypack_auto') {
      const payCfg = getPaypackConfig();
      if (!payCfg.configured) {
        res.status(503).json({
          error: 'Paypack automatic gateway is selected but Client ID / Secret are not set in Admin Panel.',
        });
        return;
      }

      const apiRes = await callPaypackEndpoint(
        'POST',
        '/transactions/cashin',
        {
          amount,
          number: senderPhone,
        },
        requestTxId
      );

      if (apiRes.error) {
        appendGatewayLog('Paypack Cashin', 'error', apiRes.error, {
          reference: requestTxId,
          amount,
        });
        saveDb();
        notifyAdminState('gateway_error');
        res.status(502).json({ error: `Paypack request failed: ${apiRes.error}` });
        return;
      }

      const payRef = String(apiRes.raw.ref || requestTxId).trim();
      const statusText = String(apiRes.raw.status || 'pending');
      const outcome = classifyPaypackStatus(statusText);
      const message = String(apiRes.raw.message || `MoMo PIN prompt sent to ${senderPhone}`);

      if (outcome === 'failed') {
        appendGatewayLog('Paypack Cashin', 'error', message, {
          reference: payRef,
          amount,
        });
        saveDb();
        notifyAdminState('gateway_error');
        res.status(400).json({ error: message });
        return;
      }

      const nowMs = Date.now();
      const newReq: ServerRecharge = {
        id: makeId('req'),
        userId: user.id,
        userPhone: user.phone,
        amount,
        paymentMethod: method,
        senderPhone,
        transactionId: payRef,
        status: 'pending',
        timestamp: new Date(nowMs).toLocaleString('en-GB'),
        createdAtMs: nowMs,
        gateway: 'paypack',
        intouchTxId: payRef,
        gatewayStatus: statusText,
        gatewayMessage: message,
      };
      db.recharges.unshift(newReq);

      db.transactions.unshift({
        id: makeId('tx-dep'),
        userId: user.id,
        requestId: newReq.id,
        type: 'deposit',
        amount,
        status: 'pending',
        timestamp: new Date(nowMs).toLocaleString('en-GB'),
        description: `Paypack Auto (${method.toUpperCase()}: ${senderPhone} · Ref: ${payRef})`,
      });

      appendGatewayLog(
        'Paypack Cashin',
        outcome === 'success' ? 'success' : 'pending',
        `Prompt sent to ${senderPhone}: ${statusText}`,
        { reference: payRef, amount }
      );

      if (outcome === 'success' && db.settings.autoApproveIntouchDeposits !== false) {
        approveRechargeAtomic(newReq, 'Paypack Auto');
      } else {
        saveDb();
        notifyUserSync(user.id, 'recharge_created');
        broadcastLiveActivity();
        notifyAdminState('recharge_created');
      }

      res.status(201).json({
        recharge: newReq,
        user: sanitizeUser(user),
        gatewayStatus: statusText,
        message,
        transactions: db.transactions.filter((t) => t.userId === user.id),
      });
      return;
    }

    const cfg = getIntouchConfig();
    if (activeMode !== 'intouch_auto' || !cfg.configured) {
      res.status(503).json({
        error: 'Automatic Mobile Money gateway is not active yet. Please use manual MoMo deposit or contact Admin.',
      });
      return;
    }

    const callbackUrl = resolveCallbackUrl(req);
    const apiRes = await callIntouchEndpoint('requestpayment', {
      amount: String(amount),
      mobilephone: toIntouchMsisdn(senderPhone),
      requesttransactionid: requestTxId,
      sid: '1',
      ...(callbackUrl ? { callbackurl: callbackUrl } : {}),
    });

    if (apiRes.error) {
      appendGatewayLog('Intouch STK Push', 'error', apiRes.error, {
        reference: requestTxId,
        amount,
      });
      saveDb();
      notifyAdminState('gateway_error');
      res.status(502).json({ error: `IntouchPay connection failed: ${apiRes.error}` });
      return;
    }

    const parsed = classifyIntouchResult(apiRes.raw);
    if (parsed.outcome === 'failed') {
      appendGatewayLog('Intouch STK Push', 'error', parsed.message, {
        reference: requestTxId,
        amount,
      });
      saveDb();
      notifyAdminState('gateway_error');
      res.status(400).json({ error: parsed.message });
      return;
    }

    const nowMs = Date.now();
    const newReq: ServerRecharge = {
      id: makeId('req'),
      userId: user.id,
      userPhone: user.phone,
      amount,
      paymentMethod: method,
      senderPhone,
      transactionId: requestTxId,
      status: 'pending',
      timestamp: new Date(nowMs).toLocaleString('en-GB'),
      createdAtMs: nowMs,
      gateway: 'intouch',
      intouchTxId: parsed.intouchTxId,
      gatewayStatus: parsed.statusText,
      gatewayMessage: parsed.message,
    };
    db.recharges.unshift(newReq);

    db.transactions.unshift({
      id: makeId('tx-dep'),
      userId: user.id,
      requestId: newReq.id,
      type: 'deposit',
      amount,
      status: 'pending',
      timestamp: new Date(nowMs).toLocaleString('en-GB'),
      description: `IntouchPay Auto (${method.toUpperCase()}: ${senderPhone} · Ref: ${requestTxId})`,
    });

    appendGatewayLog(
      'Intouch STK Push',
      parsed.outcome === 'success' ? 'success' : 'pending',
      `Prompt sent to ${senderPhone}: ${parsed.message}`,
      { reference: requestTxId, amount }
    );

    if (parsed.outcome === 'success' && db.settings.autoApproveIntouchDeposits !== false) {
      approveRechargeAtomic(newReq, 'IntouchPay Auto');
    } else {
      saveDb();
      notifyUserSync(user.id, 'recharge_created');
      broadcastLiveActivity();
      notifyAdminState('recharge_created');
    }

    res.status(201).json({
      recharge: newReq,
      user: sanitizeUser(user),
      gatewayStatus: parsed.statusText,
      message: parsed.message,
      transactions: db.transactions.filter((t) => t.userId === user.id),
    });
  };
  app.post('/api/recharge/intouch-initiate', requireUserAuth, handleAutoDepositInitiate);
  app.post('/api/recharge/auto-initiate', requireUserAuth, handleAutoDepositInitiate);

  // LIVE STATUS CHECK FOR USER PENDING RECHARGE (PAYPACK & INTOUCHPAY)
  app.get('/api/recharge/intouch-status/:id', requireUserAuth, async (req: AuthenticatedRequest, res: Response) => {
    const reqItem = db.recharges.find(
      (r) =>
        (r.id === req.params.id || r.transactionId === req.params.id) &&
        (r.userId === req.authUserId || r.userId === String(req.query.userId || ''))
    );
    if (!reqItem) {
      res.status(404).json({ error: 'Recharge request not found' });
      return;
    }
    if (reqItem.status === 'pending') {
      if (reqItem.gateway === 'paypack') {
        await pollSinglePaypackRecharge(reqItem);
      } else if (reqItem.gateway === 'intouch') {
        await pollSingleIntouchRecharge(reqItem);
      }
    }
    const user = db.users.find((u) => u.id === reqItem.userId);
    res.json({
      recharge: reqItem,
      user: user ? sanitizeUser(user) : undefined,
      transactions: user ? db.transactions.filter((t) => t.userId === user.id) : undefined,
    });
  });

  // INTOUCHPAY WEBHOOK CALLBACK (PUBLIC - RECEIVES REAL-TIME IPN FROM INTOUCHPAY)
  const handleIntouchCallback = (req: Request, res: Response) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const query = (req.query && typeof req.query === 'object' ? req.query : {}) as Record<string, unknown>;
    const payload: Record<string, unknown> = { ...query, ...body };
    const nested = payload.jsonpayload;
    if (typeof nested === 'string') {
      try {
        Object.assign(payload, JSON.parse(nested));
      } catch {
        // ignore invalid nested json
      }
    }

    const refId = String(
      payload.requesttransactionid ?? payload.requestTransactionId ?? payload.reference ?? ''
    ).trim();
    const txId = String(payload.transactionid ?? payload.transactionId ?? '').trim();

    if (!refId && !txId) {
      res.status(400).json({ success: false, message: 'Missing transaction reference' });
      return;
    }

    const parsed = classifyIntouchResult(payload);
    appendGatewayLog(
      'Intouch Webhook',
      parsed.outcome === 'success' ? 'success' : parsed.outcome === 'failed' ? 'error' : 'info',
      `Callback [${parsed.statusText}]: ${parsed.message}`,
      { reference: refId || txId }
    );

    // Match Recharge first
    const matchedRecharge = db.recharges.find(
      (r) =>
        (refId && r.transactionId === refId) ||
        (txId && r.intouchTxId === txId)
    );
    if (matchedRecharge) {
      matchedRecharge.gateway = 'intouch';
      matchedRecharge.gatewayStatus = parsed.statusText;
      matchedRecharge.gatewayMessage = parsed.message;
      if (txId && !matchedRecharge.intouchTxId) {
        matchedRecharge.intouchTxId = txId;
      }
      if (matchedRecharge.status === 'pending') {
        if (parsed.outcome === 'success' && db.settings.autoApproveIntouchDeposits !== false) {
          approveRechargeAtomic(matchedRecharge, 'IntouchPay Auto');
        } else if (parsed.outcome === 'failed') {
          rejectRechargeAtomic(matchedRecharge, 'IntouchPay Auto', parsed.message);
        } else {
          saveDb();
          notifyUserSync(matchedRecharge.userId, 'recharge_updated');
          notifyAdminState('recharge_updated');
        }
      } else {
        saveDb();
      }
      res.json({ success: true, message: 'success', requesttransactionid: refId });
      return;
    }

    // Match Withdrawal disbursement callback
    const matchedWithdraw = db.withdrawals.find(
      (w) =>
        (refId && w.intouchTxId === refId) ||
        (txId && w.note?.includes(txId))
    );
    if (matchedWithdraw) {
      matchedWithdraw.gateway = 'intouch';
      matchedWithdraw.gatewayStatus = parsed.statusText;
      matchedWithdraw.gatewayMessage = parsed.message;
      if (matchedWithdraw.status === 'pending') {
        if (parsed.outcome === 'success') {
          approveWithdrawalAtomic(matchedWithdraw, 'IntouchPay Auto');
        } else if (parsed.outcome === 'failed') {
          rejectWithdrawalAtomic(matchedWithdraw, 'IntouchPay Auto');
        } else {
          saveDb();
          notifyAdminState('withdrawal_updated');
        }
      } else {
        saveDb();
      }
      res.json({ success: true, message: 'success', requesttransactionid: refId });
      return;
    }

    saveDb();
    notifyAdminState('gateway_log');
    res.json({ success: true, message: 'received' });
  };
  app.post('/api/intouch/callback', handleIntouchCallback);
  app.get('/api/intouch/callback', handleIntouchCallback);

  // PAYPACK RWANDA WEBHOOK CALLBACK (HMAC-SHA256 x-paypack-signature verified when Webhook Secret is configured)
  const handlePaypackCallback = (req: Request, res: Response) => {
    const payCfg = getPaypackConfig();
    if (payCfg.webhookSecret && req.method === 'POST') {
      const incomingSig = String(req.headers['x-paypack-signature'] || '').trim();
      const rawBuf = (req as unknown as { rawBody?: Buffer }).rawBody;
      const bodyPayload = rawBuf || Buffer.from(JSON.stringify(req.body || {}), 'utf8');
      const expectedSig = crypto
        .createHmac('sha256', payCfg.webhookSecret)
        .update(bodyPayload)
        .digest('base64');
      const sigBuf = Buffer.from(incomingSig, 'utf8');
      const expBuf = Buffer.from(expectedSig, 'utf8');
      if (!incomingSig || sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
        appendGatewayLog('Paypack Webhook', 'error', 'Rejected webhook due to invalid x-paypack-signature');
        saveDb();
        notifyAdminState('gateway_log');
        res.status(401).json({ ok: false, error: 'Invalid Paypack signature' });
        return;
      }
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const query = (req.query && typeof req.query === 'object' ? req.query : {}) as Record<string, unknown>;
    const payload = { ...query, ...body };
    const data =
      payload.data && typeof payload.data === 'object'
        ? (payload.data as Record<string, unknown>)
        : payload;

    const ref = String(data.ref ?? payload.ref ?? '').trim();
    const kind = String(data.kind ?? payload.kind ?? '').trim().toUpperCase();
    const statusText = String(data.status ?? payload.status ?? 'pending').trim();
    const outcome = classifyPaypackStatus(statusText);
    const eventName = String(payload.event ?? statusText).trim();

    if (!ref) {
      res.status(200).json({ ok: true, message: 'Paypack webhook endpoint ready' });
      return;
    }

    appendGatewayLog(
      'Paypack Webhook',
      outcome === 'success' ? 'success' : outcome === 'failed' ? 'error' : 'info',
      `${kind || 'TX'} [${statusText}] (${eventName})`,
      { reference: ref }
    );

    const matchedRecharge =
      kind !== 'CASHOUT'
        ? db.recharges.find((r) => r.intouchTxId === ref || r.transactionId === ref)
        : undefined;
    if (matchedRecharge) {
      matchedRecharge.gateway = 'paypack';
      matchedRecharge.intouchTxId = ref;
      matchedRecharge.gatewayStatus = statusText;
      matchedRecharge.gatewayMessage = `Paypack ${eventName}`;
      if (matchedRecharge.status === 'pending') {
        if (outcome === 'success' && db.settings.autoApproveIntouchDeposits !== false) {
          approveRechargeAtomic(matchedRecharge, 'Paypack Auto');
        } else if (outcome === 'failed') {
          rejectRechargeAtomic(matchedRecharge, 'Paypack Auto', `Paypack ${statusText}`);
        } else {
          saveDb();
          notifyUserSync(matchedRecharge.userId, 'recharge_updated');
          notifyAdminState('recharge_updated');
        }
      } else {
        saveDb();
      }
      res.json({ ok: true, ref, status: statusText });
      return;
    }

    const matchedWithdraw = db.withdrawals.find(
      (w) => w.intouchTxId === ref || w.note?.includes(ref)
    );
    if (matchedWithdraw) {
      matchedWithdraw.gateway = 'paypack';
      matchedWithdraw.intouchTxId = ref;
      matchedWithdraw.gatewayStatus = statusText;
      matchedWithdraw.gatewayMessage = `Paypack ${eventName}`;
      if (matchedWithdraw.status === 'pending') {
        if (outcome === 'success') {
          approveWithdrawalAtomic(matchedWithdraw, 'Paypack Auto');
        } else if (outcome === 'failed') {
          rejectWithdrawalAtomic(matchedWithdraw, 'Paypack Auto');
        } else {
          saveDb();
          notifyAdminState('withdrawal_updated');
        }
      } else {
        saveDb();
      }
      res.json({ ok: true, ref, status: statusText });
      return;
    }

    saveDb();
    notifyAdminState('gateway_log');
    res.json({ ok: true, message: 'received' });
  };
  app.post('/api/paypack/callback', handlePaypackCallback);
  app.get('/api/paypack/callback', handlePaypackCallback);

  app.post('/api/user/payout-account', requireUserAuth, (req: AuthenticatedRequest, res: Response) => {
    const userId = String(req.authUserId || req.body?.userId || '');
    const method = req.body?.method === 'airtel' ? 'airtel' : 'mtn';
    const cleanPhone = normalizePhone(req.body?.phone);
    const cleanName = String(req.body?.name || '').trim();

    const user = db.users.find((u) => u.id === userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    if (!cleanPhone || cleanPhone.length < 9) {
      res.status(400).json({ error: 'Invalid payout phone number' });
      return;
    }

    user.payoutMethod = method;
    user.payoutPhone = cleanPhone;
    if (cleanName) {
      user.payoutName = cleanName;
    }
    saveDb();
    notifyUserSync(user.id, 'payout_saved');
    notifyAdminState('user_updated');
    res.json({ ok: true, user: sanitizeUser(user) });
  });

  app.post('/api/withdrawals', requireUserAuth, async (req: AuthenticatedRequest, res: Response) => {
    const userId = String(req.authUserId || req.body?.userId || '');
    const amount = toIntRwf(req.body?.amount);
    const method = req.body?.method === 'airtel' ? 'airtel' : 'mtn';
    const recipientPhone = normalizePhone(req.body?.recipientPhone);
    const recipientName = String(req.body?.recipientName || '').trim() || 'MoMo Account Holder';

    const user = db.users.find((u) => u.id === userId);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    processDueInvestmentPayouts(user.id);
    if (amount < db.settings.minWithdrawal || amount > 5000000) {
      res.status(400).json({ error: 'Invalid withdrawal amount' });
      return;
    }

    const nowMs = Date.now();
    const rapidDuplicate = db.withdrawals.some(
      (w) =>
        w.userId === user.id &&
        w.status === 'pending' &&
        w.amount === amount &&
        w.recipientPhone === recipientPhone &&
        Math.abs(nowMs - (w.createdAtMs || 0)) < 5000
    );
    if (rapidDuplicate) {
      res.status(409).json({
        error: 'Withdrawal request already submitted. Please check your withdrawal records.',
      });
      return;
    }

    if (toIntRwf(user.balance) < amount) {
      res.status(400).json({ error: 'Insufficient balance' });
      return;
    }

    const hasOwnedProduct =
      db.investments.some((inv) => inv.userId === user.id) || user.vipLevel > 0;
    const unlockedReferralAvailable = Math.max(
      0,
      toIntRwf(user.teamCommission || 0) - toIntRwf(user.totalWithdrawn || 0)
    );
    const maxWithdrawableWithoutProduct = Math.min(toIntRwf(user.balance), unlockedReferralAvailable);

    if (!hasOwnedProduct && amount > maxWithdrawableWithoutProduct) {
      res.status(403).json({
        error:
          'Withdrawing the Welcome Bonus (RWF 1,750) requires owning at least one purchased Walmart product (VIP1 or higher).',
      });
      return;
    }

    if (!recipientPhone || recipientPhone.length < 9) {
      res.status(400).json({ error: 'Invalid recipient phone number' });
      return;
    }

    const fee = Math.round((amount * db.settings.withdrawalFeePercent) / 100);
    const netAmount = Math.max(0, amount - fee);

    const safeCfg = getSafeSettings();
    const newWithdraw: ServerWithdraw = {
      id: makeId('wth'),
      userId: user.id,
      userPhone: user.phone,
      amount,
      fee,
      netAmount,
      paymentMethod: method,
      recipientPhone,
      recipientName,
      status: 'pending',
      timestamp: new Date(nowMs).toLocaleString('en-GB'),
      createdAtMs: nowMs,
      gateway:
        safeCfg.paymentGatewayMode === 'paypack_auto'
          ? 'paypack'
          : safeCfg.paymentGatewayMode === 'intouch_auto'
            ? 'intouch'
            : 'manual',
    };

    user.balance = toIntRwf(user.balance) - amount;
    user.totalWithdrawn = toIntRwf(user.totalWithdrawn) + amount;
    user.payoutMethod = method;
    user.payoutPhone = recipientPhone;
    user.payoutName = recipientName;
    db.withdrawals.unshift(newWithdraw);

    db.transactions.unshift({
      id: makeId('tx-wth'),
      userId: user.id,
      requestId: newWithdraw.id,
      type: 'withdraw',
      amount,
      status: 'pending',
      timestamp: new Date(nowMs).toLocaleString('en-GB'),
      description: `Withdraw (${method.toUpperCase()}: ${recipientPhone})`,
    });

    saveDb();
    notifyUserSync(user.id, 'withdrawal_created');
    broadcastLiveActivity();
    notifyAdminState('withdrawal_created');

    // If Admin enabled full Auto-Disbursement, send payout automatically via active gateway
    if (safeCfg.autoDisburseIntouchWithdrawals) {
      if (safeCfg.paymentGatewayMode === 'paypack_auto' && getPaypackConfig().configured) {
        await disburseWithdrawalViaPaypack(newWithdraw, 'Paypack Auto');
      } else if (safeCfg.paymentGatewayMode === 'intouch_auto' && getIntouchConfig().configured) {
        await disburseWithdrawalViaIntouch(newWithdraw, req, 'IntouchPay Auto');
      }
    }

    res.status(201).json({
      user: sanitizeUser(user),
      withdrawal: newWithdraw,
      transactions: db.transactions.filter((t) => t.userId === user.id),
    });
  });

  // ADMIN PROTECTED ENDPOINTS
  app.get('/api/admin/state', requireAdmin, (_req: Request, res: Response) => {
    processDueInvestmentPayouts();
    res.json(buildAdminStatePayload());
  });

  app.get('/api/admin/backup-json', requireAdmin, (_req: Request, res: Response) => {
    const backup = {
      exportedAt: new Date().toISOString(),
      users: db.users.map(sanitizeUser),
      investments: db.investments,
      transactions: db.transactions,
      recharges: db.recharges,
      withdrawals: db.withdrawals,
      redemptionCodes: db.redemptionCodes,
      settings: getSafeSettings(),
    };
    const dateSlug = new Date().toISOString().split('T')[0];
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="walmart-backup-${dateSlug}.json"`
    );
    res.send(JSON.stringify(backup, null, 2));
  });

  app.post('/api/admin/import-cloud-state', requireAdmin, (req: Request, res: Response) => {
    const incomingUsers = Array.isArray(req.body?.users) ? req.body.users : [];
    const incomingInvestments = Array.isArray(req.body?.investments) ? req.body.investments : [];
    const incomingTransactions = Array.isArray(req.body?.transactions) ? req.body.transactions : [];
    const incomingRecharges = Array.isArray(req.body?.recharges) ? req.body.recharges : [];
    const incomingWithdrawals = Array.isArray(req.body?.withdrawals) ? req.body.withdrawals : [];
    const incomingCodes = Array.isArray(req.body?.redemptionCodes) ? req.body.redemptionCodes : [];
    const incomingSettings = req.body?.settings;

    let importedUsers = 0;
    for (const u of incomingUsers) {
      const cleanPhone = normalizePhone(u?.phone);
      if (!cleanPhone || cleanPhone.length < 9) continue;
      if (cleanPhone === ADMIN_PHONE) continue;
      const existing = db.users.find((x) => x.phone === cleanPhone || x.id === u.id);
      if (existing) {
        existing.balance = Number(u.balance ?? existing.balance);
        existing.totalIncome = Number(u.totalIncome ?? existing.totalIncome);
        existing.totalWithdrawn = Number(u.totalWithdrawn ?? existing.totalWithdrawn);
        existing.totalRecharged = Number(u.totalRecharged ?? existing.totalRecharged);
        existing.vipLevel = Number(u.vipLevel ?? existing.vipLevel);
        existing.teamCountLevel1 = Number(u.teamCountLevel1 ?? existing.teamCountLevel1);
        existing.teamCountLevel2 = Number(u.teamCountLevel2 ?? existing.teamCountLevel2);
        existing.teamCountLevel3 = Number(u.teamCountLevel3 ?? existing.teamCountLevel3);
        existing.teamCommission = Number(u.teamCommission ?? existing.teamCommission);
        existing.isBanned = Boolean(u.isBanned ?? existing.isBanned);
        if (u.payoutMethod) existing.payoutMethod = u.payoutMethod;
        if (u.payoutPhone) existing.payoutPhone = u.payoutPhone;
        if (u.payoutName) existing.payoutName = u.payoutName;
      } else {
        db.users.push({
          id: String(u.id || `user-${cleanPhone}`),
          phone: cleanPhone,
          password: hashPassword(String(u.password || 'walmart123')),
          balance: Number(u.balance || 0),
          totalIncome: Number(u.totalIncome || 0),
          totalWithdrawn: Number(u.totalWithdrawn || 0),
          totalRecharged: Number(u.totalRecharged || 0),
          vipLevel: Number(u.vipLevel || 0),
          referralCode: normalizeReferralCodePrefix(String(u.referralCode || `WALMART${cleanPhone.slice(-6)}`)),
          referredBy: typeof u.referredBy === 'string' ? u.referredBy : undefined,
          teamCountLevel1: Number(u.teamCountLevel1 || 0),
          teamCountLevel2: Number(u.teamCountLevel2 || 0),
          teamCountLevel3: Number(u.teamCountLevel3 || 0),
          teamCommission: Number(u.teamCommission || 0),
          freeSpins: Number(u.freeSpins ?? 2),
          hasClaimedWelcomeBonus: Boolean(u.hasClaimedWelcomeBonus ?? true),
          lastCheckInDate: typeof u.lastCheckInDate === 'string' ? u.lastCheckInDate : undefined,
          payoutMethod: u.payoutMethod === 'airtel' ? 'airtel' : u.payoutMethod === 'mtn' ? 'mtn' : undefined,
          payoutPhone: typeof u.payoutPhone === 'string' ? u.payoutPhone : undefined,
          payoutName: typeof u.payoutName === 'string' ? u.payoutName : undefined,
          isAdmin: false,
          isBanned: Boolean(u.isBanned),
          createdAt: String(u.createdAt || new Date().toISOString().split('T')[0]),
          redeemedCodes: Array.isArray(u.redeemedCodes) ? u.redeemedCodes : [],
        });
        importedUsers += 1;
      }
    }

    for (const inv of incomingInvestments) {
      if (!inv?.id || db.investments.some((x) => x.id === inv.id)) continue;
      db.investments.push(inv);
    }
    for (const tx of incomingTransactions) {
      if (!tx?.id || db.transactions.some((x) => x.id === tx.id)) continue;
      db.transactions.push(tx);
    }
    for (const r of incomingRecharges) {
      if (!r?.id || db.recharges.some((x) => x.id === r.id)) continue;
      db.recharges.push(r);
    }
    for (const w of incomingWithdrawals) {
      if (!w?.id || db.withdrawals.some((x) => x.id === w.id)) continue;
      db.withdrawals.push(w);
    }
    for (const c of incomingCodes) {
      if (!c?.id) continue;
      const existing = db.redemptionCodes.find((x) => x.id === c.id || x.code === c.code);
      if (!existing) {
        db.redemptionCodes.push(c);
      }
    }
    if (incomingSettings && typeof incomingSettings === 'object') {
      db.settings = { ...db.settings, ...incomingSettings };
    }

    saveDb();
    broadcastLiveActivity();
    notifyAllUsersBootstrap('cloud_restored');
    notifyAdminState('cloud_restored');
    res.json({
      ok: true,
      importedUsers,
      ...buildAdminStatePayload(),
    });
  });

  app.post('/api/admin/recharges/:id/approve', requireAdmin, (req: Request, res: Response) => {
    const reqItem = db.recharges.find((r) => r.id === req.params.id);
    if (!reqItem || reqItem.status !== 'pending') {
      res.status(404).json({ error: 'Pending recharge not found' });
      return;
    }
    const ok = approveRechargeAtomic(reqItem, 'Admin');
    if (!ok) {
      res.status(404).json({ error: 'Recharge user account not found' });
      return;
    }
    const user = db.users.find((u) => u.id === reqItem.userId || u.phone === reqItem.userPhone);
    res.json({ ok: true, recharge: reqItem, user: user ? sanitizeUser(user) : undefined });
  });

  app.post('/api/admin/recharges/:id/reject', requireAdmin, (req: Request, res: Response) => {
    const reqItem = db.recharges.find((r) => r.id === req.params.id);
    if (!reqItem || reqItem.status !== 'pending') {
      res.status(404).json({ error: 'Pending recharge not found' });
      return;
    }
    rejectRechargeAtomic(reqItem, 'Admin');
    res.json({ ok: true, recharge: reqItem });
  });

  app.post('/api/admin/withdrawals/:id/approve', requireAdmin, (req: Request, res: Response) => {
    const wth = db.withdrawals.find((w) => w.id === req.params.id);
    if (!wth || wth.status !== 'pending') {
      res.status(404).json({ error: 'Pending withdrawal not found' });
      return;
    }
    approveWithdrawalAtomic(wth, 'Admin');
    res.json({ ok: true, withdrawal: wth });
  });

  app.post('/api/admin/withdrawals/:id/intouch-pay', requireAdmin, async (req: Request, res: Response) => {
    const wth = db.withdrawals.find((w) => w.id === req.params.id);
    if (!wth || wth.status !== 'pending') {
      res.status(404).json({ error: 'Pending withdrawal not found' });
      return;
    }
    const requestedProvider =
      req.body?.provider === 'paypack'
        ? 'paypack'
        : req.body?.provider === 'intouch'
          ? 'intouch'
          : getSafeSettings().paymentGatewayMode === 'paypack_auto'
            ? 'paypack'
            : getSafeSettings().paymentGatewayMode === 'intouch_auto'
              ? 'intouch'
              : getPaypackConfig().configured
                ? 'paypack'
                : 'intouch';

    const result =
      requestedProvider === 'paypack'
        ? await disburseWithdrawalViaPaypack(wth, 'Admin + Paypack')
        : await disburseWithdrawalViaIntouch(wth, req, 'Admin + IntouchPay');
    if (!result.ok) {
      res.status(400).json({ error: result.message, withdrawal: wth });
      return;
    }
    res.json({ ok: true, outcome: result.outcome, message: result.message, withdrawal: wth });
  });

  app.post('/api/admin/withdrawals/:id/reject', requireAdmin, (req: Request, res: Response) => {
    const wth = db.withdrawals.find((w) => w.id === req.params.id);
    if (!wth || wth.status !== 'pending') {
      res.status(404).json({ error: 'Pending withdrawal not found' });
      return;
    }
    const user = rejectWithdrawalAtomic(wth, 'Admin');
    res.json({ ok: true, withdrawal: wth, user: user ? sanitizeUser(user) : undefined });
  });

  app.post('/api/admin/users/:id/credit', requireAdmin, (req: Request, res: Response) => {
    const rawAmt = Number(req.body?.amount);
    const amount = toIntRwf(rawAmt);
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    if (!Number.isFinite(rawAmt) || amount === 0) {
      res.status(400).json({ error: 'Enter a valid non-zero RWF amount' });
      return;
    }
    const prevBal = toIntRwf(user.balance);
    const nextBal = Math.max(0, prevBal + amount);
    const actualDelta = nextBal - prevBal;
    user.balance = nextBal;
    if (actualDelta !== 0) {
      db.transactions.unshift({
        id: makeId('tx-adm'),
        userId: user.id,
        type: 'admin_credit',
        amount: Math.abs(actualDelta),
        status: 'completed',
        reviewedBy: 'Admin',
        timestamp: new Date().toLocaleString('en-GB'),
        description:
          actualDelta > 0
            ? `Admin Account Credit (+${actualDelta.toLocaleString()} RWF)`
            : `Admin Balance Adjustment (-${Math.abs(actualDelta).toLocaleString()} RWF)`,
      });
    }
    saveDb();
    notifyUserSync(user.id, 'admin_credited');
    notifyAdminState('user_credited');
    res.json({ ok: true, user: sanitizeUser(user) });
  });

  app.post('/api/admin/users/:id/vip', requireAdmin, (req: Request, res: Response) => {
    const vipLevel = Math.min(10, Math.max(0, Number(req.body?.vipLevel ?? 0)));
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    user.vipLevel = vipLevel;
    saveDb();
    notifyUserSync(user.id, 'vip_updated');
    notifyAdminState('user_vip_updated');
    res.json({ ok: true, user: sanitizeUser(user) });
  });

  app.post('/api/admin/users/:id/ban', requireAdmin, (req: Request, res: Response) => {
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user || user.isAdmin) {
      res.status(400).json({ error: 'Cannot ban this account' });
      return;
    }
    user.isBanned = !user.isBanned;
    saveDb();
    notifyUserSync(user.id, 'ban_toggled');
    notifyAdminState('user_ban_toggled');
    res.json({ ok: true, user: sanitizeUser(user) });
  });

  app.post('/api/admin/codes', requireAdmin, (req: Request, res: Response) => {
    const raw = req.body as Partial<ServerCode>;
    const cleanCode = String(raw?.code || '').trim().toUpperCase();
    const amount = Number(raw?.amount || 0);
    if (!cleanCode || amount <= 0) {
      res.status(400).json({ error: 'Invalid code payload' });
      return;
    }
    const code: ServerCode = {
      id: String(raw?.id || makeId('code')),
      code: cleanCode,
      amount: toIntRwf(amount),
      maxUses: Math.max(1, Number(raw?.maxUses || 100)),
      usedCount: Math.max(0, Number(raw?.usedCount || 0)),
      isActive: raw?.isActive !== false,
      descriptionRw: String(raw?.descriptionRw || 'Official Walmart gift voucher.'),
      descriptionEn: String(raw?.descriptionEn || 'Official Walmart gift voucher.'),
      createdAt: String(raw?.createdAt || new Date().toISOString().split('T')[0]),
    };
    db.redemptionCodes.unshift(code);
    saveDb();
    notifyAdminState('codes_updated');
    res.status(201).json({ ok: true, code });
  });

  app.patch('/api/admin/codes/:id/toggle', requireAdmin, (req: Request, res: Response) => {
    const item = db.redemptionCodes.find((c) => c.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Code not found' });
      return;
    }
    item.isActive = !item.isActive;
    saveDb();
    notifyAdminState('codes_updated');
    res.json({ ok: true, code: item });
  });

  app.delete('/api/admin/codes/:id', requireAdmin, (req: Request, res: Response) => {
    db.redemptionCodes = db.redemptionCodes.filter((c) => c.id !== req.params.id);
    saveDb();
    notifyAdminState('codes_updated');
    res.json({ ok: true });
  });

  app.patch('/api/admin/settings', requireAdmin, (req: Request, res: Response) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const rawPartnerPassword =
      typeof body.intouchPartnerPassword === 'string' ? body.intouchPartnerPassword.trim() : '';
    const rawPaypackSecret =
      typeof body.paypackClientSecret === 'string' ? body.paypackClientSecret.trim() : '';
    const rawPaypackWebhookSecret =
      typeof body.paypackWebhookSecret === 'string' ? body.paypackWebhookSecret.trim() : '';
    const {
      intouchPartnerPassword: _omitPw,
      intouchPartnerPasswordSet: _omitFlag,
      paypackClientSecret: _omitPaypackSec,
      paypackClientSecretSet: _omitPaypackFlag,
      paypackWebhookSecret: _omitPaypackWhSec,
      paypackWebhookSecretSet: _omitPaypackWhFlag,
      ...restSettings
    } = body;

    if (rawPartnerPassword) {
      db.intouchPartnerPassword = rawPartnerPassword;
    }
    if (rawPaypackSecret) {
      db.paypackClientSecret = rawPaypackSecret;
      cachedPaypackToken = null;
    }
    if (rawPaypackWebhookSecret) {
      db.paypackWebhookSecret = rawPaypackWebhookSecret;
    }
    if (typeof body.paypackClientId === 'string' && body.paypackClientId.trim() !== db.settings.paypackClientId) {
      cachedPaypackToken = null;
    }
    db.settings = {
      ...db.settings,
      ...(restSettings as Partial<ServerSettings>),
    };
    const settingsObj = db.settings as unknown as Record<string, unknown>;
    delete settingsObj.intouchPartnerPassword;
    delete settingsObj.paypackClientSecret;
    delete settingsObj.paypackWebhookSecret;
    appendGatewayLog(
      'Settings Updated',
      'info',
      `Mode: ${getSafeSettings().paymentGatewayMode} · Auto-Approve: ${getSafeSettings().autoApproveIntouchDeposits ? 'ON' : 'OFF'} · Auto-Payout: ${getSafeSettings().autoDisburseIntouchWithdrawals ? 'ON' : 'OFF'}`
    );
    saveDb();
    const safeSettings = getSafeSettings();
    notifyAllUsersBootstrap('settings_updated');
    notifyAdminState('settings_updated');
    res.json({ ok: true, settings: safeSettings });
  });

  app.post('/api/admin/intouch/test', requireAdmin, async (req: Request, res: Response) => {
    const provider =
      req.body?.provider === 'paypack'
        ? 'paypack'
        : req.body?.provider === 'intouch'
          ? 'intouch'
          : getSafeSettings().paymentGatewayMode === 'paypack_auto'
            ? 'paypack'
            : 'intouch';

    if (provider === 'paypack') {
      const payCfg = getPaypackConfig();
      if (!payCfg.configured) {
        res.status(400).json({
          ok: false,
          error: 'Enter Paypack Client ID and Client Secret first.',
        });
        return;
      }
      const authRes = await getPaypackAccessToken(true);
      if (!authRes.ok) {
        appendGatewayLog('Paypack Test', 'error', authRes.error || 'Paypack authentication failed');
        saveDb();
        notifyAdminState('gateway_log');
        res.status(401).json({ ok: false, error: authRes.error || 'Paypack authentication failed' });
        return;
      }
      appendGatewayLog('Paypack Test', 'success', 'Paypack Client ID & Secret verified successfully.');
      saveDb();
      notifyAdminState('gateway_log');
      res.json({ ok: true, message: 'Paypack Rwanda API verified and ready for 24/7 Cashin & Cashout!' });
      return;
    }

    const cfg = getIntouchConfig();
    if (!cfg.configured) {
      res.status(400).json({
        ok: false,
        error: 'Enter IntouchPay Username, Account No, and Partner Password first.',
      });
      return;
    }
    const pingRef = `WMTEST${Date.now()}`;
    const apiRes = await callIntouchEndpoint('gettransactionstatus', {
      requesttransactionid: pingRef,
    });
    if (apiRes.error) {
      appendGatewayLog('Connection Test', 'error', apiRes.error, { reference: pingRef });
      saveDb();
      notifyAdminState('gateway_log');
      res.status(502).json({ ok: false, error: apiRes.error });
      return;
    }
    const rawMsg = String(apiRes.raw.message || apiRes.raw.status || JSON.stringify(apiRes.raw)).slice(0, 160);
    const authFailed = /invalid\s*password|unauthorized|invalid\s*username|authentication/i.test(rawMsg);
    appendGatewayLog(
      'Connection Test',
      authFailed ? 'error' : 'success',
      authFailed ? `Auth check failed: ${rawMsg}` : `IntouchPay reachable (${rawMsg})`,
      { reference: pingRef }
    );
    saveDb();
    notifyAdminState('gateway_log');
    if (authFailed) {
      res.status(401).json({ ok: false, error: rawMsg });
      return;
    }
    res.json({ ok: true, message: rawMsg || 'IntouchPay gateway verified and ready.' });
  });

  app.post('/api/admin/intouch/sync', requireAdmin, async (_req: Request, res: Response) => {
    const result = await pollPendingIntouchTransactions();
    appendGatewayLog(
      'Manual Intouch Sync',
      'info',
      `Checked ${result.checked} pending · Approved ${result.approved} · Rejected ${result.rejected}`
    );
    saveDb();
    notifyAdminState('intouch_synced');
    res.json({ ok: true, ...result, ...buildAdminStatePayload() });
  });

  app.post('/api/admin/automation/run-profits', requireAdmin, (_req: Request, res: Response) => {
    lastProfitRunAt = Date.now();
    const { paidUsers, totalPayouts } = processDueInvestmentPayouts();
    appendGatewayLog(
      '24h Profit Engine',
      'success',
      `Checked active VIPs: credited ${totalPayouts} cycle(s) across ${paidUsers.size} member(s).`
    );
    saveDb();
    notifyAdminState('profits_run');
    res.json({
      ok: true,
      paidUsers: paidUsers.size,
      totalPayouts,
      ...buildAdminStatePayload(),
    });
  });

  app.post('/api/admin/gateway-logs/clear', requireAdmin, (_req: Request, res: Response) => {
    db.gatewayLogs = [];
    saveDb();
    notifyAdminState('logs_cleared');
    res.json({ ok: true });
  });

  app.post('/api/admin/clear-records', requireAdmin, (_req: Request, res: Response) => {
    db.recharges = [];
    db.withdrawals = [];
    db.transactions = [];
    saveDb();
    broadcastLiveActivity();
    notifyAllUsersBootstrap('records_cleared');
    notifyAdminState('records_cleared');
    res.json({ ok: true });
  });

  app.post('/api/admin/reset-users', requireAdmin, (_req: Request, res: Response) => {
    const cleanAdmin = createSeedDatabase().users[0];
    db.users = [cleanAdmin];
    db.investments = [];
    db.transactions = [];
    db.recharges = [];
    db.withdrawals = [];
    db.redemptionCodes = db.redemptionCodes.map((c) => ({ ...c, usedCount: 0 }));
    db.lastResetAt = Date.now();
    saveDb();
    broadcastLiveActivity();
    notifyAllUsersBootstrap('users_reset');
    notifyAdminState('users_reset');
    res.json({
      ok: true,
      resetAt: db.lastResetAt,
      allUsers: db.users.map(sanitizeUser),
    });
  });

  app.patch('/api/admin/products/:id', requireAdmin, (req: Request, res: Response) => {
    const newDaily = Number(req.body?.dailyIncome || 0);
    const prod = db.products.find((p) => p.id === req.params.id);
    if (!prod || newDaily <= 0) {
      res.status(400).json({ error: 'Invalid product update' });
      return;
    }
    prod.dailyIncome = newDaily;
    prod.totalIncome = newDaily * prod.cycleDays;
    saveDb();
    notifyAllUsersBootstrap('products_updated');
    notifyAdminState('products_updated');
    res.json({ ok: true, product: prod });
  });

  const CRC32_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      }
      table[i] = c >>> 0;
    }
    return table;
  })();

  const computeCrc32 = (buf: Buffer): number => {
    let crc = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      crc = CRC32_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  };

  const ZIP_FORBIDDEN_TOKENS = [
    'aistudio',
    'screenshot_',
    'autel',
    'shokz',
    'teravolt',
    'cctv',
    'limebike',
    'ebike',
    'dev-dist',
  ];

  const isCleanExportRelPath = (relPath: string): boolean => {
    const lower = relPath.toLowerCase();
    return !ZIP_FORBIDDEN_TOKENS.some((tok) => lower.includes(tok));
  };

  const buildLiveZipBuffer = (kind: string): Buffer | null => {
    const entries: Array<{ arcPath: string; fullPath: string }> = [];

    const collectDir = (absDir: string, prefix: string) => {
      if (!fs.existsSync(absDir)) return;
      const items = fs.readdirSync(absDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
      for (const item of items) {
        if (item.name.startsWith('.') && item.name !== '.gitignore' && item.name !== '.env.example') continue;
        if (['node_modules', 'aistudio', 'dev-dist', 'exports', 'data'].includes(item.name)) continue;
        const fullPath = path.join(absDir, item.name);
        const arcPath = prefix ? `${prefix}/${item.name}` : item.name;
        if (!isCleanExportRelPath(arcPath)) continue;
        if (item.isDirectory()) {
          collectDir(fullPath, arcPath);
        } else if (item.isFile()) {
          entries.push({ arcPath, fullPath });
        }
      }
    };

    const addRootFiles = (names: string[]) => {
      for (const name of names) {
        const fullPath = path.join(__dirname, name);
        if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile() && isCleanExportRelPath(name)) {
          entries.push({ arcPath: name, fullPath });
        }
      }
    };

    if (kind === 'dist') {
      const distDir = path.join(__dirname, 'dist');
      if (!fs.existsSync(path.join(distDir, 'index.html'))) return null;
      collectDir(distDir, '');
    } else if (kind === 'netlify') {
      if (!fs.existsSync(path.join(__dirname, 'src', 'App.tsx'))) return null;
      addRootFiles([
        '.env.example',
        '.gitignore',
        'bun.lock',
        'eslint.config.js',
        'index.html',
        'metadata.json',
        'netlify.toml',
        'package.json',
        'tsconfig.json',
        'vite.config.ts',
      ]);
      collectDir(path.join(__dirname, 'public'), 'public');
      collectDir(path.join(__dirname, 'src'), 'src');
    } else {
      if (!fs.existsSync(path.join(__dirname, 'src', 'App.tsx'))) return null;
      addRootFiles([
        '.env.example',
        '.gitignore',
        'DEPLOY.md',
        'bun.lock',
        'eslint.config.js',
        'index.html',
        'metadata.json',
        'netlify.toml',
        'package.json',
        'render.yaml',
        'server.ts',
        'tsconfig.json',
        'vite.config.ts',
      ]);
      collectDir(path.join(__dirname, 'public'), 'public');
      collectDir(path.join(__dirname, 'src'), 'src');
      if (kind === 'full' && fs.existsSync(path.join(__dirname, 'dist', 'index.html'))) {
        collectDir(path.join(__dirname, 'dist'), 'dist');
      }
    }

    if (entries.length === 0) return null;

    const localChunks: Buffer[] = [];
    const centralChunks: Buffer[] = [];
    let offset = 0;
    const now = new Date();
    const dosTime =
      ((now.getHours() & 0x1f) << 11) |
      ((now.getMinutes() & 0x3f) << 5) |
      ((now.getSeconds() >> 1) & 0x1f);
    const dosDate =
      (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
      (((now.getMonth() + 1) & 0x0f) << 5) |
      (now.getDate() & 0x1f);

    for (const entry of entries) {
      const raw = fs.readFileSync(entry.fullPath);
      const ext = path.extname(entry.arcPath).toLowerCase();
      const skipDeflate = ['.jpg', '.jpeg', '.png', '.webp', '.woff', '.woff2', '.gif', '.zip'].includes(ext);
      const compressed = skipDeflate ? raw : zlib.deflateRawSync(raw);
      const method = skipDeflate ? 0 : 8;
      const crc = computeCrc32(raw);
      const nameBuf = Buffer.from(entry.arcPath, 'utf8');

      const localHeader = Buffer.alloc(30);
      localHeader.writeUInt32LE(0x04034b50, 0);
      localHeader.writeUInt16LE(20, 4);
      localHeader.writeUInt16LE(0x0800, 6);
      localHeader.writeUInt16LE(method, 8);
      localHeader.writeUInt16LE(dosTime, 10);
      localHeader.writeUInt16LE(dosDate, 12);
      localHeader.writeUInt32LE(crc, 14);
      localHeader.writeUInt32LE(compressed.length, 18);
      localHeader.writeUInt32LE(raw.length, 22);
      localHeader.writeUInt16LE(nameBuf.length, 26);
      localHeader.writeUInt16LE(0, 28);

      localChunks.push(localHeader, nameBuf, compressed);

      const centralHeader = Buffer.alloc(46);
      centralHeader.writeUInt32LE(0x02014b50, 0);
      centralHeader.writeUInt16LE(20, 4);
      centralHeader.writeUInt16LE(20, 6);
      centralHeader.writeUInt16LE(0x0800, 8);
      centralHeader.writeUInt16LE(method, 10);
      centralHeader.writeUInt16LE(dosTime, 12);
      centralHeader.writeUInt16LE(dosDate, 14);
      centralHeader.writeUInt32LE(crc, 16);
      centralHeader.writeUInt32LE(compressed.length, 20);
      centralHeader.writeUInt32LE(raw.length, 24);
      centralHeader.writeUInt16LE(nameBuf.length, 28);
      centralHeader.writeUInt16LE(0, 30);
      centralHeader.writeUInt16LE(0, 32);
      centralHeader.writeUInt16LE(0, 34);
      centralHeader.writeUInt16LE(0, 36);
      centralHeader.writeUInt32LE(0, 38);
      centralHeader.writeUInt32LE(offset, 42);

      centralChunks.push(centralHeader, nameBuf);
      offset += localHeader.length + nameBuf.length + compressed.length;
    }

    const centralSize = centralChunks.reduce((acc, b) => acc + b.length, 0);
    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0);
    eocd.writeUInt16LE(0, 4);
    eocd.writeUInt16LE(0, 6);
    eocd.writeUInt16LE(entries.length, 8);
    eocd.writeUInt16LE(entries.length, 10);
    eocd.writeUInt32LE(centralSize, 12);
    eocd.writeUInt32LE(offset, 16);
    eocd.writeUInt16LE(0, 20);

    return Buffer.concat([...localChunks, ...centralChunks, eocd]);
  };

  app.get('/api/admin/export-zip', (req: Request, res: Response) => {
    const adminTok = String(req.headers['x-admin-token'] || req.query.adminToken || '').trim();
    const userPayload = verifyUserToken(extractUserTokenFromRequest(req));
    const exportSig = String(req.query.exportSig || '').trim();
    if (!isValidAdminToken(adminTok) && userPayload?.role !== 'admin' && !verifyExportSig(exportSig)) {
      res.status(401).json({ error: 'Admin authorization required' });
      return;
    }

    const kind = String(req.query.type || 'full').trim().toLowerCase();
    const downloadName =
      kind === 'github'
        ? 'walmart-github-render.zip'
        : kind === 'dist'
          ? 'dist.zip'
          : kind === 'single'
            ? 'index.html'
            : kind === 'netlify'
              ? 'walmart-netlify.zip'
              : 'walmart-business-publish.zip';

    if (kind === 'single') {
      const htmlPath = [path.join(__dirname, 'dist', 'index.html'), path.join(__dirname, 'exports', 'index.html')].find(
        (p) => fs.existsSync(p)
      );
      if (!htmlPath) {
        res.status(404).json({ error: 'Export package not found' });
        return;
      }
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.download(htmlPath, 'index.html');
      return;
    }

    const liveZip = buildLiveZipBuffer(kind);
    if (liveZip) {
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
      res.setHeader('Content-Length', String(liveZip.length));
      res.send(liveZip);
      return;
    }

    const fallbackPath = path.join(__dirname, 'exports', downloadName);
    if (!fs.existsSync(fallbackPath)) {
      res.status(404).json({ error: 'Export package not found' });
      return;
    }
    res.setHeader('Content-Type', 'application/zip');
    res.download(fallbackPath, downloadName);
  });

  // Vite middleware in dev, static dist in production
  const distPath = path.join(__dirname, 'dist');
  const hasBuiltDist = fs.existsSync(path.join(distPath, 'index.html'));
  const hasVitePackage = fs.existsSync(path.join(__dirname, 'node_modules', 'vite'));
  const isProdRuntime =
    process.env.NODE_ENV === 'production' ||
    Boolean(process.env.RENDER) ||
    Boolean(process.env.RAILWAY_ENVIRONMENT);
  const staticOptions = {
    maxAge: '1y',
    immutable: true,
    setHeaders: (res: Response, filePath: string) => {
      if (filePath.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-cache');
      }
    },
  };
  if (isProdRuntime && hasBuiltDist) {
    app.use(express.static(distPath, staticOptions));
    app.use((_req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else if (hasVitePackage) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (hasBuiltDist) {
    app.use(express.static(distPath, staticOptions));
    app.use((_req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Global error handler so malformed requests never crash the server
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[Walmart] Express error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Walmart server running on http://0.0.0.0:${port}`);
  });
}

process.on('uncaughtException', (err) => {
  console.error('[Walmart] Uncaught exception (kept alive):', err);
});
process.on('unhandledRejection', (reason) => {
  console.error('[Walmart] Unhandled rejection (kept alive):', reason);
});

startServer().catch((err) => {
  console.error('[Walmart] Failed to start server:', err);
});
