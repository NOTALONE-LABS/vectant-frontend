/** Settings area mock state: business profile, documents, security, notification preferences and preferences. */
import { CHANNELS, NOTIFICATION_EVENTS, type NotificationPrefs, type Preferences } from "@/features/settings/model";
import { ago, createStore, T, type Text } from "./store";

interface DocumentRow {
  id: string;
  name: Text;
  detail: Text;
  status: "verified" | "in_review" | "needed";
  fileName?: string;
  uploadedAt?: string;
}

interface SettingsState {
  profile: {
    legalName: string;
    tradingName: string;
    registrationNumber: string;
    country: Text;
    incorporatedOn: string;
    address: string;
    industry: Text;
    website: string;
    email: string;
    phone: string;
  };
  documents: DocumentRow[];
  passkeys: { id: string; name: string; createdAt: string; lastUsedAt?: string }[];
  twoStep: { app: boolean; sms: boolean; phone: string };
  sessions: { id: string; device: Text; location: Text; lastActiveAt: string; current: boolean }[];
  walletBackups: Record<string, string>;
  notifications: NotificationPrefs;
  preferences: Preferences;
}

function seedPrefs(): NotificationPrefs {
  const prefs = {} as NotificationPrefs;
  for (const e of NOTIFICATION_EVENTS) prefs[e] = Object.fromEntries(CHANNELS.map((c) => [c, c === "app" || e === "approvals" || e === "payments_failed" || e === "security" || (c === "push" && e === "card_declined")])) as NotificationPrefs[typeof e];
  return prefs;
}

function seed(): SettingsState {
  return {
    profile: {
      legalName: "Harbourline Logistics (Asia Pacific) Holdings Limited",
      tradingName: "Harbourline",
      registrationNumber: "2981447",
      country: T("Hong Kong", "中国香港"),
      incorporatedOn: "2019-03-14",
      address: "Unit 2208, 22/F, Cosco Tower, 183 Queen's Road Central, Sheung Wan, Hong Kong",
      industry: T("Freight and logistics", "货运与物流"),
      website: "https://harbourline.com",
      email: "finance@harbourline.com",
      phone: "+852 3008 4120",
    },
    documents: [
      { id: "d_cert", name: T("Certificate of incorporation", "公司注册证书"), detail: T("Companies Registry, Hong Kong", "香港公司注册处"), status: "verified", fileName: "harbourline-ci.pdf", uploadedAt: ago(410) },
      { id: "d_br", name: T("Business registration certificate", "商业登记证"), detail: T("Valid until 13 Mar 2027", "有效期至 2027 年 3 月 13 日"), status: "verified", fileName: "br-2026.pdf", uploadedAt: ago(275) },
      { id: "d_owners", name: T("Register of significant controllers", "重要控制人登记册"), detail: T("Everyone who owns 25% or more", "持股 25% 或以上的所有人"), status: "verified", fileName: "src-register.pdf", uploadedAt: ago(410) },
      { id: "d_address", name: T("Proof of address", "地址证明"), detail: T("For Daniel Wong. A utility bill or bank statement from the last 3 months.", "Daniel Wong 的地址证明。近 3 个月的水电账单或银行对账单。"), status: "needed" },
    ],
    passkeys: [
      { id: "pk_mac", name: "MacBook Pro", createdAt: ago(45, 10, 18), lastUsedAt: ago(0, 9, 30) },
      { id: "pk_phone", name: "iPhone 16", createdAt: ago(120, 9, 2), lastUsedAt: ago(3, 8, 12) },
    ],
    twoStep: { app: true, sms: false, phone: "+852 •••• 4471" },
    sessions: [
      { id: "s_this", device: T("Chrome on macOS", "macOS 上的 Chrome"), location: T("Hong Kong", "中国香港"), lastActiveAt: new Date().toISOString(), current: true },
      { id: "s_phone", device: T("Vectant on iPhone", "iPhone 上的 Vectant"), location: T("Hong Kong", "中国香港"), lastActiveAt: ago(0, 7, 48), current: false },
      { id: "s_win", device: T("Edge on Windows", "Windows 上的 Edge"), location: T("Singapore", "新加坡"), lastActiveAt: ago(4, 16, 20), current: false },
    ],
    walletBackups: { w_eth: ago(200, 11, 5) },
    notifications: seedPrefs(),
    preferences: { reportingCurrency: "USD", timeZone: "Asia/Hong_Kong" },
  };
}

export const settingsStore = createStore("settings", seed);
export const settings = () => settingsStore.get();
