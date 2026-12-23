/**
 * Course content
 * ==========================================================================
 * Every word the learner sees lives here, so the security team can change
 * the course without touching components. The admin Content editor edits a
 * copy of this object (see src/lib/content-schema.ts); anything not saved
 * there falls back to these defaults.
 *
 * Shape of the course:
 *   home     → the one-line header on the Learning Path
 *   lessons  → each lesson is a list of `blocks` the learner steps through
 *              one screen at a time, then a one-line `takeaway`
 *   quiz     → a fixed list of questions, including email-anatomy ones
 *
 * Writing rules: 1–3 short lines per text, plain words, no blame.
 * Every company, domain and number in the examples is fake.
 */
import { brand } from "@/config/brand";

const C = brand.companyName;

/* ------------------------------------------------------------------ */
/*  Mock emails                                                       */
/* ------------------------------------------------------------------ */

/** A run of text. Give it a `flag` id to make it a red flag. */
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

/** A typical phishing email, used in Lesson 1. Not necessarily the one each learner received. */
export const lureEmail: MockEmail = {
  fromName: { text: `${C} KYC Team` },
  fromAddress: { text: "kyc-update@airteI-verify.in", flag: "sender" },
  to: "you@company.example",
  date: "Today, 09:31",
  subject: [{ text: "URGENT: Your number will be BLOCKED in 24 hours", flag: "urgency" }],
  greeting: { text: "Dear Valued Customer,", flag: "generic" },
  body: [
    [
      { text: "Our records show your KYC details are incomplete. " },
      { text: "As per new TRAI guidelines, unverified numbers will be deactivated today.", flag: "threat" },
    ],
    [
      { text: "To avoid disconnection, " },
      { text: "confirm the OTP sent to your phone and your Aadhaar number on the page below.", flag: "data" },
    ],
  ],
  cta: { label: "Verify KYC Now", shownUrl: `https://www.${C.toLowerCase()}.in/kyc`, realUrl: "http://kyc-airtel.verify-now.top/login", flag: "link" },
  signature: [{ text: `Regards,\n${C} Customer Support\n` }, { text: "This is an auto-generated mail, do not reply.", flag: "noreply" }],
  flags: {
    sender: { title: "Look-alike sender", explain: "\"airteI\" uses a capital I instead of an l, and it isn't the real domain. Always read the full address." },
    urgency: { title: "Rushing you", explain: "Capitals and a 24-hour deadline are there to stop you thinking. Real notices give you time." },
    generic: { title: "Generic greeting", explain: "\"Dear Valued Customer\" means it went to thousands of people at once." },
    threat: { title: "Borrowed authority", explain: "Scammers name regulators like TRAI to sound official. TRAI doesn't disconnect individual numbers." },
    data: { title: "Asks for an OTP and Aadhaar", explain: "No real company asks for an OTP, password or Aadhaar by email. This alone means stop." },
    link: { title: "Link goes somewhere else", explain: "The button shows one address but opens verify-now.top. Hover or long-press to see where a link really goes." },
    noreply: { title: "No way to check", explain: "\"Do not reply\" stops you asking questions. Check through the official app or website instead." },
  },
};

/** A parcel-fee scam. Used in Lesson 2 to practise reading links and senders. */
export const parcelEmail: MockEmail = {
  fromName: { text: "India Post Delivery" },
  fromAddress: { text: "notify@indiapost-redelivery.info", flag: "sender" },
  to: "you@company.example",
  date: "Today, 14:05",
  subject: [{ text: "Parcel IN4471 on hold – " }, { text: "action needed within 12 hours", flag: "urgency" }],
  greeting: { text: "Dear Customer,", flag: "generic" },
  body: [
    [
      { text: "We tried to deliver your parcel but the address was incomplete. " },
      { text: "Pay a ₹25 redelivery fee or it will be returned to the sender.", flag: "fee" },
    ],
    [{ text: "Enter your card details on the next page to confirm." , flag: "card" }],
  ],
  cta: { label: "Reschedule delivery", shownUrl: "https://www.indiapost.gov.in/track", realUrl: "http://indiapost.track-parcel-fee.top/pay", flag: "link" },
  signature: [{ text: "India Post Customer Care" }],
  flags: {
    sender: { title: "Not a government address", explain: "India Post emails come from indiapost.gov.in. A .info domain with extra words is a fake." },
    urgency: { title: "Short deadline", explain: "12 hours is meant to make you pay before you think." },
    generic: { title: "Generic greeting", explain: "\"Dear Customer\" means it went to everyone, not to you." },
    fee: { title: "A tiny fee", explain: "A small amount feels harmless. The real goal is your card details." },
    card: { title: "Asks for card details", explain: "Never enter card details from a link in a message. Open the official site yourself." },
    link: { title: "Link goes somewhere else", explain: "The button shows indiapost.gov.in but opens track-parcel-fee.top. Read links right to left." },
  },
};

