import { T, type Text } from "./store";

/**
 * Help centre content. In production this comes from the support team's CMS; these
 * articles are placeholder copy written to fit the design. Times and terms must be
 * replaced with the real ones before launch.
 */
export type HelpBlock = { kind: "p"; text: Text } | { kind: "h2"; text: Text } | { kind: "steps"; items: Text[] };

export interface HelpTopicRow {
  id: string;
  title: Text;
  scope: Text;
}

export interface HelpArticleRow {
  slug: string;
  topicId: string;
  title: Text;
  summary: Text;
  body: HelpBlock[];
  updatedAt: string;
}

export const HELP_TOPICS: HelpTopicRow[] = [
  { id: "verification", title: T("Getting verified", "企业认证"), scope: T("Documents, owners, review times", "文件、所有人与审核时间") },
  { id: "accounts", title: T("Accounts and wallets", "账户与钱包"), scope: T("Account details, deposits, statements", "账户信息、充值与对账单") },
  { id: "payments", title: T("Sending and converting", "付款与兑换"), scope: T("Fees, arrival times, approvals", "手续费、到账时间与审批") },
  { id: "cards", title: T("Cards", "卡片"), scope: T("Limits, freezing, declined payments", "限额、冻结与交易被拒") },
  { id: "earn-borrow", title: T("Earn and borrow", "理财与借贷"), scope: T("Rates, risks, collateral health", "利率、风险与抵押健康度") },
  { id: "trading", title: T("Trading", "交易"), scope: T("Orders, margin, market hours", "订单、保证金与交易时间") },
  { id: "team-security", title: T("Team and security", "团队与安全"), scope: T("Roles, passkeys, sign-in problems", "角色、通行密钥与登录问题") },
];

const p = (en: string, zh: string): HelpBlock => ({ kind: "p", text: T(en, zh) });
const h2 = (en: string, zh: string): HelpBlock => ({ kind: "h2", text: T(en, zh) });
const steps = (...items: [string, string][]): HelpBlock => ({ kind: "steps", items: items.map(([en, zh]) => T(en, zh)) });
const updated = "2026-11-28T09:00:00Z";

