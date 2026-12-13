import { T, type Text } from "./store";

/**
 * Named virtual accounts offered at launch. Field labels follow each country's
 * local account format so the detail screens show what a payer actually needs.
 */
export type Region = "americas" | "europe" | "middle_east" | "asia_pacific" | "africa";

export interface ProductRow {
  currency: string;
  region: Region;
  jurisdiction: { code: string; name: Text };
  rails: { name: Text; fields: Text[] }[];
  /** Typical time to issue the account details. */
  eta: Text;
}

const holder = T("Account holder", "账户名称");
const accountNo = T("Account number", "账号");
const bankName = T("Bank", "银行");
const swift = T("SWIFT/BIC", "SWIFT/BIC");
const iban = T("IBAN", "IBAN");
const swiftRail = { name: T("SWIFT", "SWIFT 国际汇款"), fields: [holder, iban, swift, bankName] };
const oneDay = T("About 1 business day", "约 1 个工作日");
const threeDays = T("2–3 business days", "2–3 个工作日");

export const ACCOUNT_PRODUCTS: ProductRow[] = [
  {
    currency: "USD", region: "americas", jurisdiction: { code: "US", name: T("United States", "美国") }, eta: oneDay,
    rails: [
      { name: T("ACH and Fedwire", "ACH 与 Fedwire"), fields: [holder, T("Routing number", "路由号码"), accountNo, bankName] },
      { name: T("SWIFT", "SWIFT 国际汇款"), fields: [holder, accountNo, swift, bankName] },
    ],
  },
  {
    currency: "EUR", region: "europe", jurisdiction: { code: "EU", name: T("Lithuania", "立陶宛") }, eta: oneDay,
    rails: [{ name: T("SEPA", "SEPA"), fields: [holder, iban, swift] }, swiftRail],
  },
  {
    currency: "GBP", region: "europe", jurisdiction: { code: "GB", name: T("United Kingdom", "英国") }, eta: oneDay,
    rails: [{ name: T("Faster Payments and Bacs", "Faster Payments 与 Bacs"), fields: [holder, T("Sort code", "银行分行代码"), accountNo] }, swiftRail],
  },
  {
    currency: "AED", region: "middle_east", jurisdiction: { code: "AE", name: T("United Arab Emirates", "阿联酋") }, eta: threeDays,
    rails: [{ name: T("UAEFTS", "阿联酋本地转账"), fields: [holder, iban, bankName] }, swiftRail],
  },
  {
    currency: "HKD", region: "asia_pacific", jurisdiction: { code: "HK", name: T("Hong Kong", "中国香港") }, eta: oneDay,
    rails: [
      { name: T("FPS and CHATS", "转数快与 CHATS"), fields: [holder, T("Bank code", "银行代码"), accountNo, T("FPS ID", "转数快识别码")] },
      { name: T("SWIFT", "SWIFT 国际汇款"), fields: [holder, accountNo, swift, bankName] },
    ],
  },
  {
    currency: "SGD", region: "asia_pacific", jurisdiction: { code: "SG", name: T("Singapore", "新加坡") }, eta: oneDay,
    rails: [{ name: T("FAST and PayNow", "FAST 与 PayNow"), fields: [holder, T("Bank code", "银行代码"), accountNo, T("PayNow UEN", "PayNow UEN")] }],
  },
  {
    currency: "JPY", region: "asia_pacific", jurisdiction: { code: "JP", name: T("Japan", "日本") }, eta: threeDays,
    rails: [{ name: T("Zengin", "全银转账"), fields: [holder, bankName, T("Branch", "分行"), T("Account type", "账户类型"), accountNo] }],
  },
  {
    currency: "PHP", region: "asia_pacific", jurisdiction: { code: "PH", name: T("Philippines", "菲律宾") }, eta: threeDays,
    rails: [{ name: T("InstaPay and PESONet", "InstaPay 与 PESONet"), fields: [holder, bankName, accountNo] }],
  },
  {
    currency: "THB", region: "asia_pacific", jurisdiction: { code: "TH", name: T("Thailand", "泰国") }, eta: threeDays,
    rails: [{ name: T("PromptPay and local transfer", "PromptPay 与本地转账"), fields: [holder, bankName, accountNo, T("PromptPay ID", "PromptPay 识别码")] }],
  },
  {
    currency: "MYR", region: "asia_pacific", jurisdiction: { code: "MY", name: T("Malaysia", "马来西亚") }, eta: threeDays,
    rails: [{ name: T("DuitNow and IBG", "DuitNow 与 IBG"), fields: [holder, bankName, accountNo] }],
  },
  {
    currency: "IDR", region: "asia_pacific", jurisdiction: { code: "ID", name: T("Indonesia", "印度尼西亚") }, eta: threeDays,
    rails: [{ name: T("BI-FAST", "BI-FAST"), fields: [holder, bankName, T("Virtual account number", "虚拟账号")] }],
  },
  {
    currency: "VND", region: "asia_pacific", jurisdiction: { code: "VN", name: T("Vietnam", "越南") }, eta: threeDays,
    rails: [{ name: T("NAPAS 247", "NAPAS 247"), fields: [holder, bankName, accountNo] }],
  },
  {
    currency: "NGN", region: "africa", jurisdiction: { code: "NG", name: T("Nigeria", "尼日利亚") }, eta: oneDay,
    rails: [{ name: T("NIP", "NIP 即时转账"), fields: [holder, bankName, T("NUBAN", "NUBAN 账号")] }],
  },
  {
    currency: "KES", region: "africa", jurisdiction: { code: "KE", name: T("Kenya", "肯尼亚") }, eta: threeDays,
    rails: [
      { name: T("PesaLink and EFT", "PesaLink 与 EFT"), fields: [holder, bankName, accountNo] },
      { name: T("M-Pesa", "M-Pesa"), fields: [T("Paybill number", "Paybill 号码"), T("Account reference", "账户参考号")] },
    ],
  },
  {
    currency: "GHS", region: "africa", jurisdiction: { code: "GH", name: T("Ghana", "加纳") }, eta: threeDays,
    rails: [
      { name: T("GhIPSS", "GhIPSS 转账"), fields: [holder, bankName, accountNo] },
      { name: T("Mobile money", "移动钱包"), fields: [T("Merchant number", "商户号码"), T("Network", "网络")] },
    ],
  },
];

export const productFor = (currency: string) => ACCOUNT_PRODUCTS.find((p) => p.currency === currency);
