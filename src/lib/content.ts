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
  subject: [{ text: "URGENT: Your number will be BLOCKED in 24 hours", flag: "urgency" }],
  greeting: { text: "Dear Valued Customer,", flag: "generic" },
  body: [
    [
      { text: "Our records show your KYC details are incomplete. " },
      { text: "As per new TRAI guidelines, unverified numbers will be permanently deactivated today.", flag: "threat" },
    ],
    [
      { text: "To avoid disconnection, verify now and " },
      { text: "confirm the OTP sent to your phone and your Aadhaar number on the secure page below.", flag: "data" },
    ],
  ],
  cta: { label: "Verify KYC Now", shownUrl: `https://www.${C.toLowerCase()}.in/kyc`, realUrl: "http://kyc-airtel.verify-now.top/login", flag: "link" },
  signature: [{ text: `Regards,\n${C} Customer Support\n` }, { text: "This is an auto-generated mail, do not reply.", flag: "noreply" }],
  flags: {
    sender: {
      title: "Look-alike sender domain",
      explain: "\"airteI-verify.in\" uses a capital I in place of a lowercase l, and it is not the company's real domain. Always expand the sender and read the full address, not just the display name.",
    },
    urgency: {
      title: "Manufactured urgency",
      explain: "Capital letters, short deadlines and threats are meant to rush you past careful thinking. Genuine notices give you time and tell you how to check them yourself.",
    },
    generic: {
      title: "Generic greeting",
      explain: "\"Dear Valued Customer\" means the message went to thousands of people. A real account notice usually uses your name.",
    },
    threat: {
      title: "Borrowed authority",
      explain: "Scammers name regulators such as TRAI, DoT or RBI to sound official. TRAI does not disconnect individual numbers and does not contact customers about KYC.",
    },
    data: {
      title: "Asks for an OTP and Aadhaar",
      explain: "An OTP is a key to your account: whoever has it can act as you. No genuine company asks for an OTP, password, PIN or full Aadhaar by email, SMS or call. This alone means stop.",
    },
    link: {
      title: "Link text does not match the destination",
      explain: "The button shows one address but leads to verify-now.top. Hover over a link (or long-press on a phone) to see the real address before you click.",
    },
    noreply: {
      title: "No way to check",
      explain: "\"Do not reply\" stops you from questioning it. Check through a channel you already trust: the official app, the website you type yourself, or a store.",
    },
  },
};

