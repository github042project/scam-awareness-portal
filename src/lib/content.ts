/**
 * All course copy lives here so the security team can edit wording without
 * touching components. Domains used in examples are deliberately fake.
 */
import { brand } from "@/config/brand";

const C = brand.companyName;

/* ------------------------------------------------------------------ */
/*  Mock emails (used by Email Anatomy + Spot the Red Flags)          */
/* ------------------------------------------------------------------ */

export type Seg = { text: string; flag?: string };
export type Flag = { title: string; explain: string };
export type MockEmail = {
  fromName: Seg;
  fromAddress: Seg;
  to: string;
  date: string;
  subject: Seg[];
  greeting: Seg;
  body: Seg[][]; // paragraphs → segments
  cta?: { label: string; shownUrl: string; realUrl: string; flag?: string } | null;
  attachment?: Seg | null;
  signature: Seg[];
  flags: Record<string, Flag>;
};

/** Email Anatomy — the "lure" employees just fell for, annotated. */
export const anatomyEmail: MockEmail = {
  fromName: { text: `${C} KYC Team` },
  fromAddress: { text: "kyc-update@airteI-verify.in", flag: "sender" },
  to: "you@company.example",
  date: "Today, 09:31",
  subject: [{ text: "URGENT: Your account will be BLOCKED in 24 hours", flag: "urgency" }],
  greeting: { text: "Dear Valued Customer,", flag: "generic" },
  body: [
    [
      { text: "Our records show your KYC details are incomplete. " },
      { text: "As per new TRAI guidelines, unverified numbers will be permanently deactivated today.", flag: "threat" },
    ],
    [
      { text: "To avoid disconnection, verify now and " },
      { text: "confirm your OTP and Aadhaar number on the secure page below.", flag: "data" },
    ],
  ],
  cta: { label: "Verify KYC Now", shownUrl: `https://www.${C.toLowerCase()}.in/kyc`, realUrl: "http://kyc-airtel.verify-now.top/login", flag: "link" },
  signature: [{ text: `Regards,\n${C} Customer Support\n` }, { text: "This is an auto-generated mail, do not reply.", flag: "noreply" }],
  flags: {
    sender: {
      title: "Look-alike sender domain",
      explain: "\"airteI-verify.in\" uses a capital I instead of a lowercase l, and it isn't the real company domain. Always read the address, not just the display name.",
    },
    urgency: {
      title: "Manufactured urgency",
      explain: "CAPS, deadlines and threats are designed to rush you past careful thinking. Real teams rarely give you 24 hours or else.",
    },
    generic: {
      title: "Generic greeting",
      explain: "\"Dear Valued Customer\" — a sender who really knows you would usually use your name.",
    },
    threat: {
      title: "Threat + borrowed authority",
      explain: "Name-dropping a regulator (TRAI, RBI, DoT) plus a scary consequence is a classic pressure combo.",
    },
    data: {
      title: "Asks for OTP / ID numbers",
      explain: "No genuine team will ever ask for an OTP, password, PIN or full Aadhaar by email. This alone means: stop.",
    },
    link: {
      title: "Link text ≠ real destination",
      explain: "The button says one address but points somewhere else (verify-now.top). Hover (or long-press on mobile) to preview the real URL before clicking.",
    },
    noreply: {
      title: "No way to verify",
      explain: "\"Do not reply\" removes your chance to question it. Verify through a channel you already trust instead.",
    },
  },
};