/** A business-email-compromise example. Used by the email-anatomy quiz questions. */
export const quizEmail: MockEmail = {
  fromName: { text: "Northwind Infra – Accounts" },
  fromAddress: { text: "accounts@northwind-infra.co", flag: "sender" },
  to: "you@company.example",
  date: "Fri, 17:48",
  subject: [{ text: "Change of bank account – " }, { text: "please pay before today's payment run", flag: "urgency" }],
  greeting: { text: "Dear Sir/Madam,", flag: "greeting" },
  body: [
    [
      { text: "We have moved to a new bank. " },
      { text: "Please pay invoice NW-4471 (₹8,64,000) to the new account today.", flag: "bank" },
    ],
    [
      { text: "The new bank letter is attached. " },
      { text: "Our phones are down this week, so reply to this email only.", flag: "noverify" },
    ],
  ],
  attachment: { text: "Updated_Bank_Details.html", flag: "attachment" },
  cta: { label: "View invoice", shownUrl: "portal.northwindinfra.com/invoices", realUrl: "http://northwind-docs.sharefile-login.top/auth", flag: "link" },
  signature: [{ text: "Rakesh M.\nAccounts Manager\n" }, { text: "Mob: +44 7xxx xxx219", flag: "signature" }],
  flags: {
    sender: { title: "Look-alike vendor domain", explain: "The real vendor uses northwindinfra.com. This one adds a hyphen and drops the .com." },
    urgency: { title: "Same-day deadline", explain: "A Friday-evening deadline leaves no time to double-check." },
    greeting: { title: "Impersonal greeting", explain: "A vendor you pay every month knows your name." },
    bank: { title: "New bank details + payment", explain: "Changing bank details and asking for money in one email is the classic invoice scam." },
    noverify: { title: "Stops you checking", explain: "\"Reply to this email only\" is meant to stop you calling the real vendor." },
    attachment: { title: "HTML attachment", explain: "A bank letter is a PDF. An .html file usually opens a fake sign-in page." },
    link: { title: "Link goes somewhere else", explain: "The text shows the vendor portal, but the link opens sharefile-login.top." },
    signature: { title: "Details that don't fit", explain: "An Indian vendor's accounts manager with only a foreign mobile number doesn't add up." },
  },
};

/* ------------------------------------------------------------------ */
/*  Lessons                                                           */
/* ------------------------------------------------------------------ */

export type ReadCard = { title: string; text: string };
export type MatchPair = { left: string; right: string };
export type SwipeItem = { fromName: string; from: string; subject: string; preview: string; phish: boolean; why: string };
export type FlipCard = { front: string; back: string };
/** One question shown after a video; answering it correctly unlocks Continue. */
export type VideoCheck = { q: string; options: string[]; answer: number; explain: string };

/**
 * One screen inside a lesson. Add, remove or reorder blocks freely:
 * the lesson player just steps through them in order.
 */