/** Spot the Red Flags — a different email; every segment is tappable. */
export const spotEmail: MockEmail = {
  fromName: { text: "Northwind Infra Services – Accounts" },
  fromAddress: { text: "accounts@northwind-infra.co", flag: "sender" },
  to: "you@company.example",
  date: "Fri, 17:48",
  subject: [{ text: "Change of bank account – " }, { text: "please update before today's payment run", flag: "urgency" }],
  greeting: { text: "Dear Sir/Madam,", flag: "greeting" },
  body: [
    [
      { text: "Due to an internal audit, our company has moved to a new bank. " },
      { text: "Please update our remittance details and release invoice NW-4471 (₹8,64,000) to the new account today.", flag: "bank" },
    ],
    [
      { text: "The updated bank letter is attached. " },
      { text: "Our office phones are down this week, so please confirm by replying to this email only.", flag: "noverify" },
    ],
    [{ text: "We value our long partnership and look forward to your quick support." }],
  ],
  attachment: { text: "Updated_Bank_Details.html", flag: "attachment" },
  cta: { label: "View invoice", shownUrl: "portal.northwindinfra.com/invoices", realUrl: "http://northwind-docs.sharefile-login.top/auth", flag: "link" },
  signature: [{ text: "Rakesh M.\nAccounts Manager\n" }, { text: "Mob: +44 7xxx xxx219", flag: "signature" }],
  flags: {
    sender: { title: "Look-alike vendor domain", explain: "The vendor's real domain is northwindinfra.com. \"northwind-infra.co\" adds a hyphen and drops the .com, a common trick in invoice fraud." },
    urgency: { title: "Deadline on a Friday evening", explain: "A late-Friday deadline is chosen so you act before anyone can double-check, and before the weekend delays any recall of the money." },
    greeting: { title: "Impersonal greeting from a regular vendor", explain: "A vendor you work with every month knows your name. \"Dear Sir/Madam\" suggests the sender doesn't." },
    bank: { title: "Bank-detail change with a payment request", explain: "Changing bank details and asking for money in the same email is the core of business email compromise. Once paid, the money is usually moved out within hours." },
    noverify: { title: "Blocks you from checking", explain: "\"Phones are down, reply only to this email\" is designed to stop you from calling. Always confirm bank changes by calling the vendor on a number already in your records." },
    attachment: { title: "HTML attachment", explain: "A bank letter is normally a PDF. An .html attachment usually opens a fake sign-in page in your browser to steal your password." },
    link: { title: "Link leads to a different site", explain: "The text shows the vendor portal, but the link goes to sharefile-login.top, a fake sign-in page." },
    signature: { title: "Contact details that don't fit", explain: "An Indian vendor's accounts manager with only a foreign mobile number doesn't add up. Compare signatures with earlier genuine emails." },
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
    title: "How phishing works today",
    minutes: 3,
    emoji: "",
    blocks: [
      { type: "p", text: "Phishing is when someone pretends to be a person or organisation you trust, to get you to click a link, open a file, share a code or send money. It is the most common way attackers get into companies and into people's bank accounts." },
      { type: "h", text: "Where it reaches you" },
      { type: "list", items: [
        "Email: fake password alerts, invoices, HR letters and shared documents.",
        "SMS (smishing): KYC updates, electricity disconnection, traffic e-challans, parcel fees.",
        "Phone calls (vishing): fake bank officers, customer care, police, courier or telecom staff.",
        "WhatsApp and Telegram: job offers, investment tips, \"wrong number\" chats and files such as .apk apps.",
        "QR codes (quishing): posters, parking meters and emails that hide a link inside a code.",
        "Search results and ads: fake customer-care numbers placed at the top of search pages.",
      ] },
      { type: "h", text: "The attacker's playbook" },
      { type: "steps", items: [
        { title: "Research", text: "They collect your name, role, manager and email format from LinkedIn, the company website and old data leaks." },
        { title: "Hook", text: "They send a message that looks routine: a delivery, a bill, a login alert, a request from a senior." },
        { title: "Pressure", text: "They add fear, urgency, greed or authority so you act before you think." },
        { title: "Payoff", text: "You type a password, share an OTP, install an app or send money. That is all they need." },
      ] },
      { type: "callout", tone: "tip", title: "One habit beats them all", text: "Pause, then verify through a channel you already trust. You don't need to be technical to stop phishing." },
    ],
  },
  {
    slug: "six-red-flags",
    title: "The red flags",
    minutes: 3,
    emoji: "",
    blocks: [
      { type: "p", text: "Almost every scam message shows at least one of these signs. One flag is enough to stop and check." },
      { type: "steps", items: [
        { title: "Odd sender", text: "Look-alike domains (rn for m, I for l, an extra hyphen), free email accounts for \"official\" business, or a display name that doesn't match the address." },
        { title: "Urgency or threat", text: "\"Within 24 hours\", \"account blocked\", \"legal action\", \"final notice\"." },
        { title: "Too good to be true", text: "Prizes, refunds, cashback, lottery wins, easy part-time income." },
        { title: "Asks for secrets", text: "OTP, password, UPI PIN, CVV, card or Aadhaar numbers. Genuine organisations never ask for these." },
        { title: "Mismatched or hidden links", text: "The text says one site, the real link goes elsewhere. Short links and QR codes hide the destination." },
        { title: "Unexpected attachments", text: "Especially .zip, .html, .exe, .apk, or Office files that ask you to \"Enable content\"." },
        { title: "Out of character", text: "A senior asking for gift cards, a vendor changing bank details, a colleague writing at 2 a.m. in an unusual tone." },
        { title: "Moving you to another channel", text: "\"Message me on WhatsApp\", \"install this app so I can help\", \"don't tell anyone\"." },
      ] },
      { type: "callout", tone: "warn", title: "Good grammar is no longer a sign of safety", text: "Attackers now use AI to write perfect, personalised messages. Judge the request and the sender, not the spelling." },
    ],
  },
  {
    slug: "check-before-you-click",
    title: "Check before you click",
    minutes: 3,
    emoji: "",
    blocks: [
      { type: "p", text: "A ten-second check stops most attacks. Use it on every link, code and request that asks you to act." },
      { type: "steps", items: [
        { title: "Preview the link", text: "Hover with the mouse, or long-press on a phone, to see the real address before you click." },
        { title: "Read the domain from right to left", text: "The real owner is the part just before the ending. In login.airtel.in.secure-check.top, the owner is secure-check.top, not Airtel." },
        { title: "Expand the sender", text: "Tap or click the sender name to see the full email address." },
        { title: "Go direct", text: "Instead of clicking, open the official app or type the website address you know." },
        { title: "Verify on a second channel", text: "Call the person or company on a number you already have, never a number from the message." },
      ] },
      { type: "h", text: "Traps to know" },
      { type: "list", items: [
        "Shortened links (bit.ly and similar) and QR codes hide where they go. Use your phone camera's preview to read the address before opening.",
        "Customer-care numbers from search ads are often fake. Take the number from the official app, website or the back of your card.",
        "RBI has asked Indian banks to move their websites to the .bank.in domain, which only verified banks can register.",
      ] },
      { type: "callout", tone: "warn", title: "A padlock does not mean safe", text: "HTTPS only means the connection is encrypted. Most phishing sites have a padlock too." },
    ],
  },
  {
    slug: "telecom-scams",
    title: "Telecom and SIM scams",
    minutes: 4,
    emoji: "",
    blocks: [
      { type: "p", text: `Your mobile number is the key to your bank, UPI and email, because OTPs arrive on it. That makes telecom scams some of the most damaging, and as ${C} staff you are both a target and a line of defence for customers.` },
      { type: "h", text: "Fake KYC and \"SIM will be blocked\"" },
      { type: "p", text: "An SMS or call says your SIM will be deactivated unless you update KYC through a link or by sharing an OTP. The goal is your OTPs, card details or a remote-access app on your phone. Real KYC is done in a store or the official app, and TRAI does not call people to disconnect numbers." },
      { type: "h", text: "SIM swap" },
      { type: "p", text: "A fraudster gets a new SIM issued for your number, often with forged documents, and then receives your OTPs. Warning signs: your phone suddenly shows \"No service\" for a long time, or you get a message about a SIM change you didn't request. Contact your operator and bank at once from another phone." },
      { type: "h", text: "Call-forwarding codes" },
      { type: "p", text: "A caller asks you to dial a code beginning with *401* or **21* \"to fix a network problem\". It silently forwards your calls, including OTP calls, to the fraudster. Never dial codes someone gives you." },
      { type: "h", text: "eSIM conversion fraud" },
      { type: "p", text: "Scammers posing as customer care ask you to request an eSIM and forward the activation code or QR. That moves your number onto their phone." },
      { type: "h", text: "Missed calls from international numbers" },
      { type: "p", text: "One-ring calls from unknown country codes tempt you to call back at premium rates or start a scam conversation. Don't return them." },
      { type: "h", text: "Free tools from the Department of Telecommunications" },
      { type: "list", items: [
        "Sanchar Saathi (sancharsaathi.gov.in and app): report suspected fraud calls, SMS and WhatsApp messages through Chakshu.",
        "See all mobile connections issued in your name and report any you don't recognise.",
        "Block a lost or stolen phone so it can't be used on any network.",
      ] },
      { type: "callout", tone: "tip", title: "Helping a customer?", text: "Never ask a customer to read out an OTP. Never issue a duplicate SIM or change a number under pressure without full verification, whoever is asking. Escalate suspected fraud through the official process." },
    ],
  },
  {
    slug: "upi-and-money-scams",
    title: "UPI, payment and money scams",
    minutes: 4,
    emoji: "",
    blocks: [
      { type: "p", text: "Most money lost to cyber fraud in India goes through UPI and bank transfers, usually because the victim was talked into approving the payment themselves." },
      { type: "callout", tone: "warn", title: "The golden rule", text: "Your UPI PIN is only for sending money or checking your balance. You never need it, or a QR scan, to receive money." },
      { type: "h", text: "Common tricks" },
      { type: "steps", items: [
        { title: "\"Enter PIN to receive\"", text: "A buyer, refund desk or prize sends a payment request that looks like money coming in. Entering your PIN sends money out." },
        { title: "QR code to \"receive\" payment", text: "Scanning a QR and entering your PIN always pays the other person." },
        { title: "Fake payment proof", text: "A screenshot or SMS says money was sent. Check your bank app or statement before you hand over goods or \"return\" any excess." },
        { title: "\"Sent by mistake, please return\"", text: "Someone claims they paid you by accident. Check your bank app; if the money is really there, ask your bank to reverse it rather than sending it yourself." },
        { title: "Screen-sharing apps", text: "\"Customer care\" asks you to install AnyDesk, TeamViewer or a similar app. They can then see your OTPs and control your phone." },
        { title: "Malicious .apk files", text: "Files like \"Wedding_Invitation.apk\", \"RTO_Challan.apk\" or \"Bank_KYC.apk\" on WhatsApp install malware that reads your SMS and OTPs. Install apps only from the Play Store or App Store." },
        { title: "Task and part-time job scams", text: "You are paid small amounts to like videos or write reviews, then asked to \"invest\" to unlock bigger earnings that never come." },
        { title: "Investment groups", text: "WhatsApp or Telegram groups promise guaranteed stock or crypto returns and show fake profits in an app you can never withdraw from." },
      ] },
      { type: "callout", tone: "tip", title: "Lost money? Every minute counts", text: "Call 1930 or report at cybercrime.gov.in immediately, and call your bank. The sooner you report, the better the chance of freezing the money." },
    ],
  },
  {
    slug: "impersonation-digital-arrest",
    title: "Impersonation and \"digital arrest\"",
    minutes: 3,
    emoji: "",
    blocks: [
      { type: "p", text: "Some of the costliest scams in India start with a call from someone claiming to be police, CBI, customs, a courier, a bank or a regulator. Victims, including senior professionals, have lost their life savings." },
      { type: "h", text: "How a \"digital arrest\" unfolds" },
      { type: "steps", items: [
        { title: "The scare", text: "A \"courier company\" says a parcel in your name contains drugs or fake passports, or that your Aadhaar is linked to money laundering." },
        { title: "The handover", text: "You are transferred to a \"police officer\" on a video call, often in a uniform in front of a fake police-station background." },
        { title: "The isolation", text: "You are told you are under \"digital arrest\", must stay on camera and must not tell your family." },
        { title: "The payment", text: "You are asked to move money into a \"verification\" or \"safe\" account to prove your innocence." },
      ] },
      { type: "callout", tone: "warn", title: "Know the facts", text: "There is no such thing as a digital arrest in Indian law. No police force or agency questions people over video call or asks them to transfer money." },
      { type: "h", text: "What to do" },
      { type: "list", items: [
        "Hang up. Real officials don't mind if you call back through an official number.",
        "Tell a family member or colleague. Scammers rely on you being alone and afraid.",
        "Report the number on Chakshu (Sanchar Saathi), and call 1930 if any money was sent.",
      ] },
    ],
  },
  {
    slug: "workplace-attacks",
    title: "Workplace and business email fraud",
    minutes: 4,
    emoji: "",
    blocks: [
      { type: "p", text: "At work, attackers want two things: your login, so they can get into company systems, and money, through fake payments. These attacks are targeted, quiet and often look completely normal." },
      { type: "h", text: "The attacks to know" },
      { type: "steps", items: [
        { title: "Senior-leader impersonation", text: "A message \"from\" the CEO or CFO asks for an urgent, confidential payment or gift cards, often when the real person is travelling." },
        { title: "Vendor bank-detail change", text: "A supplier (or someone who has hacked their mailbox) says their bank account has changed and asks you to pay the next invoice to the new one." },
        { title: "Fake invoices and shared files", text: "\"Invoice attached\" or \"document shared with you\" leads to a fake Microsoft 365 or Google sign-in page." },
        { title: "Fake IT helpdesk", text: "A caller or message from \"IT\" asks for your password, an MFA code, or for you to install a remote-support tool." },
        { title: "MFA fatigue", text: "You get repeated sign-in approval prompts you didn't start. Attackers who already have your password hope you'll tap Approve to make them stop. Uber was breached this way in 2022." },
        { title: "QR codes in emails", text: "\"Scan to re-register your authenticator\" moves the attack to your phone, where links are harder to check." },
        { title: "App permission requests", text: "A sign-in screen asks you to grant an unknown app access to your mailbox or files. Granting it gives the attacker access without your password." },
      ] },
      { type: "h", text: "Rules that stop them" },
      { type: "list", items: [
        "Confirm any payment request or bank change by calling a number already in your records, never one in the email.",
        "Follow the approval process even when a senior says it's urgent. Real leaders support you for checking.",
        "Deny any MFA prompt you didn't start, then report it and change your password.",
        "IT will never ask for your password or MFA code.",
      ] },
    ],
  },
  {
    slug: "ai-powered-scams",
    title: "AI-powered scams: deepfakes and voice clones",
    minutes: 3,
    emoji: "",
    blocks: [
      { type: "p", text: "AI tools can now copy a voice from a few seconds of audio and create convincing fake video. Scammers use them to sound like your boss, a colleague or a family member." },
      { type: "h", text: "Real cases" },
      { type: "list", items: [
        "In 2024 an employee of engineering firm Arup in Hong Kong transferred about US$25 million after a video call in which every \"colleague\", including the CFO, was a deepfake.",
        "Families in India have received calls in a relative's cloned voice, crying for urgent money after an \"accident\" or \"arrest\".",
        "AI-written emails and chats now arrive with perfect language, personal details and the right tone.",
      ] },
      { type: "h", text: "How to protect yourself" },
      { type: "steps", items: [
        { title: "Hang up and call back", text: "Call the person on a number you already have. A real emergency survives a two-minute check." },
        { title: "Use a code word", text: "Agree a family code word for emergencies, and a verification step at work for payment requests." },
        { title: "Ask what only they would know", text: "A question about a shared memory or a recent internal meeting breaks most impersonations." },
        { title: "Watch for pressure, not pixels", text: "Deepfakes are getting hard to spot by eye. The urgent request for money or secrecy is the real red flag." },
      ] },
      { type: "callout", tone: "tip", title: "Share less publicly", text: "Public videos, voice notes and detailed posts give scammers the material to copy you. Keep profiles private where you can." },
    ],
  },
  {
    slug: "protect-accounts-and-data",
    title: "Protecting your accounts and data",
    minutes: 3,
    emoji: "",
    blocks: [
      { type: "p", text: "Even the most careful person will eventually click something. Strong account security means a single mistake doesn't turn into a breach." },
      { type: "steps", items: [
        { title: "Use long, unique passwords", text: "A passphrase of four or more random words is strong and easy to remember. Never reuse your work password anywhere else." },
        { title: "Use a password manager", text: "It creates and remembers unique passwords, and it won't fill them in on a fake site." },
        { title: "Turn on multi-factor authentication", text: "An authenticator app or passkey is much safer than SMS codes, which can be stolen through SIM swap." },
        { title: "Use passkeys where offered", text: "Passkeys can't be phished because they only work on the real website." },
        { title: "Keep devices updated and locked", text: "Install updates promptly, use a screen lock, and lock your laptop when you step away." },
        { title: "Limit what you share", text: "Your job title, travel plans and family details help attackers write convincing messages." },
      ] },
      { type: "h", text: "Handling customer and company data" },
      { type: "list", items: [
        "Access only the customer data you need for your task.",
        "Never send customer or company data to personal email, WhatsApp or unapproved cloud storage.",
        "India's Digital Personal Data Protection Act, 2023 makes organisations responsible for protecting personal data; mishandling it can lead to heavy penalties.",
        "Report a suspected data leak to the security team immediately, even if you caused it.",
      ] },
    ],
  },
  {
    slug: "if-you-clicked",
    title: "If you've been phished: what to do now",
    minutes: 4,
    emoji: "",
    blocks: [
      { type: "p", text: "It happens to everyone, including security professionals. What matters is how fast you act. Use the checklist that fits your situation." },
      { type: "h", text: "At work: you clicked a link, opened a file or entered your password" },
      { type: "steps", items: [
        { title: "Stop", text: "Close the page. Don't enter anything else and don't reply to the sender." },
        { title: "Disconnect if a file ran", text: "Turn off Wi-Fi or unplug the network cable, but leave the device on so IT can investigate." },
        { title: "Change your password", text: "Do it from a different, trusted device, and change it anywhere else you used the same password." },
        { title: "Report immediately", text: "Tell the security team what you clicked, what you entered and when. Early reports protect your colleagues too." },
        { title: "Keep the evidence", text: "Don't delete the email or message. The security team needs it to block the attack." },
        { title: "Watch for follow-ups", text: "Look out for MFA prompts you didn't start, password-reset emails or unusual sent mail." },
      ] },
      { type: "h", text: "Personal: you lost money or shared bank details" },
      { type: "steps", items: [
        { title: "Call 1930 immediately", text: "The national cyber-fraud helpline can alert banks to freeze the money. The first few hours matter most." },
        { title: "Report at cybercrime.gov.in", text: "File a complaint with the transaction ID (UTR), amounts, times and the scammer's numbers or links." },
        { title: "Call your bank", text: "Use the number on your card or in the official app to block your card, UPI or net banking." },
        { title: "Secure your accounts", text: "Change your UPI PIN, banking and email passwords, and remove any remote-access app you installed." },
        { title: "Protect your SIM and phone", text: "If your phone lost signal, contact your operator. If your phone was stolen, block it through Sanchar Saathi." },
        { title: "Save the evidence", text: "Keep screenshots, call logs, messages and bank SMS. You'll need them for the complaint." },
      ] },
      { type: "callout", tone: "warn", title: "Beware of recovery scams", text: "Victims are often contacted by \"agents\" or \"lawyers\" who promise to recover the money for a fee. That is a second scam. Only work with the police, the cybercrime portal and your bank." },
      { type: "callout", tone: "tip", title: "No blame, ever", text: "Reporting quickly is always the right move. Nobody gets in trouble for raising a hand." },
    ],
  },
  {
    slug: "how-to-report",
    title: "How to report",
    minutes: 2,
    emoji: "",
    blocks: [
      { type: "p", text: "Reporting turns one person's near-miss into protection for everyone. Use the right channel for what you received." },
      { type: "h", text: "At work" },
      { type: "steps", items: [
        { title: `Use the "${brand.reportButtonName}" button`, text: "In Outlook or Gmail, select the message and click the report button. It sends the full message, with technical headers, to the security team." },
        { title: "No button?", text: `Forward the email as an attachment to ${brand.reportEmail}.` },
        { title: "Suspicious SMS, call or WhatsApp about work?", text: "Take a screenshot showing the number and message and send it to the same address." },
        { title: "Then delete it", text: "Once reported, delete the message so you don't click it by accident later." },
      ] },
      { type: "h", text: "On your personal phone" },
      { type: "list", items: [
        "Fraud calls, SMS and WhatsApp messages: report through Chakshu on the Sanchar Saathi portal or app.",
        "Unwanted promotional calls and SMS: report or register for Do Not Disturb by calling or texting 1909.",
        "Money lost or financial fraud: call 1930 or report at cybercrime.gov.in.",
        "Fake profiles and pages: use the report option on the social-media platform itself.",
      ] },
      { type: "callout", tone: "tip", title: "Every report counts", text: "A false alarm costs a few minutes. A missed attack can cost the company millions. When in doubt, report." },
    ],
  },
];