/** Spot the Red Flags — a different email; every segment is tappable. */
export const spotEmail: MockEmail = {
  fromName: { text: "HR Payroll Desk" },
  fromAddress: { text: "payroll@company-hrportal.co", flag: "sender" },
  to: "you@company.example",
  date: "Fri, 17:52",
  subject: [{ text: "Salary revision letter – " }, { text: "action required before 6 PM", flag: "urgency" }],
  greeting: { text: "Hi Team," },
  body: [
    [
      { text: "Congratulations! Your revised salary for next quarter has been approved. " },
      { text: "Please review the attached letter." },
    ],
    [
      { text: "To view it you must " },
      { text: "enable macros / editing when the file opens", flag: "macro" },
      { text: ". " },
      { text: "Login with your network password to unlock the document.", flag: "creds" },
    ],
    [{ text: "Thanks for your continued contribution." }],
  ],
  attachment: { text: "Salary_Revision_2026.pdf.exe", flag: "attachment" },
  cta: { label: "Open HR portal", shownUrl: "hr.company.example", realUrl: "http://bit.ly/3hrRev", flag: "link" },
  signature: [{ text: "HR Payroll Desk\n" }, { text: "Sent from my iPhone", flag: "signature" }],
  flags: {
    sender: { title: "External look-alike domain", explain: "Internal HR mail comes from the company domain, not \"company-hrportal.co\"." },
    urgency: { title: "Deadline pressure", explain: "A Friday-evening deadline is chosen so you act before anyone can double-check." },
    macro: { title: "\"Enable macros\"", explain: "Enabling macros or editing on an unexpected file is how malware gets in. Legit documents almost never need this." },
    creds: { title: "Password request", explain: "Never type your password to 'unlock' an attachment. That's credential harvesting." },
    attachment: { title: "Double file extension", explain: "\".pdf.exe\" is a program pretending to be a PDF. Running it could install malware." },
    link: { title: "Shortened, mismatched link", explain: "A bit.ly link hides the real destination — and doesn't match the text shown." },
    signature: { title: "Inconsistent signature", explain: "A 'payroll desk' sending from a personal phone doesn't add up. Small inconsistencies matter." },
  },
};

/* ------------------------------------------------------------------ */
/*  Lessons                                                           */
/* ------------------------------------------------------------------ */

export type Block =
  | { type: "p"; text: string }
  | { type: "h"; text: string }
  | { type: "list"; items: string[] }
  | { type: "steps"; items: { title: string; text: string }[] }
  | { type: "callout"; tone: "tip" | "warn"; title: string; text: string };

export type Lesson = { slug: string; title: string; minutes: number; emoji: string; blocks: Block[] };