export type Block = { hidden?: boolean } & (
  | { type: "cards"; title: string; cards: ReadCard[] }
  | {
      type: "video";
      title: string;
      /** MP4/WebM file or link, or a YouTube link */
      src: string;
      /** Optional WebVTT captions file. Without one, captions are built from the transcript. */
      captions: string;
      /** One caption line per entry; also shown as the text alternative */
      transcript: string[];
      /** Optional Hindi translation of `transcript` (same length/order) for subtitles */
      transcriptHi?: string[];
      /**
       * Optional quick-check questions. After the video, a random few of these
       * are asked one at a time; a correct answer slides to the next, and
       * answering them all unlocks Continue.
       */
      checks?: VideoCheck[];
    }
  | { type: "matching"; prompt: string; pairs: MatchPair[] }
  | {
      type: "sort";
      prompt: string;
      /** Items in the CORRECT order, top to bottom. They are shuffled for the learner. */
      items: string[];
      topLabel: string;
      bottomLabel: string;
      explain: string;
    }
  | { type: "spot"; prompt: string; email: MockEmail }
  | { type: "realOrFake"; prompt: string; items: SwipeItem[] }
  | { type: "flip"; prompt: string; cards: FlipCard[] }
);

export type BlockType = Block["type"];

export type Lesson = {
  slug: string;
  title: string;
  /** One line shown on the Learning Path */
  summary: string;
  minutes: number;
  blocks: Block[];
  /** The one line to remember, shown on the lesson's last screen */
  takeaway: string;
  /** Hidden lessons are kept in the editor but not shown to trainees */
  hidden?: boolean;
};