/* ------------------------------------------------------------------ */
/*  Quiz pool                                                         */
/* ------------------------------------------------------------------ */

export type QuizQ = { id: string; q: string; options: string[]; answer: number; explain: string };

export const quizPool: QuizQ[] = [
  { id: "q1", q: "An email asks you to 'confirm the OTP we just sent' to keep your account active. What should you do?", options: ["Reply with the OTP", "Click the link and enter it there", "Never share it, and report the email", "Call the number in the email"], answer: 2, explain: "OTPs are never requested by email, SMS or calls. Sharing one hands over your account." },
  { id: "q2", q: "Which sender address is most suspicious?", options: ["alerts@bank.example", "support@rnicrosoft-help.com", "noreply@company.example", "it-helpdesk@company.example"], answer: 1, explain: "\"rnicrosoft\" uses 'r' + 'n' to imitate 'm', a classic look-alike domain." },
  { id: "q3", q: "You hover over a button labelled 'company.example/login' and see 'http://login-company.top'. This means…", options: ["It's fine, the button text is correct", "The link goes somewhere else, so don't click", "The site is just slow", "It's a security upgrade"], answer: 1, explain: "When the real destination differs from the text shown, treat it as phishing." },
  { id: "q4", q: "A site shows a padlock (HTTPS). Is it safe to enter your password?", options: ["Yes, the padlock guarantees it", "Not necessarily: check the domain", "Only on mobile", "Only if it loads fast"], answer: 1, explain: "HTTPS only means the connection is encrypted. Most phishing sites have padlocks too." },
  { id: "q5", q: "At work you clicked a phishing link and typed your password. What should you do first?", options: ["Wait and see if anything happens", "Change the password from a trusted device and report it immediately", "Delete the email and forget it", "Restart your laptop"], answer: 1, explain: "Change the password and report fast. Speed limits the damage, and the security team needs to know." },
  { id: "q6", q: "Which attachment name is the biggest red flag?", options: ["Q3_report.pdf", "Invoice_4471.pdf.exe", "Team_photo.jpg", "Minutes.docx"], answer: 1, explain: "A double extension (.pdf.exe) disguises a program as a document." },
  { id: "q7", q: "A customer says they got an SMS: 'SIM will be blocked, update KYC at this link'. This is most likely…", options: ["A genuine notice", "A fake-KYC scam", "A network error", "A recharge offer"], answer: 1, explain: "Fake KYC is one of the most common telecom scams. Real KYC is done in a store or the official app, never via an SMS link." },
  { id: "q8", q: "What is a SIM-swap attack?", options: ["Upgrading to 5G", "A fraudster getting a new SIM issued for your number so they receive your OTPs", "Swapping SIMs with a colleague", "Roaming abroad"], answer: 1, explain: "With your number on their SIM, attackers receive your OTPs and can take over bank and email accounts." },
  { id: "q9", q: "Your 'CEO' emails asking you to urgently buy gift cards for a client and keep it confidential. You…", options: ["Buy them quickly", "Verify by calling a known number or using a separate channel", "Reply asking for more detail", "Forward it to friends"], answer: 1, explain: "Urgency + secrecy + an unusual payment method = classic CEO fraud. Verify through a channel you already trust." },
  { id: "q10", q: "To RECEIVE money on UPI you need to…", options: ["Enter your UPI PIN", "Do nothing: the PIN is only for sending money", "Share your OTP", "Scan a QR code and enter your PIN"], answer: 1, explain: "Your UPI PIN is only for sending money or checking your balance. 'Enter PIN to receive' is always a scam." },
  { id: "q11", q: "What's the best way to report a phishing email at work?", options: ["Reply to the sender", `Use the ${brand.reportButtonName} button or forward it to security`, "Ignore it", "Post it on social media"], answer: 1, explain: "Reporting gives the security team the headers they need to block the campaign for everyone." },
  { id: "q12", q: "In 'secure.company.example.login-check.top', who really owns the site?", options: ["company.example", "secure.company.example", "login-check.top", "secure"], answer: 2, explain: "Read domains from right to left: the part just before the ending (login-check.top) is the real owner." },
  { id: "q13", q: "A QR poster in the lobby says 'Scan for free Wi-Fi, sign in with your work account'. Best move?", options: ["Scan and sign in", "Check with IT or facilities first", "Share it with the team", "Scan but use a fake password"], answer: 1, explain: "QR codes hide the real link. Verify unusual requests with the team that owns the service." },
  { id: "q14", q: "You reported an email that turned out to be genuine. That was…", options: ["A waste of time", "Still the right call", "Against policy", "Something to hide"], answer: 1, explain: "Security teams would much rather check a false alarm than miss a real attack." },
  { id: "q15", q: "Your phone shows 'No service' for hours and then you get an SMS about a SIM change you didn't request. What do you do?", options: ["Wait until tomorrow", "Keep restarting the phone", "Contact your operator and your bank immediately from another phone", "Ignore it, networks go down"], answer: 2, explain: "These are classic signs of a SIM swap. Acting fast can stop the fraudster from using your OTPs." },
  { id: "q16", q: "A 'CBI officer' on a video call says you are under digital arrest and must transfer money to a verification account. What is true?", options: ["You must comply or be arrested", "You should stay on the call and keep it secret", "It's a scam: no agency arrests people or asks for money over video call", "You should pay half now"], answer: 2, explain: "There is no 'digital arrest' in Indian law. Hang up, tell someone, and report it on Chakshu or 1930." },
  { id: "q17", q: "A caller from 'customer care' asks you to dial a code starting with *401* to fix a network issue. What does it do?", options: ["Resets your network settings", "Forwards your calls, including OTP calls, to the caller", "Activates 5G", "Checks your balance"], answer: 1, explain: "Call-forwarding codes let fraudsters receive your calls and OTPs. Never dial codes a stranger gives you." },
  { id: "q18", q: "A regular vendor emails new bank details and asks you to pay today's invoice to the new account. What should you do?", options: ["Update the details and pay", "Reply to the email to confirm", "Call the vendor on a number already in your records", "Ask the vendor to resend the email"], answer: 2, explain: "Bank-detail changes are the core of invoice fraud. Confirm by phone using details you already have, never those in the email." },
  { id: "q19", q: "At 1 a.m. your phone keeps showing sign-in approval prompts you didn't start. What should you do?", options: ["Approve one so they stop", "Deny them, report it and change your password", "Turn off your phone and forget it", "Uninstall the authenticator app"], answer: 1, explain: "Repeated prompts mean someone has your password and hopes you'll approve. Deny, report and change it." },
  { id: "q20", q: "Your manager calls, sounding exactly like them, asking for an urgent transfer to a new account. What's the safest response?", options: ["Do it: you recognise the voice", "Hang up and call them back on the number you already have", "Ask them to send a voice note", "Transfer a smaller amount first"], answer: 1, explain: "Voices can be cloned from a few seconds of audio. A callback on a known number defeats it." },
  { id: "q21", q: "An unknown number sends you 'Wedding_Invitation.apk' on WhatsApp. What should you do?", options: ["Don't open or install it, and delete it", "Install it to see who's getting married", "Forward it to family", "Open it only on Wi-Fi"], answer: 0, explain: "APK files outside the Play Store can install malware that reads your SMS and OTPs." },
  { id: "q22", q: "You just lost ₹15,000 to a UPI scam. What should you do first?", options: ["Wait for the bank to call you", "Call 1930 and your bank immediately", "Post about it on social media", "Contact the scammer to ask for a refund"], answer: 1, explain: "Reporting within the first few hours gives the best chance of freezing the money." },
  { id: "q23", q: "After losing money to fraud, someone calls offering to recover it for a small fee. This is…", options: ["A helpful service", "A government scheme", "A recovery scam", "Your bank's process"], answer: 2, explain: "Victims are often targeted twice. Only the police, the cybercrime portal and your bank can help recover money." },
  { id: "q24", q: "Where can you report a fraud call or SMS received on your personal phone?", options: ["Nowhere, just block it", "Chakshu on the Sanchar Saathi portal or app", "By replying STOP", "On the caller's website"], answer: 1, explain: "Chakshu, run by the Department of Telecommunications, collects reports of suspected fraud calls and messages." },
  { id: "q25", q: "Which gives the strongest protection for your email account?", options: ["A short password changed every month", "Your birth date with symbols", "The same strong password on every site", "A unique passphrase plus an authenticator app or passkey"], answer: 3, explain: "Unique passwords stop reuse attacks, and app-based MFA or passkeys stop most phishing." },
  { id: "q26", q: "A colleague asks you to send a customer list to their personal Gmail so they can work from home. You…", options: ["Send it, they're a colleague", "Refuse and point them to approved company tools", "Send only half the list", "Send it on WhatsApp instead"], answer: 1, explain: "Customer data must stay in approved systems. Sending it to personal accounts can breach the DPDP Act and company policy." },
  { id: "q27", q: "A Telegram 'recruiter' pays you ₹150 for liking videos, then asks you to deposit ₹5,000 to unlock bigger tasks. This is…", options: ["A real part-time job", "A normal training fee", "A task scam", "A government scheme"], answer: 2, explain: "Task scams pay small amounts to build trust, then take larger 'deposits' that you never get back." },
  { id: "q28", q: "A buyer sends a screenshot showing they paid you, but nothing appears in your bank app. What do you trust?", options: ["Your bank app or statement", "The screenshot", "The buyer's word", "An SMS from an unknown number"], answer: 0, explain: "Screenshots and SMS are easy to fake. Only your bank app or statement confirms money received." },
  { id: "q29", q: "You need a company's customer-care number for a refund. Where should you get it?", options: ["The first ad in search results", "The official app, website or the back of your card", "A number someone posted in a comment", "Any number that answers quickly"], answer: 1, explain: "Fake customer-care numbers are placed in search ads and comments to catch people looking for help." },
  { id: "q30", q: "An email has perfect grammar, your name and your manager's name. Does that make it safe?", options: ["Yes, scammers make spelling mistakes", "No: attackers use AI and public information, so check the sender and the request", "Yes, if it has a logo", "Only if it arrived in the morning"], answer: 1, explain: "AI writes flawless, personalised messages. Judge the sender, the link and what is being asked." },
  { id: "q31", q: "An email from 'IT' asks you to scan a QR code to re-register your authenticator app. Best move?", options: ["Scan it with your phone", "Scan it with a colleague's phone", "Don't scan it; check with IT through the official helpdesk", "Forward it to your team"], answer: 2, explain: "QR codes hide the link and move the attack to your phone. Verify with IT through a channel you know." },
  { id: "q32", q: "An unknown external sender shares a file and asks you to sign in with your work password to view it. You…", options: ["Sign in to see the file", "Don't sign in; report the email", "Sign in on your phone instead", "Reply asking what the file is"], answer: 1, explain: "Fake 'shared document' pages are one of the most common ways work passwords are stolen." },
];