export const lessons: Lesson[] = [
  {
    slug: "what-is-phishing",
    title: "What phishing is",
    minutes: 2,
    emoji: "🎣",
    blocks: [
      { type: "p", text: "Phishing is when someone pretends to be a trusted person or organisation to trick you into clicking a link, opening a file, sharing information or sending money." },
      { type: "p", text: "It arrives by email, but also by SMS (smishing), phone calls (vishing), WhatsApp and even QR codes (quishing)." },
      { type: "h", text: "Why it works" },
      { type: "list", items: ["It looks familiar — logos and names are easy to copy.", "It creates emotion: fear, urgency, curiosity or excitement.", "It catches us busy, tired or on a phone screen where details are hidden."] },
      { type: "callout", tone: "tip", title: "Good news", text: "You don't need to be technical to beat phishing. You need one habit: pause and verify." },
    ],
  },
  {
    slug: "six-red-flags",
    title: "The 6 red flags",
    minutes: 3,
    emoji: "🚩",
    blocks: [
      { type: "p", text: "Almost every phishing message shows at least one of these. Learn them once, spot them forever." },
      {
        type: "steps",
        items: [
          { title: "Odd sender", text: "Look-alike domains (rn vs m, I vs l), free webmail, or a display name that doesn't match the address." },
          { title: "Urgency or threat", text: "\"Within 24 hours\", \"account blocked\", \"final notice\"." },
          { title: "Too good to be true", text: "Prizes, refunds, surprise bonuses, free recharges." },
          { title: "Requests for secrets", text: "OTP, password, PIN, card or Aadhaar numbers — never shared by email, SMS or phone." },
          { title: "Mismatched links", text: "The text says one thing; hovering reveals another. Shorteners hide the destination." },
          { title: "Unexpected attachments", text: "Especially .zip, .exe, .html, or Office files that ask to enable macros." },
        ],
      },
    ],
  },
  {
    slug: "check-before-you-click",
    title: "Check before you click",
    minutes: 2,
    emoji: "🔍",
    blocks: [
      { type: "p", text: "A 10-second check is all it takes." },
      {
        type: "steps",
        items: [
          { title: "Hover / long-press", text: "Preview the link. Read the domain from right to left: in login.airtel.in.evil.top the real domain is evil.top." },
          { title: "Expand the sender", text: "Tap the sender name to reveal the full address." },
          { title: "Go direct", text: "Instead of clicking, type the known website yourself or use the official app." },
          { title: "Verify out-of-band", text: "Call the person on a number you already have — not one from the message." },
        ],
      },
      { type: "callout", tone: "warn", title: "Padlock ≠ safe", text: "HTTPS only means the connection is encrypted. Phishing sites have padlocks too." },
    ],
  },
  {
    slug: "telecom-scams",
    title: "Telecom scams to know",
    minutes: 3,
    emoji: "📱",
    blocks: [
      { type: "p", text: `As a telecom company, ${C} customers — and employees — are prime targets. These are the big three:` },
      { type: "h", text: "Fake KYC update" },
      { type: "p", text: "\"Your SIM will be blocked today, update KYC\" with a link or a number to call. The goal: OTPs, remote-access apps, or card details. Real KYC is done in-store or in the official app." },
      { type: "h", text: "SIM swap" },
      { type: "p", text: "A fraudster convinces someone to issue a new SIM for your number, then receives your OTPs. Warning signs: sudden 'No service', calls asking you to confirm a SIM upgrade or to SMS a code." },
      { type: "h", text: "Recharge & cashback fraud" },
      { type: "p", text: "\"Free 3-month recharge\", \"cashback pending\" — links that harvest UPI PINs or install malicious apps. UPI PINs are only ever needed to SEND money, never to receive." },
      { type: "callout", tone: "tip", title: "Helping a customer?", text: "If a customer reports one of these, follow the fraud-escalation process and never ask them to read out an OTP." },
    ],
  },
  {
    slug: "if-you-clicked",
    title: "What to do if you clicked",
    minutes: 2,
    emoji: "🧯",
    blocks: [
      { type: "p", text: "It happens to everyone — including security folks. Speed matters far more than blame." },
      {
        type: "steps",
        items: [
          { title: "Don't enter anything else", text: "Close the page. If you typed a password, change it right away from a known-good device." },
          { title: "Disconnect if a file ran", text: "If you opened an attachment, disconnect from Wi-Fi/LAN and leave the device on for IT." },
          { title: "Report immediately", text: "Tell the security team what you clicked and when. Early reports protect your colleagues too." },
          { title: "Watch your accounts", text: "Look out for unexpected MFA prompts, password-reset mails or SIM issues." },
        ],
      },
      { type: "callout", tone: "tip", title: "No blame, ever", text: "Reporting quickly is always the right move. Nobody gets in trouble for raising a hand." },
    ],
  },
  {
    slug: "how-to-report",
    title: "How to report",
    minutes: 1,
    emoji: "📣",
    blocks: [
      { type: "steps", items: [
        { title: `Use the "${brand.reportButtonName}" button`, text: "In Outlook / Gmail, select the message and click the report button. It sends the full message (with headers) to the security team." },
        { title: "No button?", text: `Forward it as an attachment to ${brand.reportEmail}.` },
        { title: "SMS or call?", text: "Take a screenshot (number + message) and send it to the same address. Customers can report to 1909 / the Sanchar Saathi portal." },
        { title: "Then delete it", text: "Once reported, delete the message so you don't click it by accident later." },
      ] },
      { type: "callout", tone: "tip", title: "Every report counts", text: "One report can stop a whole campaign before it reaches thousands of inboxes." },
    ],
  },
];

/* ------------------------------------------------------------------ */
/*  Quiz pool                                                         */
/* ------------------------------------------------------------------ */

export type QuizQ = { id: string; q: string; options: string[]; answer: number; explain: string };

