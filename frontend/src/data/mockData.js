export const HOME_STATS = [
  { label: "Reported Scams Analyzed", value: "128,400+", detail: "Sample platform benchmark" },
  { label: "Suspicious URLs Flagged", value: "42,950+", detail: "Simulated dataset" },
  { label: "Active Learners", value: "18,200+", detail: "Community members" },
  { label: "Avg. Quiz Score", value: "84%", detail: "Cyber hygiene readiness" },
];

export const AWARENESS_TOPICS = [
  {
    id: "phishing",
    title: "Phishing Scams",
    category: "Email & Web",
    severity: "High",
    icon: "MailWarning",
    shortDescription:
      "Fraudulent emails, texts, or fake websites impersonating banks and trusted brands to steal login credentials.",
    overview:
      "Phishing attacks use urgency, fear, or misleading links to trick victims into entering passwords, card numbers, or OTPs on lookalike pages.",
    redFlags: [
      "Mismatched or misspelled sender email addresses and URLs",
      "Urgent threats like 'Your account will be suspended in 2 hours'",
      "Unexpected attachments or shortened links requesting sign-in",
      "Generic greetings instead of your real name",
    ],
    howToProtect: [
      "Always inspect the domain name directly before entering credentials.",
      "Navigate manually via official bookmarks instead of clicking message links.",
      "Enable multi-factor authentication (MFA) on all critical accounts.",
    ],
  },
  {
    id: "upi",
    title: "UPI Scams",
    category: "Payments",
    severity: "Critical",
    icon: "Smartphone",
    shortDescription:
      "Fake collect requests, QR code traps, and impersonation calls designed to trick users into approving debit transactions.",
    overview:
      "Attackers often send payment collect requests claiming you will 'receive' money or ask you to scan a QR code while entering your UPI PIN.",
    redFlags: [
      "Someone asks you to enter your UPI PIN to receive funds",
      "Unexpected collect requests from unknown merchants or numbers",
      "Urgent refund links sent by 'customer care' from personal numbers",
      "Screen-sharing app requests during payment troubleshooting",
    ],
    howToProtect: [
      "Remember: Entering your UPI PIN always sends money — never receives it.",
      "Decline unknown collect requests immediately and block the sender.",
      "Only use official in-app support for payment disputes or refunds.",
    ],
  },
  {
    id: "otp",
    title: "OTP Scams",
    category: "Authentication",
    severity: "Critical",
    icon: "KeyRound",
    shortDescription:
      "Social engineering calls or messages pretending to be bank staff, delivery agents, or support teams asking for one-time codes.",
    overview:
      "One-time passwords act as a temporary key to authorize logins and transactions. Sharing an OTP lets attackers immediately take over accounts.",
    redFlags: [
      "Callers claiming they sent an OTP 'by mistake' and need it back",
      "KYC update alerts demanding immediate code verification over phone",
      "Delivery agents requesting a code for an order you never placed",
    ],
    howToProtect: [
      "Never read or forward OTPs to anyone, including bank representatives.",
      "Read the full SMS carefully to see which action or amount the OTP authorizes.",
      "Report suspicious calls to your bank and national cybercrime helpline.",
    ],
  },
  {
    id: "fake-job",
    title: "Fake Job Scams",
    category: "Employment",
    severity: "High",
    icon: "BriefcaseBusiness",
    shortDescription:
      "Too-good-to-be-true remote jobs, task-based earnings, or interviews demanding upfront registration or equipment fees.",
    overview:
      "Scammers lure job seekers through messaging apps and social media with high daily pay for simple tasks, then demand deposits or personal documents.",
    redFlags: [
      "Guaranteed high salary with no interview or relevant experience",
      "Requests to pay for training, laptops, or 'refundable security deposits'",
      "Recruiters using free personal email domains or encrypted chat apps only",
      "Asking for bank account access to 'process client payments'",
    ],
    howToProtect: [
      "Verify the company website, official careers portal, and recruiter email.",
      "Never pay upfront fees to apply for or secure a legitimate job.",
      "Avoid sharing ID scans or banking info until after formal verification.",
    ],
  },
  {
    id: "social-media",
    title: "Social Media Scams",
    category: "Social",
    severity: "Medium",
    icon: "Share2",
    shortDescription:
      "Cloned profiles, fake giveaways, investment promos, and hacked friend accounts asking for quick emergency transfers.",
    overview:
      "Fraudsters hijack or duplicate social profiles to gain trust, promote fake crypto/giveaway schemes, or send malicious voting/video links.",
    redFlags: [
      "A close friend suddenly DMs asking for urgent money via a new account",
      "Messages saying 'Is this you in this video?' with a strange link",
      "Celebrity-endorsed giveaway posts asking for small shipping/gas fees",
      "Guaranteed high-return investment schemes with countdown timers",
    ],
    howToProtect: [
      "Call the friend on a known phone number before sending any money.",
      "Set social accounts to private and review connected third-party apps.",
      "Turn on login alerts and strong two-factor authentication.",
    ],
  },
  {
    id: "online-shopping",
    title: "Online Shopping Scams",
    category: "E-Commerce",
    severity: "Medium",
    icon: "ShoppingBag",
    shortDescription:
      "Cloned retail stores, unrealistically cheap deals, and fake tracking pages that steal card details or never ship orders.",
    overview:
      "Fake shopping websites run flashy social ads offering flagship products at 70–90% discounts to collect prepaid payments or card credentials.",
    redFlags: [
      "Extreme discounts far below market price on popular electronics or brands",
      "Website lacks HTTPS, return policies, physical address, or real reviews",
      "Only accepts wire transfers, gift cards, or direct wallet transfers",
      "Poor grammar, broken links, or freshly registered suspicious domain names",
    ],
    howToProtect: [
      "Shop on established platforms and double-check the exact browser URL.",
      "Use credit cards or virtual cards with fraud protection where possible.",
      "Search independent reviews before ordering from unfamiliar storefronts.",
    ],
  },
];