/* ------------------------------------------------------------------ */
/*  Game: Phish or Legit?                                             */
/* ------------------------------------------------------------------ */

export type PhishCard = { id: string; fromName: string; from: string; subject: string; preview: string; phish: boolean; why: string };

export const phishCards: PhishCard[] = [
  { id: "c1", fromName: `${C} Thanks`, from: "rewards@airtel-thanks-gift.xyz", subject: "You won a free 1-year recharge!", preview: "Claim within 2 hours. Enter your UPI PIN to receive the reward…", phish: true, why: "Odd domain, prize bait, and a UPI PIN 'to receive'. A PIN is never needed to receive anything." },
  { id: "c2", fromName: "IT Service Desk", from: "servicedesk@company.example", subject: "Scheduled maintenance this Saturday", preview: "VPN will be unavailable 01:00–03:00. No action needed from you.", phish: false, why: "Internal domain, informative, asks for nothing." },
  { id: "c3", fromName: "HR Team", from: "hr-team@company-benefits.co", subject: "Update bank details for bonus payout", preview: "Bonus will be withheld unless you update your bank details at the link below today.", phish: true, why: "External look-alike domain, money and a same-day deadline." },
  { id: "c4", fromName: "Calendar", from: "calendar-noreply@company.example", subject: "Invitation: Weekly sync @ Mon 10:00", preview: "Organiser: your manager. Room 4B / Teams link inside.", phish: false, why: "Expected, internal and routine." },
  { id: "c5", fromName: "Microsoft 365", from: "no-reply@rnicrosoftonline-security.com", subject: "Password expires today", preview: "Keep your current password: click here and sign in to confirm.", phish: true, why: "\"rnicrosoft\" look-alike and 'keep your password' bait." },
  { id: "c6", fromName: "Payroll", from: "payroll@company.example", subject: "Your payslip for November is available", preview: "Log in to the HR portal as usual to download it. We will never ask for your password by email.", phish: false, why: "Internal sender, no link pressure, and it tells you to go direct." },
  { id: "c7", fromName: "Courier Express", from: "delivery@track-parcel-in.info", subject: "Parcel on hold – pay ₹25 redelivery fee", preview: "Your package couldn't be delivered. Pay a small fee to reschedule.", phish: true, why: "Tiny-fee scams harvest card details. Unknown domain." },
  { id: "c8", fromName: "CEO Office", from: "ceo.office.private@gmail.com", subject: "Quick favour – confidential", preview: "Are you at your desk? Need you to buy gift cards for a client. Don't tell anyone yet.", phish: true, why: "Free webmail, secrecy and gift cards: classic CEO fraud." },
  { id: "c9", fromName: "Learning Team", from: "learning@company.example", subject: "Reminder: POSH training due next month", preview: "Find it in the learning portal under 'My courses'.", phish: false, why: "Internal, no link pressure, tells you where to go yourself." },
  { id: "c10", fromName: "SharePoint", from: "share@docs-sharepoint-files.net", subject: "Finance_Q4_Final.xlsx shared with you", preview: "Sign in with your corporate password to view the document.", phish: true, why: "External domain asking for your work password." },
  { id: "c11", fromName: "Security Team", from: "security@company.example", subject: "Thanks for reporting that suspicious email!", preview: "Your report helped us block a campaign. Keep it up.", phish: false, why: "Internal, appreciative, no request." },
  { id: "c12", fromName: `${C} KYC`, from: "kyc@airteI-verify.in", subject: "SIM blocked in 24 hrs – update KYC", preview: "Call 98xxxxxx21 and share the OTP to complete re-verification.", phish: true, why: "Look-alike domain (capital I), OTP request and a threat." },
  { id: "c13", fromName: "Facilities", from: "facilities@company.example", subject: "Lift B under maintenance on Tuesday", preview: "Please use Lift A or the stairs between 2 and 4 PM. Thanks for your patience.", phish: false, why: "Internal, routine, no links or requests." },
  { id: "c14", fromName: "Your Manager", from: "manager.name@company.example", subject: "Notes from today's review", preview: "Attaching the slides we discussed – let me know if I missed anything.", phish: false, why: "Expected follow-up from a known internal sender. If an attachment ever surprises you, ask." },
  { id: "c15", fromName: "e-Challan Parivahan", from: "notice@echallan-parivahan-gov.top", subject: "Traffic challan pending – pay ₹500 or face court", preview: "Your vehicle has an unpaid challan. Pay within 24 hours to avoid licence suspension.", phish: true, why: "Government services don't use .top domains. Check challans only on the official Parivahan site or app." },
  { id: "c16", fromName: "Electricity Board", from: "alerts@billdesk-power-alerts.xyz", subject: "Power will be disconnected tonight at 9:30 PM", preview: "Your last bill was not updated. Call our officer on 98xxxxxx07 immediately.", phish: true, why: "Threat, deadline and a personal mobile number. Check your bill in the official app or website." },
  { id: "c17", fromName: "Northwind Infra – Accounts", from: "accounts@northwind-infra.co", subject: "Updated remittance details for invoice NW-4471", preview: "We have changed banks. Please pay this invoice to the new account below.", phish: true, why: "Look-alike vendor domain and a bank change. Always confirm by calling a number already on file." },
  { id: "c18", fromName: "IT Support", from: "itsupport@company-mfa-portal.com", subject: "Action required: re-register your authenticator", preview: "Scan the QR code below with your phone within 12 hours to keep access.", phish: true, why: "External domain, deadline and a QR code that hides the link." },
  { id: "c19", fromName: "Talent Hiring Desk", from: "hiring.desk@careers-jobsmail.top", subject: "Part-time work: earn ₹5,000/day from home", preview: "Just like YouTube videos and post reviews. Join our Telegram group to start today.", phish: true, why: "Easy money and a move to Telegram: the start of a task scam." },
  { id: "c20", fromName: "Income Tax Department", from: "refunds@incometax-gov-in.co", subject: "You are eligible for a refund of ₹15,490", preview: "Verify your bank account to receive the refund within 24 hours.", phish: true, why: "The real tax site is incometax.gov.in. Refunds are processed there, not through email links." },
  { id: "c21", fromName: "Bank Alerts", from: "alerts@bank.example", subject: "₹2,340 debited from A/c XX4821", preview: "Debited at City Mart on 09 Dec. Not you? Call the number on the back of your card.", phish: false, why: "Masked account number, no link, and it sends you to a number you already have." },
  { id: "c22", fromName: "Finance", from: "finance@company.example", subject: "Expense claim #4471 approved", preview: "The amount will be paid with the next payroll. View details in the expense portal.", phish: false, why: "Internal sender, expected update, no request for details." },
  { id: "c23", fromName: "ShopKart Orders", from: "orders@shopkart.example", subject: "Your order has shipped", preview: "Order #40-5521 will arrive Thursday. Track it in the ShopKart app.", phish: false, why: "Matches a real order, asks for nothing and points you to the official app." },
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
    intro: `That email was a safe simulation run by ${brand.securityTeam}. Nothing was collected, nothing was harmed, and you are not in trouble.`,
    body: "Real attackers send messages like this every day by email, SMS, WhatsApp and phone. In about 30 minutes you will learn how they work, what to do if one gets through, and how to protect your money and your family too.",
    bullets: ["See the red flags in the email you clicked", "Watch a short explainer video", "Read 11 short lessons based on real scams in India", "Practise in two quick games", "Pass the final quiz and get your certificate"],
    cta: "Start the course",
    privacyNote: "This site will never ask for your password, OTP, card number or any personal details.",
  },
  anatomy: {
    title: "Here's the email that hooked you",
    intro: "Looks convincing, right? It hides seven red flags. Tap each numbered hotspot to see what gave it away. You can use the same checks on every message you receive.",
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
  lessonsPage: { title: "Lessons", intro: "Eleven short reads based on real scams in India. Each one ends with what to do. Mark each lesson complete as you go." },
  gamesPage: {
    title: "Practice",
    intro: "Test your instincts on realistic messages. Play both games, and replay them as often as you like.",
    phishOrLegit: { title: "Phish or Legit?", blurb: "Decide whether each message is phishing or genuine, against the clock." },
    spotTheFlags: { title: "Spot the Red Flags", blurb: "Find every red flag in a fake vendor email." },
  },
  quizPage: {
    title: "Final quiz",
    intro: "Answer questions based on real scam situations. Each answer comes with an explanation, and you can retake the quiz as many times as you need.",
    passMark: brand.course.passMark,
    quizLength: brand.course.quizLength,
  },
  certificate: {
    title: "Course complete",
    intro: "Add your name to personalise your certificate. Your name stays in your browser and is not saved anywhere.",
    courseName: "Phishing and Scam Awareness",
  },
  footer: `Authorised security-awareness exercise by ${brand.securityTeam}. This site never asks for passwords, OTPs or personal data.`,
  anatomyEmail,
  spotEmail,
  lessons,
  quizPool,
  phishCards,
};