export const quizPool: QuizQ[] = [
  { id: "q1", q: "An email asks you to 'confirm the OTP we just sent' to keep your account active. What should you do?", options: ["Reply with the OTP", "Click the link and enter it there", "Never share it — report the email", "Call the number in the email"], answer: 2, explain: "OTPs are never requested by email, SMS or calls. Sharing one hands over your account." },
  { id: "q2", q: "Which sender address is most suspicious?", options: ["alerts@bank.example", "support@rnicrosoft-help.com", "noreply@company.example", "it-helpdesk@company.example"], answer: 1, explain: "\"rnicrosoft\" uses 'r'+'n' to imitate 'm' — a classic look-alike domain." },
  { id: "q3", q: "You hover over a button labelled 'company.example/login' and see 'http://login-company.top'. This means…", options: ["It's fine, the button text is correct", "The link goes somewhere different — don't click", "The site is just slow", "It's a security upgrade"], answer: 1, explain: "When the real destination differs from the text shown, treat it as phishing." },
  { id: "q4", q: "A site shows a padlock (HTTPS). Is it safe to enter your password?", options: ["Yes, the padlock guarantees it", "Not necessarily — check the domain", "Only on mobile", "Only if it loads fast"], answer: 1, explain: "HTTPS only means the connection is encrypted. Phishing sites routinely have padlocks." },
  { id: "q5", q: "You clicked a phishing link and typed your password. First step?", options: ["Wait and see", "Change the password and report it immediately", "Delete the email and forget it", "Restart your laptop"], answer: 1, explain: "Change the password from a trusted device and report fast — speed limits the damage." },
  { id: "q6", q: "Which attachment name is the biggest red flag?", options: ["Q3_report.pdf", "Invoice_4471.pdf.exe", "Team_photo.jpg", "Minutes.docx"], answer: 1, explain: "A double extension (.pdf.exe) disguises a program as a document." },
  { id: "q7", q: "A customer says they got an SMS: 'SIM will be blocked, update KYC at this link'. This is likely…", options: ["A genuine notice", "A fake-KYC scam", "A network error", "A recharge offer"], answer: 1, explain: "Fake-KYC is one of the most common telecom scams. Real KYC isn't done via SMS links." },
  { id: "q8", q: "What is a SIM-swap attack?", options: ["Upgrading to 5G", "A fraudster getting a new SIM for your number to receive your OTPs", "Swapping SIMs with a colleague", "Roaming abroad"], answer: 1, explain: "With your number on their SIM, attackers receive your OTPs and can take over accounts." },
  { id: "q9", q: "Your 'CEO' emails asking you to urgently buy gift cards and keep it confidential. You…", options: ["Buy them quickly", "Verify via a known phone number / separate channel", "Reply asking for more detail", "Forward to friends"], answer: 1, explain: "Urgency + secrecy + unusual payment = classic CEO fraud. Verify through a channel you already trust." },
  { id: "q10", q: "To RECEIVE money on UPI you need to…", options: ["Enter your UPI PIN", "Do nothing — PIN is only for sending", "Share your OTP", "Scan a QR and enter PIN"], answer: 1, explain: "A UPI PIN is only ever needed to send money. Requests to 'enter PIN to receive' are scams." },
  { id: "q11", q: "The best way to report a phishing email at work is…", options: ["Reply to the sender", `Use the ${brand.reportButtonName} button / forward to security`, "Ignore it", "Post it on social media"], answer: 1, explain: "Reporting gives the security team the headers they need to block the campaign for everyone." },
  { id: "q12", q: "Which greeting is a mild red flag on an 'account' email?", options: ["Hi Priya,", "Dear Valued Customer,", "Hello Rohan Sharma,", "Hi team (from your manager)"], answer: 1, explain: "Generic greetings suggest a mass-mailed message from someone who doesn't know you." },
  { id: "q13", q: "An unexpected file asks you to 'Enable Content' to view it. You should…", options: ["Enable it", "Close it and report", "Forward it to a colleague to try", "Print it"], answer: 1, explain: "Enabling macros on unexpected files is a common way to install malware." },
  { id: "q14", q: "In 'secure.company.example.login-check.top', the real domain is…", options: ["company.example", "secure.company.example", "login-check.top", "secure"], answer: 2, explain: "Read domains right-to-left: the part just before the final dot-suffix (login-check.top) is the owner." },
  { id: "q15", q: "A QR code poster in the lobby says 'Scan for free Wi-Fi, login with your work account'. Best move?", options: ["Scan and log in", "Check with IT/facilities first", "Share it with the team", "Scan but use a fake password"], answer: 1, explain: "QR phishing ('quishing') hides the URL. Verify unusual requests with the owning team." },
  { id: "q16", q: "You reported an email that turned out to be legit. That was…", options: ["A waste of time", "Still the right call — better safe than sorry", "Against policy", "Something to hide"], answer: 1, explain: "Security teams would much rather check a false alarm than miss a real attack." },
];