export const SAMPLE_USER = {
  fullName: "Aarav Sharma",
  email: "aarav.sharma@example.com",
  phone: "+91 98765 43210",
  location: "Bengaluru, India",
  role: "Community Member",
  joinedDate: "January 2026",
  bio: "Cyber safety enthusiast learning to spot phishing campaigns and keep my family safe online.",
};

export const USER_DASHBOARD_STATS = [
  { label: "Total Scam Reports", value: "7", change: "+2 this month", icon: "FileWarning", accent: "cyan" },
  { label: "URLs Checked", value: "24", change: "5 flagged suspicious", icon: "Link2", accent: "blue" },
  { label: "Quiz Score", value: "90%", change: "Best attempt: 9/10", icon: "Trophy", accent: "emerald" },
  { label: "Safety Streak", value: "12 days", change: "Active learner", icon: "ShieldCheck", accent: "indigo" },
];

export const RECENT_ACTIVITIES = [
  {
    id: 1,
    action: "Checked suspicious URL",
    target: "http://secure-kyc-update-alert.example/login",
    status: "Suspicious",
    time: "2 hours ago",
  },
  {
    id: 2,
    action: "Submitted scam report",
    target: "Fake Bank OTP Call (+91 90000 12345)",
    status: "Pending",
    time: "Yesterday",
  },
  {
    id: 3,
    action: "Completed Cyber Safety Quiz",
    target: "Scored 9 / 10 (90%)",
    status: "Completed",
    time: "3 days ago",
  },
  {
    id: 4,
    action: "Read awareness guide",
    target: "UPI Scams & QR Code Safety",
    status: "Completed",
    time: "5 days ago",
  },
  {
    id: 5,
    action: "Checked safe URL",
    target: "https://www.cybercrime.gov.in",
    status: "Safe",
    time: "1 week ago",
  },
];

export const SCAM_TYPES = [
  "Phishing",
  "UPI Scam",
  "OTP Scam",
  "Fake Job Scam",
  "Social Media Scam",
  "Online Shopping Scam",
  "Investment Scam",
  "Other",
];

export const AWARENESS_CATEGORIES = [
  "Phishing Scams",
  "UPI Payment Scams",
  "OTP Scams",
  "Fake Job Scams",
  "Social Media Scams",
  "Online Shopping Scams",
  "Password Security",
  "Cyber Privacy",
];

export const QUIZ_CATEGORIES = [
  "Phishing Scams",
  "UPI Payment Scams",
  "OTP Scams",
  "Fake Job Scams",
  "Social Media Scams",
  "Online Shopping Scams",
  "Password Security",
  "Cyber Privacy",
  "Cybercrime Reporting",
];