export const HELP_ARTICLES: HelpArticleRow[] = [
  /* ---------------------------------------------------------------- verification */
  {
    slug: "verification-documents",
    topicId: "verification",
    title: T("Which documents do we need?", "需要提供哪些文件？"),
    summary: T(
      "We need your company registration, proof of address, and an ID for every owner with 25% or more and every director.",
      "我们需要贵公司的注册文件、地址证明，以及持股 25% 及以上的每位所有人和每位董事的身份证件。",
    ),
    body: [
      p("Verification is how we confirm who owns and runs your business. You only do it once, and we tell you exactly what is missing if anything is.", "认证用于确认贵公司的所有人与管理者。只需完成一次，如有缺失，我们会明确告知所缺内容。"),
      h2("For the business", "企业文件"),
      steps(["Certificate of incorporation or business registration", "公司注册证书或商业登记证"], ["Proof of address dated in the last 3 months", "近 3 个月内的地址证明"], ["Ownership structure, if owners hold shares through another company", "如所有人通过其他公司持股，需提供股权结构"]),
      h2("For each person", "个人文件"),
      p("Every owner with 25% or more and every director uploads a passport or national ID and takes a short selfie video. They can do this from their own phone with the link we send them.", "持股 25% 及以上的每位所有人和每位董事需上传护照或身份证，并录制简短的自拍视频。他们可通过我们发送的链接在自己的手机上完成。"),
    ],
    updatedAt: updated,
  },
  {
    slug: "verification-time",
    topicId: "verification",
    title: T("How long does business verification take?", "企业认证需要多长时间？"),
    summary: T(
      "Most reviews finish within a few business days once every document is in. If something is missing, we list exactly what on your verification page and email you.",
      "资料齐全后，大多数审核会在数个工作日内完成。如有缺失，我们会在认证页面逐项列出并发送邮件通知。",
    ),
    body: [
      p("The clock starts when the last document is uploaded. You can use the app in preview while we review, but money can't move until verification is complete.", "最后一份文件上传后开始计时。审核期间您可以以预览模式使用应用，但在认证完成前无法转移资金。"),
      p("If we need something else, the verification page shows exactly what and why, and we email the person who started the application.", "如需补充资料，认证页面会明确说明所需内容及原因，并发送邮件给提交申请的人。"),
    ],
    updatedAt: updated,
  },
  /* ---------------------------------------------------------------- accounts */
  {
    slug: "account-details",
    topicId: "accounts",
    title: T("Find your account details to get paid", "查看收款账户信息"),
    summary: T("Each cash account has its own named details. Open the account and choose Receive to copy or share them.", "每个现金账户都有以贵公司命名的独立账户信息。打开账户并选择“收款”即可复制或分享。"),
    body: [
      p("Your account details are in your business's name, so customers and partners see who they are paying.", "账户信息以贵公司名义开立，客户和合作伙伴可以清楚看到收款方。"),
      steps(["Open Accounts and choose the account", "打开“账户”并选择相应账户"], ["Choose Receive", "选择“收款”"], ["Copy each detail, or share them all as a PDF", "逐项复制，或以 PDF 形式整体分享"]),
      p("Each account lists the payment networks it accepts, such as local transfers or SWIFT, with the details for each.", "每个账户会列出支持的支付网络（例如本地转账或 SWIFT），并分别显示对应信息。"),
    ],
    updatedAt: updated,
  },
  {
    slug: "deposit-crypto",
    topicId: "accounts",
    title: T("Deposit crypto to a wallet", "向钱包充值加密资产"),
    summary: T("Open the wallet, choose Receive, and send only on the network shown. Assets sent on another network can be lost.", "打开钱包并选择“收款”，仅使用页面所示网络发送。通过其他网络发送的资产可能会丢失。"),
    body: [
      p("Each wallet has one address per network. The address and QR code are on the Receive screen.", "每个钱包在每个网络上都有一个地址，可在“收款”页面查看地址和二维码。"),
      p("Check the network before sending. Crypto sent on the wrong network, or to the wrong address, can't be recovered.", "发送前请核对网络。通过错误网络或向错误地址发送的加密资产无法找回。"),
    ],
    updatedAt: updated,
  },
  {
    slug: "statements",
    topicId: "accounts",
    title: T("Download statements", "下载对账单"),
    summary: T("Monthly statements for each account are in the account's page under Statements, as PDF or CSV.", "每个账户的月度对账单可在账户页面的“对账单”中下载，支持 PDF 或 CSV。"),
    body: [p("Statements are ready on the first business day of each month. For a custom date range, export from Payments, Activity instead.", "每月第一个工作日生成对账单。如需自定义日期范围，请在“付款 › 动态”中导出。")],
    updatedAt: updated,
  },
  /* ---------------------------------------------------------------- payments */
  {
    slug: "convert-rules",
    topicId: "payments",
    title: T("What can I convert, and into what?", "我可以兑换哪些资产？"),
    summary: T(
      "You can convert between any of your cash accounts, and between cash and stablecoins such as USDC, in both directions. Crypto converts to other crypto. To move ETH or APT into a cash account, convert it to USDC first, then to cash.",
      "您可以在任意现金账户之间兑换，也可以在现金与 USDC 等稳定币之间双向兑换。加密资产之间可以互相兑换。如需将 ETH 或 APT 转入现金账户，请先兑换为 USDC，再兑换为现金。",
    ),
    body: [
      p("Converting happens between your own balances and never leaves Vectant, so it needs no approval.", "兑换在您自己的余额之间进行，不会离开 Vectant，因此无需审批。"),
      steps(["Cash to cash, in any of your currencies", "现金与现金：任意币种之间"], ["Cash to USDC, and USDC to cash", "现金兑换为 USDC，USDC 兑换为现金"], ["Crypto to crypto, for example USDC to ETH", "加密资产之间，例如 USDC 兑换为 ETH"]),
      p("ETH and APT prices move while you review. The quote shows how long the price is held.", "ETH 和 APT 的价格在您核对时可能变动，报价会显示价格锁定的时长。"),
    ],
    updatedAt: updated,
  },
  {
    slug: "approvals",
    topicId: "payments",
    title: T("Why does my payment need approval?", "为什么我的付款需要审批？"),
    summary: T(
      "Your company sets approval rules in Team. A typical rule is that payments above a set amount need a second person from Finance. The review step always tells you who can approve, and they are notified straight away.",
      "贵公司在“团队”中设置审批规则。常见规则是超过一定金额的付款需财务团队的第二人批准。核对步骤会说明谁可以批准，系统会立即通知他们。",
    ),
    body: [
      p("Approval rules protect the business from mistakes and fraud. Owners and Admins set them in Team, Policies.", "审批规则可保护企业免受错误和欺诈。所有者和管理员可在“团队 › 规则”中设置。"),
      p("While a payment waits, no money leaves the account. You can follow it in Payments, Approvals, and cancel it until it is approved.", "付款等待审批期间，资金不会从账户扣除。您可在“付款 › 审批”中跟进，并在批准前随时取消。"),
    ],
    updatedAt: updated,
  },
  {
    slug: "cancel-payment",
    topicId: "payments",
    title: T("Can I cancel or reverse a payment?", "付款可以取消或撤回吗？"),
    summary: T(
      "You can cancel a payment while it is waiting for approval or scheduled. Once a bank payment is sent, ask us to recall it and we will try, but the recipient's bank decides. Crypto sent to an outside address can't be reversed.",
      "等待审批或已排期的付款可以取消。银行付款发出后，您可以申请撤回，我们会尽力处理，但最终由收款银行决定。发送到外部地址的加密资产无法撤回。",
    ),
    body: [
      steps(["Open the payment from Activity", "在“动态”中打开该付款"], ["Choose Cancel payment", "选择“取消付款”"], ["If it has already been sent, choose Get help and we will try to recall it", "如已发出，请选择“获取帮助”，我们会尝试撤回"]),
    ],
    updatedAt: updated,
  },
  {
    slug: "failed-payment",
    topicId: "payments",
    title: T("Why did my payment fail?", "付款为什么失败？"),
    summary: T("The payment's page says why it failed. Most often the recipient's bank rejected the details. No money leaves your account when a payment fails.", "付款详情页会说明失败原因，最常见的是收款银行拒收了账户信息。付款失败时，资金不会从您的账户扣除。"),
    body: [
      p("Check the recipient's details with them, update the recipient, then use Try again on the payment's page. Each failure has a support reference so we can find it quickly.", "请与收款方核对信息并更新收款人，然后在付款详情页点击“重试”。每次失败都有支持编号，方便我们快速查找。"),
    ],
    updatedAt: updated,
  },
  {
    slug: "fees-arrival",
    topicId: "payments",
    title: T("Fees and arrival times", "手续费与到账时间"),
    summary: T("Every quote shows the fee and when the money should arrive before you confirm. Moving money between your own accounts is free.", "每份报价都会在您确认前显示手续费和预计到账时间。在自己的账户之间转账免费。"),
    body: [
      p("Local payments usually arrive the same day. International payments usually take 1 to 2 business days. Crypto arrives once the network confirms it, usually within minutes.", "本地付款通常当天到账，国际付款通常需要 1 至 2 个工作日。加密资产在网络确认后到账，通常只需几分钟。"),
    ],
    updatedAt: updated,
  },
  /* ---------------------------------------------------------------- cards */
  {
    slug: "freeze-card",
    topicId: "cards",
    title: T("What happens when I freeze a card?", "冻结卡片后会怎样？"),
    summary: T(
      "New payments are declined straight away. Refunds still arrive. Nothing is cancelled, and you can unfreeze the card at any time with one tap.",
      "新的交易会立即被拒绝，退款仍可到账。卡片不会被注销，您可随时一键解冻。",
    ),
    body: [
      p("Freeze a card from its page in Cards. It takes effect immediately, so it is the quickest thing to do if a card is lost or you see a payment you don't recognise.", "在“卡片”中打开卡片页面即可冻结，立即生效。如卡片丢失或发现可疑交易，这是最快的处理方式。"),
      p("While a card is frozen, its details can't be shown.", "卡片冻结期间无法查看卡片信息。"),
    ],
    updatedAt: updated,
  },
  {
    slug: "card-limits",
    topicId: "cards",
    title: T("Change a card limit", "调整卡片限额"),
    summary: T("Open Cards, choose the card, then Edit under Limits. You need the Finance or Admin role. The new limit applies to the next payment.", "打开“卡片”，选择卡片，在“限额”下点击“编辑”。需要财务或管理员角色。新限额从下一笔交易起生效。"),
    body: [steps(["Open Cards and choose the card", "打开“卡片”并选择卡片"], ["Under Limits, choose Edit", "在“限额”下选择“编辑”"], ["Set the per-payment and monthly limits, then Save", "设置单笔和每月限额，然后保存"])],
    updatedAt: updated,
  },
  {
    slug: "card-funding",
    topicId: "cards",
    title: T("How are card payments funded?", "卡片消费从哪里扣款？"),
    summary: T(
      "Each card draws on the wallet balance chosen when it was issued. The amount is converted at the time of each payment, and you see the rate in the payment's detail.",
      "每张卡从发卡时选定的钱包余额中扣款，金额在每笔交易时兑换，您可以在交易详情中查看汇率。",
    ),
    body: [p("Cards are prepaid, so a payment is declined if the funding balance is too low. Top it up by moving money into the funding account.", "卡片为预付卡，如扣款余额不足，交易将被拒绝。将资金转入扣款账户即可充值。")],
    updatedAt: updated,
  },
  {
    slug: "card-declined",
    topicId: "cards",
    title: T("Why was a card payment declined?", "卡片交易为什么被拒？"),
    summary: T("The payment's detail shows the reason: most often a frozen card, a limit, or too little in the funding balance.", "交易详情会显示原因，最常见的是卡片已冻结、超出限额或扣款余额不足。"),
    body: [p("Fix the cause, such as unfreezing the card or raising a limit, and ask the cardholder to try again. Declined payments are never charged.", "解决相应问题（例如解冻卡片或提高限额）后，请持卡人重试。被拒交易不会扣款。")],
    updatedAt: updated,
  },
  /* ---------------------------------------------------------------- earn and borrow */
  {
    slug: "earn-risks",
    topicId: "earn-borrow",
    title: T("How earning works, and the risks", "理财收益如何产生及相关风险"),
    summary: T("Each product shows its current rate, how it earns, and when you can take your money out. Rates change, and returns are not guaranteed.", "每款产品都会显示当前利率、收益来源以及赎回时间。利率会变动，收益不作保证。"),
    body: [
      p("Products are provided by our partners. The product page names the partner and links to its terms.", "产品由合作伙伴提供，产品页面会注明合作伙伴并附上条款链接。"),
      p("Some products pay out instantly when you redeem; others take a few days. This is shown before you deposit.", "部分产品赎回即时到账，部分需要几天，存入前会提前说明。"),
    ],
    updatedAt: updated,
  },
  {
    slug: "loan-health",
    topicId: "earn-borrow",
    title: T("Loan health and loan-to-value", "贷款健康度与贷款价值比"),
    summary: T("Loan-to-value is what you owe divided by the value of your collateral. If it rises past the limit, part of the collateral may be sold to repay the loan.", "贷款价值比是欠款金额除以抵押品价值。如超过上限，部分抵押品可能会被出售以偿还贷款。"),
    body: [
      p("We notify you well before that point. To bring loan-to-value down, add collateral or repay part of the loan from the loan's page.", "在此之前我们会提前通知您。如需降低贷款价值比，可在贷款页面追加抵押品或部分还款。"),
    ],
    updatedAt: updated,
  },
  /* ---------------------------------------------------------------- trading */
  {
    slug: "market-hours",
    topicId: "trading",
    title: T("Market hours and closed markets", "交易时间与休市"),
    summary: T("Crypto trades around the clock. Stocks, bonds and commodities follow their exchange's hours, and orders placed while closed wait for the open.", "加密资产全天候交易。股票、债券和大宗商品按交易所时间交易，休市期间下单将在开市时执行。"),
    body: [p("Each market shows whether it is open and when it next opens or closes.", "每个市场都会显示当前是否开市以及下次开市或休市时间。")],
    updatedAt: updated,
  },
  {
    slug: "perps-margin",
    topicId: "trading",
    title: T("Perpetuals and margin", "永续合约与保证金"),
    summary: T("Perpetuals let you trade with leverage. Losses can exceed what you expect, and positions can be closed automatically if margin runs low.", "永续合约允许杠杆交易，损失可能超出预期，保证金不足时仓位可能被自动平仓。"),
    body: [p("Before your first perpetual trade we ask you to confirm you understand the risks. Your company can also turn perpetuals off entirely.", "首次交易永续合约前，我们会请您确认已了解相关风险。贵公司也可以完全关闭永续合约功能。")],
    updatedAt: updated,
  },
  /* ---------------------------------------------------------------- team and security */
  {
    slug: "roles",
    topicId: "team-security",
    title: T("Roles and what each can do", "角色及其权限"),
    summary: T("Owner, Admin, Finance, Cardholder, Trader and Viewer each see only what they need. Owners and Admins change roles in Team.", "所有者、管理员、财务、持卡人、交易员和查看者各自只看到所需内容。所有者和管理员可在“团队”中调整角色。"),
    body: [p("Things a role can't use are hidden rather than shown disabled, so each person sees a simpler app. The full matrix is in Team, Roles.", "角色无权使用的功能会被隐藏而非置灰，让每个人看到更简洁的界面。完整权限表见“团队 › 角色”。")],
    updatedAt: updated,
  },
  {
    slug: "passkeys",
    topicId: "team-security",
    title: T("Set up a passkey", "设置通行密钥"),
    summary: T("A passkey lets you sign in and confirm payments with your fingerprint, face or device PIN. Add one in Settings, Security.", "通行密钥可让您通过指纹、面容或设备 PIN 登录并确认付款。可在“设置 › 安全”中添加。"),
    body: [steps(["Open Settings, Security", "打开“设置 › 安全”"], ["Choose Add a passkey", "选择“添加通行密钥”"], ["Follow your device's prompt", "按照设备提示完成"])],
    updatedAt: updated,
  },
  {
    slug: "sign-in-problems",
    topicId: "team-security",
    title: T("Can't sign in", "无法登录"),
    summary: T("Try another sign-in method you have set up. If you've lost every method, an Owner or Admin can reset your access from Team.", "请尝试您已设置的其他登录方式。如所有方式均无法使用，所有者或管理员可在“团队”中重置您的访问权限。"),
    body: [p("For your security, Vectant support can't sign you in or reset your access over chat. We will never ask for your password or codes.", "为保障安全，Vectant 客服无法通过聊天为您登录或重置访问权限。我们绝不会索要您的密码或验证码。")],
    updatedAt: updated,
  },
];

/** The common questions on the help centre, in order. Answers are the articles' summaries. */
export const HELP_FAQ = ["convert-rules", "approvals", "cancel-payment", "freeze-card", "card-funding", "verification-time"];