/* ------------------------------------------------------------------ */
/*  Game: Phish or Legit?                                             */
/* ------------------------------------------------------------------ */

export type PhishCard = { id: string; fromName: string; from: string; subject: string; preview: string; phish: boolean; why: string };

export const phishCards: PhishCard[] = [
  { id: "c1", fromName: `${C} Thanks`, from: "rewards@airtel-thanks-gift.xyz", subject: "🎉 You won a free 1-year recharge!", preview: "Claim within 2 hours. Enter your UPI PIN to receive the reward…", phish: true, why: "Odd domain, prize bait, and a UPI PIN 'to receive' — triple red flag." },
  { id: "c2", fromName: "IT Service Desk", from: "servicedesk@company.example", subject: "Scheduled maintenance this Saturday", preview: "VPN will be unavailable 01:00–03:00. No action needed from you.", phish: false, why: "Internal domain, informative, asks for nothing." },
  { id: "c3", fromName: "HR Team", from: "hr-team@company-benefits.co", subject: "Update bank details for bonus payout", preview: "Bonus will be withheld unless you update bank details at the link below today.", phish: true, why: "External look-alike domain + money + deadline." },
  { id: "c4", fromName: "Calendar", from: "calendar-noreply@company.example", subject: "Invitation: Weekly sync @ Mon 10:00", preview: "Organizer: your manager. Room 4B / Teams link inside.", phish: false, why: "Expected, internal and routine." },
  { id: "c5", fromName: "Microsoft 365", from: "no-reply@rnicrosoftonline-security.com", subject: "Password expires today", preview: "Keep your current password: click here and sign in to confirm.", phish: true, why: "\"rnicrosoft\" look-alike and 'keep your password' bait." },
  { id: "c6", fromName: "Payroll", from: "payroll@company.example", subject: "Your payslip for November is available", preview: "Log in to the HR portal as usual to download it. We will never ask for your password by email.", phish: false, why: "Internal sender, no link pressure, tells you to go direct." },
  { id: "c7", fromName: "Courier Express", from: "delivery@track-parcel-in.info", subject: "Parcel on hold – pay ₹25 redelivery fee", preview: "Your package couldn't be delivered. Pay a small fee to reschedule.", phish: true, why: "Tiny fee scams harvest card details. Unknown domain." },
  { id: "c8", fromName: "CEO Office", from: "ceo.office.private@gmail.com", subject: "Quick favour — confidential", preview: "Are you at your desk? Need you to buy gift cards for a client. Don't tell anyone yet.", phish: true, why: "Free webmail, secrecy, gift cards — classic CEO fraud." },
  { id: "c9", fromName: "Learning Team", from: "learning@company.example", subject: "Reminder: POSH training due next month", preview: "Find it in the learning portal under 'My courses'.", phish: false, why: "Internal, no link pressure, tells you where to go yourself." },
  { id: "c10", fromName: "SharePoint", from: "share@docs-sharepoint-files.net", subject: "Finance_Q4_Final.xlsx shared with you", preview: "Sign in with your corporate password to view the document.", phish: true, why: "External domain asking for corporate credentials." },
  { id: "c11", fromName: "Security Team", from: "security@company.example", subject: "Thanks for reporting that suspicious email!", preview: "Your report helped us block a campaign. Keep it up.", phish: false, why: "Internal, appreciative, no request." },
  { id: "c13", fromName: "Facilities", from: "facilities@company.example", subject: "Lift B under maintenance on Tuesday", preview: "Please use Lift A or the stairs between 2 and 4 PM. Thanks for your patience.", phish: false, why: "Internal, routine, no links or requests." },
  { id: "c14", fromName: "Your Manager", from: "manager.name@company.example", subject: "Notes from today's review", preview: "Attaching the slides we discussed — let me know if I missed anything.", phish: false, why: "Expected follow-up from a known internal sender. (Still: if an attachment surprises you, ask.)" },
  { id: "c12", fromName: `${C} KYC`, from: "kyc@airteI-verify.in", subject: "SIM blocked in 24 hrs – update KYC", preview: "Call 98xxxxxx21 and share the OTP to complete re-verification.", phish: true, why: "Look-alike domain (capital I), OTP request, threat." },
];