export const QUIZ_QUESTIONS = [
  {
    id: 1,
    question:
      "You receive a call saying someone accidentally sent you ₹5,000 via UPI and asks you to enter your UPI PIN to receive a refund. What should you do?",
    options: [
      "Enter your UPI PIN quickly to receive the refund",
      "Refuse and disconnect — entering a UPI PIN only deducts money",
      "Scan the QR code they send on WhatsApp to confirm",
      "Share your bank OTP so they can reverse it manually",
    ],
    correctIndex: 1,
    explanation:
      "A UPI PIN is only ever required to authorize outgoing payments, never to receive money.",
  },
  {
    id: 2,
    question:
      "Which of the following is the strongest sign of a phishing email?",
    options: [
      "It arrives during business hours",
      "It includes the company's logo",
      "It urges immediate action and links to a misspelled lookalike domain",
      "It is sent in plain text without images",
    ],
    correctIndex: 2,
    explanation:
      "Scammers rely on false urgency and deceptive domains (e.g., paypa1-verify.com) to trick users.",
  },
  {
    id: 3,
    question:
      "A recruiter contacts you on a messaging app offering ₹6,000/day for liking videos, but asks for a ₹1,500 'registration fee'. What is this?",
    options: [
      "A standard freelance onboarding process",
      "A verified corporate internship",
      "A classic fake job / task scam",
      "A normal background check charge",
    ],
    correctIndex: 2,
    explanation:
      "Legitimate employers never ask candidates to pay upfront fees to earn simple task payouts.",
  },
  {
    id: 4,
    question:
      "A friend messages you on social media from a new account asking for an urgent money transfer. What is the safest first step?",
    options: [
      "Transfer half the money right away to help",
      "Ask for their UPI ID in the same chat",
      "Call your friend directly on their known phone number to verify",
      "Click the payment link they shared immediately",
    ],
    correctIndex: 2,
    explanation:
      "Verifying through an independent channel defeats account takeover and profile-cloning scams.",
  },
  {
    id: 5,
    question:
      "When should you share a bank One-Time Password (OTP) with a caller claiming to be from your bank?",
    options: [
      "Whenever they verify the last 4 digits of your card",
      "Only if they say your KYC is expiring today",
      "Never — banks never ask customers to share OTPs",
      "Only after receiving an email with a bank logo",
    ],
    correctIndex: 2,
    explanation:
      "OTPs authorize sensitive logins and transactions. Sharing them gives attackers direct access.",
  },
  {
    id: 6,
    question:
      "Before buying from an unfamiliar online store advertising 85% off brand-new smartphones, what should you check?",
    options: [
      "Domain authenticity, independent reviews, HTTPS, and return policies",
      "Whether the countdown timer has less than 5 minutes left",
      "Only whether the product photos look sharp",
      "Whether they accept direct wire transfers only",
    ],
    correctIndex: 0,
    explanation:
      "Unrealistically low prices combined with poor transparency or wallet-only payments signal fake stores.",
  },
  {
    id: 7,
    question:
      "What does enabling Multi-Factor Authentication (MFA) protect you against?",
    options: [
      "Slow internet connections",
      "Unauthorized sign-ins even if someone steals your password",
      "Physical damage to your phone screen",
      "Software license expirations",
    ],
    correctIndex: 1,
    explanation:
      "MFA adds an extra verification factor (like an authenticator code or passkey) beyond just a password.",
  },
  {
    id: 8,
    question:
      "You receive an SMS reading 'Is this you in this photo?' with a shortened URL from an unknown number. Best response?",
    options: [
      "Open it in incognito mode to stay safe",
      "Forward it to friends to ask if it is real",
      "Do not click the link — delete and block the sender",
      "Reply 'STOP' with your full name",
    ],
    correctIndex: 2,
    explanation:
      "Unknown shortened links often lead to credential-stealing pages or malware downloads.",
  },
];

export const ADMIN_STATS = [
  { label: "Total Users", value: "2,486", change: "+14% this month", icon: "Users", accent: "blue" },
  { label: "Total Reports", value: "612", change: "+38 this week", icon: "FileWarning", accent: "cyan" },
  { label: "Pending Reports", value: "47", change: "12 high priority", icon: "Clock", accent: "amber" },
  { label: "Awareness Articles", value: "18", change: "6 active categories", icon: "BookOpenCheck", accent: "emerald" },
];

export const INITIAL_ADMIN_REPORTS = [
  {
    id: "RPT-1042",
    reporter: "Aarav Sharma",
    type: "UPI / Payment Fraud",
    target: "fake-refund-upi.example",
    date: "2026-12-27",
    status: "Pending",
  },
  {
    id: "RPT-1041",
    reporter: "Meera Nair",
    type: "Phishing Email / SMS",
    target: "http://kyc-bank-verify.example",
    date: "2026-12-26",
    status: "Pending",
  },
  {
    id: "RPT-1040",
    reporter: "Rohan Verma",
    type: "Fake Job Offer",
    target: "+91 98001 44552",
    date: "2026-12-25",
    status: "Verified",
  },
  {
    id: "RPT-1039",
    reporter: "Priya Iyer",
    type: "Online Shopping Fraud",
    target: "mega-dealz-shop.example",
    date: "2026-12-24",
    status: "Pending",
  },
  {
    id: "RPT-1038",
    reporter: "Kabir Das",
    type: "OTP / KYC Call Scam",
    target: "+91 70112 88990",
    date: "2026-12-23",
    status: "Resolved",
  },
];

export const INITIAL_ADMIN_USERS = [
  { id: 1, name: "Aarav Sharma", email: "aarav.sharma@example.com", role: "User", status: "Active", reports: 7 },
  { id: 2, name: "Meera Nair", email: "meera.nair@example.com", role: "User", status: "Active", reports: 4 },
  { id: 3, name: "Rohan Verma", email: "rohan.verma@example.com", role: "Moderator", status: "Active", reports: 12 },
  { id: 4, name: "Priya Iyer", email: "priya.iyer@example.com", role: "User", status: "Suspended", reports: 2 },
  { id: 5, name: "Kabir Das", email: "kabir.das@example.com", role: "User", status: "Active", reports: 5 },
];