export const lessons: Lesson[] = [
  {
    slug: "how-you-got-phished",
    title: "How you got phished",
    summary: "What just happened, and how to read a phishing email.",
    minutes: 3,
    blocks: [
      {
        type: "cards",
        title: "First, what just happened",
        cards: [
          { title: "It was a test", text: `The email you clicked was a safe simulation by ${brand.securityTeam}. Nothing was collected.` },
          { title: "You're not in trouble", text: "Phishing is built to fool busy, careful people. Most people click one at some point." },
          { title: "Now you'll learn the signs", text: "Every phishing email leaves clues, whatever it's about. Let's practise finding them." },
        ],
      },
      { type: "spot", prompt: "Here's a typical phishing email. Tap anything that looks suspicious.", email: lureEmail },
      {
        type: "video",
        title: "What just happened, in 90 seconds",
        src: "https://www.youtube.com/watch?v=QwY-qLQl8LA",
        captions: "",
        transcript: [
          "Phishing is a scam that pretends to come from a company or person you trust.",
          "It arrives as an email or message that looks genuine — logo and all.",
          "It pushes you to act fast, before you stop to think.",
          "A link sends you to a fake site built to capture whatever you type.",
          "What it's really after is your passwords, OTPs or card details.",
          "Your best defence: slow down, check the sender, and never enter details from an email link.",
        ],
        transcriptHi: [
          "फ़िशिंग एक धोखा है जो आपकी भरोसेमंद किसी कंपनी या व्यक्ति के नाम से आता है।",
          "यह ईमेल या मैसेज के रूप में आता है जो बिलकुल असली लगता है — लोगो तक।",
          "यह आपको सोचने से पहले ही जल्दी कार्रवाई करने के लिए दबाव डालता है।",
          "एक लिंक आपको नकली साइट पर ले जाता है, जो आपकी टाइप की हर चीज़ चुराने के लिए बनी होती है।",
          "इसका असली निशाना है आपके पासवर्ड, OTP या कार्ड की जानकारी।",
          "सबसे अच्छा बचाव: रुकें, भेजने वाले को जाँचें, और ईमेल के लिंक से कभी अपनी जानकारी न भरें।",
        ],
        checks: [
          {
            q: "What makes most phishing emails work?",
            options: ["Pressure that makes you act before you think", "Perfect spelling and a company logo", "A long, detailed explanation"],
            answer: 0,
            explain: "Urgency is the hook. Slowing down for ten seconds beats most phishing.",
          },
          {
            q: "An email says you must act in 10 minutes or lose access. What do you do first?",
            options: ["Pause and check who really sent it", "Click the link before the deadline", "Reply with your details to be safe"],
            answer: 0,
            explain: "Urgency is a trick. Slow down and check the sender and the link before doing anything.",
          },
          {
            q: "You clicked a phishing-test email. How should you feel about it?",
            options: ["It's fine — it's how most people learn the signs", "Ashamed; you should be in trouble", "It only matters if you typed a password"],
            answer: 0,
            explain: "Phishing is built to fool careful people. The point is to learn the clues, not to blame you.",
          },
        ],
      },
    ],
    takeaway: "Before you click, check who sent it, what it wants, and where the link really goes.",
  },
  {
    slug: "spotting-phishing",
    title: "Spotting phishing",
    summary: "The tricks attackers use: pressure, fake senders and fake links.",
    minutes: 5,
    blocks: [
      {
        type: "cards",
        title: "Three tricks show up again and again",
        cards: [
          { title: "Pressure", text: "Deadlines, threats or prizes are there to rush you. Real organisations give you time." },
          { title: "A fake sender", text: "The display name can say anything. Read the full address after the @." },
          { title: "A link that lies", text: "Button text can show any address. Hover, or long-press on a phone, to see the real one." },
          { title: "Not just email", text: "The same tricks arrive by SMS, WhatsApp and phone calls." },
        ],
      },
      {
        type: "matching",
        prompt: "Match each red flag to what it really means.",
        pairs: [
          { left: "\"Your account will be blocked in 24 hours\"", right: "Pressure to rush you" },
          { left: "kyc@airteI-verify.in", right: "A look-alike sender" },
          { left: "\"Share the OTP to continue\"", right: "A request no real company makes" },
          { left: "Says airtel.in, opens verify-now.top", right: "A link hiding where it goes" },
        ],
      },
      {
        type: "video",
        title: "How to read a link",
        src: "https://www.youtube.com/watch?v=oZuz7QofGcE",
        captions: "",
        transcript: [
          "A link's wording and its real destination can be two different things.",
          "On a computer, hover your mouse over the link — don't click yet.",
          "Your browser shows the true address in the bottom corner of the window.",
          "If that address isn't the site you expect, don't open it.",
          "On a phone, press and hold the link to preview where it goes.",
          "The real owner is the name just before the ending — so secure-airtel.verify-now.top is verify-now.top, not Airtel.",
        ],
        transcriptHi: [
          "किसी लिंक के शब्द और उसकी असली मंज़िल दो अलग-अलग चीज़ें हो सकती हैं।",
          "कंप्यूटर पर, लिंक के ऊपर माउस ले जाएँ — अभी क्लिक न करें।",
          "आपका ब्राउज़र विंडो के नीचे कोने में असली पता दिखाता है।",
          "अगर वह पता वह साइट नहीं है जिसकी आप उम्मीद करते हैं, तो उसे न खोलें।",
          "फ़ोन पर, लिंक को दबाकर रखें ताकि देख सकें कि वह कहाँ ले जाता है।",
          "असली मालिक वह नाम है जो अंत से ठीक पहले होता है — यानी secure-airtel.verify-now.top असल में verify-now.top है, Airtel नहीं।",
        ],
        checks: [
          {
            q: "Who really owns secure-airtel.verify-now.top?",
            options: ["Airtel", "verify-now.top", "secure-airtel"],
            answer: 1,
            explain: "Read right to left: the part just before the ending (.top) is the real owner.",
          },
          {
            q: "How do you find the real owner in a web address?",
            options: ["Read right to left — the part before the ending", "Read left to right — the first word", "Pick the longest word"],
            answer: 0,
            explain: "The real domain is the part just before the top-level ending, like .com or .top.",
          },
          {
            q: "A button reads airtel.in, but it points to verify-now.top. Which matters?",
            options: ["Where it actually goes: verify-now.top", "The text on the button: airtel.in", "They're the same thing"],
            answer: 0,
            explain: "The destination is where you land — not the text on the button. Always check where a link really goes.",
          },
        ],
      },
      { type: "spot", prompt: "Try it yourself. Find at least 3 red flags in this parcel message.", email: parcelEmail },
      {
        type: "realOrFake",
        prompt: "Real or fake? Decide for each message.",
        items: [
          { fromName: "IT Service Desk", from: "servicedesk@company.example", subject: "VPN maintenance on Saturday", preview: "VPN will be down 01:00–03:00. No action needed.", phish: false, why: "Internal address, and it asks for nothing." },
          { fromName: "Microsoft 365", from: "no-reply@rnicrosoftonline-security.com", subject: "Password expires today", preview: "Keep your current password: click here and sign in.", phish: true, why: "\"rnicrosoft\" uses r + n to look like m." },
          { fromName: "Courier Express", from: "delivery@track-parcel-in.info", subject: "Parcel on hold – pay ₹25", preview: "Pay a small fee to reschedule delivery.", phish: true, why: "Tiny-fee scams collect your card details." },
          { fromName: "Payroll", from: "payroll@company.example", subject: "Your November payslip", preview: "Log in to the HR portal as usual to download it.", phish: false, why: "Internal, and it tells you to go to the portal yourself." },
          { fromName: "CEO Office", from: "ceo.office.private@gmail.com", subject: "Quick favour – confidential", preview: "Buy gift cards for a client. Don't tell anyone yet.", phish: true, why: "Personal webmail, secrecy and gift cards: CEO fraud." },
          { fromName: "Bank Alerts", from: "alerts@bank.example", subject: "₹2,340 debited from A/c XX4821", preview: "Not you? Call the number on the back of your card.", phish: false, why: "No link, and it sends you to a number you already have." },
        ],
      },
    ],
    takeaway: "Pressure, an odd sender or a link that doesn't match is reason enough to stop.",
  },
  {
    slug: "protect-yourself",
    title: "How to protect yourself",
    summary: "Simple habits that stop most attacks, including MFA.",
    minutes: 4,
    blocks: [
      {
        type: "cards",
        title: "Four habits that keep you safe",
        cards: [
          { title: "Check the sender", text: "Open the full address. One wrong letter or an odd ending is enough to stop." },
          { title: "Preview the link", text: "Hover or long-press before you click. If it doesn't match, don't open it." },
          { title: "Go direct", text: "Unsure? Open the official app, or type the website yourself. Call back on a number you already have." },
          { title: "Turn on MFA", text: "A second step, like an app or passkey, stops a stolen password from working." },
        ],
      },
      {
        type: "flip",
        prompt: "Tap each card to learn a key term.",
        cards: [
          { front: "MFA", back: "Multi-factor authentication: a second check, like an app prompt, after your password." },
          { front: "OTP", back: "A one-time code. It's a key to your account, so never share it." },
          { front: "Look-alike domain", back: "An address made to look real, like rnicrosoft.com or airteI.in." },
          { front: "Smishing", back: "Phishing by SMS, like fake KYC, parcel or electricity messages." },
        ],
      },
      {
        type: "video",
        title: "MFA in 90 seconds",
        src: "https://www.youtube.com/watch?v=XIlF2qkav5c",
        captions: "",
        transcript: [
          "A password on its own can be guessed, leaked or stolen.",
          "MFA — multi-factor authentication — adds a second step to prove it's you.",
          "That step is usually a one-time code, an app prompt, or your fingerprint or face.",
          "Even if someone has your password, they can't pass that second step.",
          "Turn MFA on for your email, bank and other important accounts.",
          "And a prompt you didn't start? Deny it, then change your password.",
        ],
        transcriptHi: [
          "सिर्फ़ पासवर्ड का अंदाज़ा लगाया जा सकता है, वह लीक या चोरी हो सकता है।",
          "MFA — मल्टी-फ़ैक्टर ऑथेंटिकेशन — यह साबित करने के लिए एक दूसरा कदम जोड़ता है कि यह आप ही हैं।",
          "वह कदम आमतौर पर एक वन-टाइम कोड, ऐप का प्रॉम्प्ट, या आपका फ़िंगरप्रिंट या चेहरा होता है।",
          "भले ही किसी के पास आपका पासवर्ड हो, वह उस दूसरे कदम को पार नहीं कर सकता।",
          "अपने ईमेल, बैंक और दूसरे ज़रूरी खातों के लिए MFA चालू करें।",
          "और कोई प्रॉम्प्ट जो आपने शुरू नहीं किया? उसे अस्वीकार करें, फिर अपना पासवर्ड बदलें।",
        ],
        checks: [
          {
            q: "What does MFA add on top of your password?",
            options: ["A second step that proves it's really you", "A longer, stronger password", "A backup email address"],
            answer: 0,
            explain: "MFA asks for a second proof — a one-time code, an app prompt, or your fingerprint or face.",
          },
          {
            q: "Someone steals your password, but you have MFA turned on. What happens?",
            options: ["They still can't get in without your second step", "They log in straight away", "Your password resets itself"],
            answer: 0,
            explain: "That's the point of MFA: the password alone isn't enough to get in.",
          },
          {
            q: "You get an MFA prompt you didn't start. What's safest?",
            options: ["Deny it, then change your password", "Approve it so the prompts stop", "Ignore it and carry on"],
            answer: 0,
            explain: "A prompt you didn't start can mean someone has your password — deny it and change it.",
          },
        ],
      },
      {
        type: "sort",
        prompt: "Put these emails in order, from safest to most suspicious.",
        items: [
          "Calendar invite from your manager's company.example address",
          "Payslip notice telling you to log in to the HR portal as usual",
          "Unknown sender shares a file and asks for your work password",
          "\"Your account closes today\" from rnicrosoft-help.com, asking for an OTP",
        ],
        topLabel: "Safest",
        bottomLabel: "Most suspicious",
        explain: "Routine and internal is safest. A request for your password or OTP, plus a deadline and a fake domain, is the worst.",
      },
    ],
    takeaway: "Check through a channel you trust, and protect every account with MFA.",
  },
  {
    slug: "if-you-clicked",
    title: "What to do if you clicked",
    summary: "Report it, change your password, and know who to call.",
    minutes: 4,
    blocks: [
      {
        type: "cards",
        title: "If something gets through",
        cards: [
          { title: "Act fast, not ashamed", text: "Clicking happens. Reporting quickly is what limits the damage." },
          { title: "Report it", text: `Use the ${brand.reportButtonName} button, or forward it to ${brand.reportEmail}.` },
          { title: "Change your password", text: "Do it from a trusted device. Change it anywhere else you used it too." },
          { title: "Lost money? Call 1930", text: "That's the national cybercrime helpline. Call your bank straight away too." },
        ],
      },
      {
        type: "sort",
        prompt: "You typed your work password into a fake page. Put the steps in order.",
        items: [
          "Close the page and don't type anything else",
          `Report it with the ${brand.reportButtonName} button`,
          "Change your password from a trusted device",
          "Watch for odd sign-in alerts or MFA prompts",
        ],
        topLabel: "First",
        bottomLabel: "Last",
        explain: "Stop first, then report so security can act while you change your password.",
      },
      {
        type: "video",
        title: "Reporting a phish takes 10 seconds",
        src: "https://www.youtube.com/watch?v=JlQovysQBn0",
        captions: "",
        transcript: [
          "Phishing messages use urgency, offers or threats to make you act.",
          "Check the sender, the links, and any request for passwords or payment.",
          "Don't click links or open attachments you weren't expecting.",
          `Found one? Select it and press ${brand.reportButtonName} — the security team gets everything they need.`,
          "They can then block it for everyone else, and it takes just seconds.",
          "Not sure? Report it anyway — checking a real email beats missing a fake one.",
        ],
        transcriptHi: [
          "फ़िशिंग मैसेज जल्दबाज़ी, लालच या धमकी से आपको कार्रवाई करने पर मजबूर करते हैं।",
          "भेजने वाले, लिंक, और पासवर्ड या पैसे की किसी भी माँग को जाँचें।",
          "जिन लिंक या अटैचमेंट की आपने उम्मीद न की हो, उन्हें न खोलें।",
          `कोई मिला? उसे चुनें और ${brand.reportButtonName} दबाएँ — सुरक्षा टीम को ज़रूरी सब कुछ मिल जाता है।`,
          "फिर वे इसे बाकी सबके लिए भी ब्लॉक कर सकते हैं, और इसमें बस कुछ सेकंड लगते हैं।",
          "पक्का नहीं? फिर भी रिपोर्ट करें — असली ईमेल जाँचना, नकली को नज़रअंदाज़ करने से बेहतर है।",
        ],
        checks: [
          {
            q: "You reported an email that turned out to be real. Was that right?",
            options: ["Yes, reporting was still the right call", "No, it wasted the security team's time"],
            answer: 0,
            explain: "The security team would much rather check a real email than miss a fake one.",
          },
          {
            q: "What's the best way to report a suspicious email?",
            options: ["Use the report button, or forward it to security", "Delete it and say nothing", "Reply to the sender to ask if it's real"],
            answer: 0,
            explain: "Reporting lets the team protect everyone. Never reply to the sender to check.",
          },
          {
            q: "You're not completely sure an email is phishing. Report it?",
            options: ["Yes — better safe than sorry", "No — only report when you're certain", "Only if it has an attachment"],
            answer: 0,
            explain: "If in doubt, report. Checking a real email is far better than missing a fake one.",
          },
        ],
      },
      {
        type: "realOrFake",
        prompt: "After a click, scammers often follow up. Real or fake?",
        items: [
          { fromName: "Security Team", from: "security@company.example", subject: "Thanks for reporting", preview: "We've blocked the email for everyone. No further action needed.", phish: false, why: "Internal address, and it asks you for nothing." },
          { fromName: "IT Helpdesk", from: "it-helpdesk@company-support.net", subject: "Your account was compromised", preview: "Reply with your password so we can reset it for you.", phish: true, why: "IT never needs your password, and that's not the company domain." },
          { fromName: "Cyber Crime Cell", from: "refund@cybercrime-refund.in", subject: "Recover your lost money", preview: "Pay a ₹999 processing fee to get your refund.", phish: true, why: "Refund scams target people who just lost money. Real help never charges a fee." },
          { fromName: "Bank Alerts", from: "alerts@bank.example", subject: "Card blocked at your request", preview: "A new card will be posted. Call the number on our website with questions.", phish: false, why: "It confirms what you asked for and sends you to the official website." },
        ],
      },
      {
        type: "matching",
        prompt: "Who do you contact? Match each situation.",
        pairs: [
          { left: "Clicked a link at work", right: `${brand.reportButtonName} button / security team` },
          { left: "Lost money on UPI", right: "1930 and your bank" },
          { left: "Fraud call on your own phone", right: "Chakshu on Sanchar Saathi" },
          { left: "Laptop acting strange after a file", right: "IT helpdesk, and disconnect it" },
        ],
      },
    ],
    takeaway: "Clicked? Report it straight away. Speed matters more than blame.",
  },
];