/** Shuffle helper used by games and quiz. */
export function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ------------------------------------------------------------------ */
/*  Everything editable from Admin → Content editor                   */
/* ------------------------------------------------------------------ */

export type GameInfo = { title: string; blurb: string };

export type CourseContent = {
  org: { companyName: string; securityTeam: string; reportEmail: string; reportButtonName: string };
  welcome: {
    badge: string;
    headline: string;
    /** Part of the headline drawn in brand red (must appear in the headline) */
    highlight: string;
    intro: string;
    body: string;
    bullets: string[];
    cta: string;
    privacyNote: string;
  };
  anatomy: { title: string; intro: string };
  video: { title: string; intro: string; src: string; poster: string; takeawaysTitle: string; takeaways: string[] };
  lessonsPage: { title: string; intro: string };
  gamesPage: { title: string; intro: string; phishOrLegit: GameInfo; spotTheFlags: GameInfo };
  quizPage: { title: string; intro: string; passMark: number; quizLength: number };
  certificate: { title: string; intro: string; courseName: string };
  footer: string;
  anatomyEmail: MockEmail;
  spotEmail: MockEmail;
  lessons: Lesson[];
  quizPool: QuizQ[];
  phishCards: PhishCard[];
};

export const defaultContent: CourseContent = {
  org: {
    companyName: brand.companyName,
    securityTeam: brand.securityTeam,
    reportEmail: brand.reportEmail,
    reportButtonName: brand.reportButtonName,
  },
  welcome: {
    badge: "Security awareness exercise",
    headline: `Relax — this was a security test by ${C}.`,
    highlight: "security test",
    intro: `Oops, you got hooked! Don't worry — that email was a safe simulation from ${brand.securityTeam}. Nothing bad happened, nothing was collected, and you're not in trouble.`,
    body: "Real attackers send emails just like this every day. Take ~12 minutes to learn the tricks so the next one bounces right off you.",
    bullets: ["See the red flags you missed", "Watch a 5-minute explainer", "Play two quick games", "Pass a 10-question quiz & get a certificate"],
    cta: "Start the course",
    privacyNote: "This site will never ask for your password, OTP, card number or any personal details.",
  },
  anatomy: {
    title: "Here's the email that hooked you",
    intro: "Looks convincing, right? It's packed with red flags. Tap each numbered hotspot to see what gave it away.",
  },
  video: {
    title: brand.course.videoTitle,
    intro: "Grab a chai and watch to the end. You can rewind any time, but skipping ahead is locked — and it pauses if you switch tabs.",
    src: brand.course.videoSrc,
    poster: brand.course.videoPoster ?? "",
    takeawaysTitle: "Key takeaways",
    takeaways: [
      "Attackers copy logos and names — always check the real sender address.",
      "Urgency and threats are designed to make you rush.",
      "Hover or long-press links to preview where they really go.",
      "Nobody legitimate asks for OTPs or passwords by email.",
      "Clicked something? Report it fast — no blame.",
    ],
  },
  lessonsPage: { title: "Bite-size lessons", intro: "Six short reads. Mark each one complete as you go." },
  gamesPage: {
    title: "Games zone",
    intro: "Practice makes phish-proof. Play both — replay as often as you like.",
    phishOrLegit: { title: "Phish or Legit?", blurb: "Swipe through inbox cards against the clock." },
    spotTheFlags: { title: "Spot the Red Flags", blurb: "Tap every suspicious detail in a fake email." },
  },
  quizPage: {
    title: "Final quiz",
    intro: "Answer a few questions to show what you've learned.",
    passMark: brand.course.passMark,
    quizLength: brand.course.quizLength,
  },
  certificate: {
    title: "You're officially phish-proof",
    intro: "Add your name to personalise your certificate.",
    courseName: "Phishing Awareness course",
  },
  footer: `Authorised security-awareness exercise by ${brand.securityTeam}. This site never asks for passwords, OTPs or personal data.`,
  anatomyEmail,
  spotEmail,
  lessons,
  quizPool,
  phishCards,
};