/* ------------------------------------------------------------------ */
/*  Quiz                                                              */
/* ------------------------------------------------------------------ */

/** Parts of the quiz email a "part" question can point to. */
export const EMAIL_PARTS = {
  fromName: "Display name",
  fromAddress: "Sender address",
  subject: "Subject line",
  greeting: "Greeting",
  body: "Message text",
  cta: "Link button",
  attachment: "Attachment",
  signature: "Signature",
} as const;
export type EmailPart = keyof typeof EMAIL_PARTS;

/**
 * Question kinds:
 *   choice → pick one option (set `withEmail` to show the quiz email above it)
 *   part   → tap one part of the quiz email (sender address, attachment, ...)
 *   flags  → select `need` red flags in the quiz email
 */
export type QuizQ = { hidden?: boolean } & (
  | { id: string; kind: "choice"; q: string; scenario: string; withEmail: boolean; options: string[]; answer: number; explain: string }
  | { id: string; kind: "part"; q: string; part: EmailPart; explain: string }
  | { id: string; kind: "flags"; q: string; need: number; explain: string }
);

export const quiz: QuizQ[] = [
  {
    id: "q-sender", kind: "part",
    q: "This email claims to be from a regular vendor. Tap the sender's real email address.",
    part: "fromAddress",
    explain: "The display name can say anything. The address after the @ shows who really sent it.",
  },
  {
    id: "q-link", kind: "choice",
    q: "Hover over (or press and hold) the View invoice button. Where does it really go?",
    scenario: "", withEmail: true,
    options: ["portal.northwindinfra.com", "northwind-docs.sharefile-login.top", "northwindinfra.com/invoices", "It doesn't go anywhere"],
    answer: 1,
    explain: "The text shows the vendor portal, but the real link opens a fake sign-in site.",
  },
  {
    id: "q-flags", kind: "flags",
    q: "Select 3 red flags in this email.",
    need: 3,
    explain: "This email has eight red flags, including the fake domain, the bank change and the HTML attachment.",
  },
  {
    id: "q-attachment", kind: "part",
    q: "Which part of this email would be most risky to open? Tap it.",
    part: "attachment",
    explain: "A bank letter should be a PDF. An .html file usually opens a fake sign-in page.",
  },
  {
    id: "q-action", kind: "choice",
    q: "What's the right thing to do with this email?",
    scenario: "", withEmail: true,
    options: ["Pay it, the vendor is real", "Reply to confirm the new account", "Call the vendor on a number you already have, and report it", "Forward it to a colleague to check"],
    answer: 2,
    explain: "Check bank changes on a number you already trust, never one in the email. Then report it.",
  },
  {
    id: "q-otp", kind: "choice",
    q: "What should you do?",
    scenario: "An SMS says: \"Your SIM will be blocked today. Share the OTP we just sent to re-verify.\"",
    withEmail: false,
    options: ["Reply with the OTP", "Call the number in the SMS", "Don't share it, and delete or report the SMS", "Share it only if the SMS uses your name"],
    answer: 2,
    explain: "No real company asks for an OTP. Sharing it hands over your account.",
  },
  {
    id: "q-domain", kind: "choice",
    q: "Who really owns this website?",
    scenario: "secure.company.example.login-check.top",
    withEmail: false,
    options: ["company.example", "secure.company.example", "login-check.top", "It's impossible to tell"],
    answer: 2,
    explain: "Read from the right. The part just before the ending (login-check.top) is the real owner.",
  },
  {
    id: "q-mfa", kind: "choice",
    q: "What should you do?",
    scenario: "At 1 a.m. your phone keeps showing sign-in prompts you didn't start.",
    withEmail: false,
    options: ["Approve one so they stop", "Deny them, change your password and report it", "Turn your phone off", "Uninstall the authenticator app"],
    answer: 1,
    explain: "Prompts you didn't start mean someone has your password. Deny, change it and report.",
  },
  {
    id: "q-clicked", kind: "choice",
    q: "What should you do first?",
    scenario: "You clicked a link at work and typed your password before you realised it was fake.",
    withEmail: false,
    options: ["Wait and see if anything happens", "Delete the email and forget it", "Report it straight away and change your password", "Restart your laptop"],
    answer: 2,
    explain: "Report it fast and change your password. Speed limits the damage, and nobody will blame you.",
  },
];

/** Fisher–Yates shuffle (used by activities). */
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

export type CourseContent = {
  org: { companyName: string; securityTeam: string; reportEmail: string; reportButtonName: string };
  home: {
    /** One line on why the learner is here */
    title: string;
    intro: string;
    privacyNote: string;
  };
  lessons: Lesson[];
  quizPage: {
    title: string;
    intro: string;
    passMark: number;
    /** Ask a random N of the question bank each attempt (0/absent = ask all). */
    poolSize?: number;
    /** Max quiz attempts (0/absent = unlimited). */
    maxAttempts?: number;
  };
  quizEmail: MockEmail;
  quiz: QuizQ[];
  /** Optional short tests before and after the course, to measure learning gain. */
  assessments?: { pre?: QuizQ[]; post?: QuizQ[] };
  footer: string;
  /** Admin-only display names for the editor's fixed sections (keys stay fixed). */
  sectionLabels?: { general?: string; home?: string; lessons?: string; quiz?: string };
  /**
   * The order trainees move through the course: lesson slugs and the literal
   * "quiz", in sequence. Lets the quiz sit anywhere among the lessons. Missing
   * or stale entries are normalised on save (lessons in array order, quiz last).
   */
  flow?: string[];
};

export const defaultContent: CourseContent = {
  org: {
    companyName: brand.companyName,
    securityTeam: brand.securityTeam,
    reportEmail: brand.reportEmail,
    reportButtonName: brand.reportButtonName,
  },
  home: {
    title: "That email was a safe test.",
    intro: "Nothing was collected and you're not in trouble. Four short lessons and a quiz will help you spot the next one.",
    privacyNote: "This site never asks for passwords, OTPs or personal details.",
  },
  lessons,
  quizPage: {
    title: "Final quiz",
    intro: "Nine quick questions. You'll see the answer after each one, and you can retake it.",
    passMark: brand.course.passMark,
    poolSize: 0, // 0 = ask every question
    maxAttempts: 0, // 0 = unlimited retakes
  },
  quizEmail,
  quiz,
  footer: `Authorised security-awareness exercise by ${brand.securityTeam}.`,
};
