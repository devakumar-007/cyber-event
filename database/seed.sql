-- =============================================================================
-- Cybercrime Awareness and Online Scam Prevention Platform
-- Safe Sample Seed Data (MySQL 8.0+ / utf8mb4)
-- Updated for Phase 8: 8 Awareness Guides & 20 Quiz Questions
--
-- Security Notes:
-- - Contains ONLY educational awareness content and sample quiz questions.
-- - Does NOT seed plain-text passwords, real personal data, or admin accounts.
-- =============================================================================

USE `cybercrime_db`;
SET NAMES utf8mb4;

-- =============================================================================
-- 1. Awareness Content (8 Core Categories)
-- Uses INSERT IGNORE so re-running seed.sql avoids duplicate entries.
-- =============================================================================
INSERT IGNORE INTO `awareness_content` (`title`, `category`, `description`, `content`, `image_url`) VALUES
(
    'Recognizing Phishing Emails & Fake Websites',
    'Phishing Scams',
    'Fraudulent emails, SMS messages, or lookalike websites impersonating trusted brands to steal login credentials and financial details.',
    'Overview:\nPhishing attacks use urgency, fear, or misleading links to trick victims into entering passwords, card numbers, or one-time codes on counterfeit websites.\n\nCommon Red Flags:\n- Misspelled or mismatched sender email addresses and domains.\n- Urgent threats claiming your account will be suspended within hours.\n- Unexpected attachments or shortened links requesting immediate sign-in.\n- Generic greetings instead of your registered name.\n\nHow to Protect Yourself:\n- Verify the exact domain name in your browser address bar before logging in.\n- Open official apps or bookmarks manually instead of clicking message links.\n- Enable multi-factor authentication (MFA) on email and banking accounts.\n- Report suspicious messages and block the sender.',
    NULL
),
(
    'Stopping UPI & QR Code Payment Traps',
    'UPI Payment Scams',
    'Fake collect requests, deceptive QR codes, and impersonation calls designed to trick users into approving outgoing debit transactions.',
    'Overview:\nAttackers exploit digital payment flows by sending fake collect requests or claiming you must scan a QR code and enter your UPI PIN to receive a refund or prize.\n\nCommon Red Flags:\n- Anyone asking you to enter your UPI PIN to receive money.\n- Unexpected payment collect requests from unknown accounts.\n- Customer support numbers found via unverified social posts or search ads.\n- Requests to install remote screen-sharing apps during payment issues.\n\nHow to Protect Yourself:\n- Remember: Entering a UPI PIN only authorizes sending money, never receiving it.\n- Decline unfamiliar collect requests immediately.\n- Use only verified in-app support channels for refunds or failed transactions.\n- Never share your screen while opening banking or payment apps.',
    NULL
),
(
    'Protecting Your One-Time Passwords (OTPs)',
    'OTP Scams',
    'Social engineering calls or texts pretending to be banks, delivery agents, or support teams asking for one-time verification codes.',
    'Overview:\nOne-time passwords (OTPs) serve as temporary keys authorizing account logins, password resets, or high-value transactions. Disclosing an OTP hands immediate control to the attacker.\n\nCommon Red Flags:\n- Callers claiming an OTP was sent to your number by mistake.\n- Urgent KYC expiration alerts demanding phone verification.\n- Delivery agents requesting an OTP for an order you did not place.\n- Messages warning you to forward a code to stop a fraudulent charge.\n\nHow to Protect Yourself:\n- Never share or forward an OTP with anyone, including bank representatives.\n- Read the full SMS carefully to confirm what action or amount it authorizes.\n- Contact your bank directly using the official number printed on your card.',
    NULL
),
(
    'Spotting Fake Job & Task-Based Scams',
    'Fake Job Scams',
    'Misleading remote job offers or simple task-based schemes demanding upfront registration fees, deposits, or sensitive identity documents.',
    'Overview:\nScammers target job seekers on messaging apps and social platforms with promises of unusually high pay for minimal effort, later demanding security deposits or bank details.\n\nCommon Red Flags:\n- Guaranteed high salaries with no formal interview or required skills.\n- Upfront fees for registration, training, laptops, or refundable deposits.\n- Recruiters communicating solely via personal email domains or chat apps.\n- Requests to move funds through your personal bank account.\n\nHow to Protect Yourself:\n- Confirm job listings on the company official careers website.\n- Never pay money to apply for or secure a legitimate job offer.\n- Avoid submitting government ID scans before verifying the employer.',
    NULL
),
(
    'Defending Against Social Media Impersonation',
    'Social Media Scams',
    'Cloned profiles, fake giveaways, investment promos, and hacked friend accounts requesting urgent emergency money transfers.',
    'Overview:\nFraudsters compromise or duplicate social media accounts to exploit trust, circulate phishing links, or promote fraudulent investment and giveaway schemes.\n\nCommon Red Flags:\n- A friend messaging from a new account asking for an urgent transfer.\n- Direct messages asking "Is this you in this video?" with an unknown link.\n- Celebrity-branded giveaways asking for small processing or shipping fees.\n- Guaranteed high-return crypto or trading promises with countdown timers.\n\nHow to Protect Yourself:\n- Call friends on a known phone number before sending emergency funds.\n- Lock down account privacy settings and revoke suspicious app permissions.\n- Enable login alerts and strong two-factor authentication.',
    NULL
),
(
    'Safe Online Shopping & Storefront Verification',
    'Online Shopping Scams',
    'Counterfeit retail storefronts and unrealistically deep discounts designed to collect prepaid payments or steal payment card data.',
    'Overview:\nFake e-commerce sites advertise heavily discounted electronics, apparel, or trending goods through social ads, then fail to ship items or harvest submitted card details.\n\nCommon Red Flags:\n- Prices far below typical market value on popular brands.\n- Missing HTTPS, unclear return policies, or no verifiable contact address.\n- Restricting payment methods to gift cards, crypto, or direct transfers.\n- Freshly registered domains with spelling errors or copied product reviews.\n\nHow to Protect Yourself:\n- Shop from reputable retailers and verify the exact browser URL.\n- Check independent reviews before ordering from unfamiliar websites.\n- Use payment methods with buyer protection or virtual cards when possible.',
    NULL
),
(
    'Building Strong Passwords & Enabling MFA',
    'Password Security',
    'Practical strategies for creating unique passphrases, using password managers, and stopping account takeovers with multi-factor authentication.',
    'Overview:\nReusing simple passwords makes it easy for attackers to break into multiple accounts after a single website data breach.\n\nBest Practices:\n- Use long, unique passphrases (12+ characters) for every important account.\n- Store passwords securely inside a reputable password manager.\n- Enable authenticator-app or hardware-key MFA on email, banking, and social accounts.\n- Change passwords immediately if a service notifies you of a breach.',
    NULL
),
(
    'Digital Footprint & Everyday Cyber Privacy',
    'Cyber Privacy',
    'How to limit oversharing on social platforms, review mobile app permissions, and safeguard personal identity documents online.',
    'Overview:\nAttackers combine public profile details—such as birthdays, phone numbers, travel posts, and workplace data—to craft convincing impersonation scams.\n\nBest Practices:\n- Set social profiles to private and limit who can view contact details.\n- Review and revoke unnecessary camera, contacts, SMS, and location permissions.\n- Avoid posting photos of boarding passes, ID cards, or financial statements.\n- Keep device operating systems and browsers updated regularly.',
    NULL
);

-- =============================================================================
-- 2. Quiz Questions (20 Safe Educational Multiple-Choice Questions)
-- =============================================================================
INSERT INTO `quiz_questions`
    (`question`, `option_a`, `option_b`, `option_c`, `option_d`, `correct_option`, `explanation`, `category`)
SELECT * FROM (
    SELECT
        'Someone calls claiming they accidentally sent money via UPI and asks you to enter your UPI PIN to receive a refund. What should you do?' AS question,
        'Enter your UPI PIN right away to accept the refund' AS option_a,
        'Refuse and disconnect — entering a UPI PIN only deducts money' AS option_b,
        'Scan the QR code they send over chat to reverse it' AS option_c,
        'Read out your bank OTP so they can cancel it manually' AS option_d,
        'B' AS correct_option,
        'A UPI PIN is only ever required to authorize outgoing payments, never to receive funds or refunds.' AS explanation,
        'UPI Payment Scams' AS category
    UNION ALL SELECT
        'Which indicator most strongly suggests an email is a phishing attempt?',
        'It arrives during normal working hours',
        'It contains the company logo in the header',
        'It pressures you to act urgently via a misspelled lookalike domain',
        'It is formatted as plain text without images',
        'C',
        'Phishing messages rely on false urgency and deceptive domains to steal credentials.',
        'Phishing Scams'
    UNION ALL SELECT
        'A caller pretending to be from your bank asks for the 6-digit OTP you just received to stop an account block. How should you respond?',
        'Share the OTP after they confirm your name',
        'Read only the first three digits of the OTP',
        'Refuse immediately — legitimate banks never ask for your OTP',
        'Forward the SMS to the caller personal mobile number',
        'C',
        'One-time passwords authorize sensitive logins and transactions. Sharing them gives attackers immediate access.',
        'OTP Scams'
    UNION ALL SELECT
        'A recruiter on a messaging app offers high daily pay for liking online videos but asks for a small registration deposit first. What is this?',
        'A standard freelance onboarding procedure',
        'A verified corporate internship program',
        'A common fake job or task-based scam',
        'A routine background verification charge',
        'C',
        'Legitimate employers never ask candidates to pay upfront fees to apply for a job or earn task payouts.',
        'Fake Job Scams'
    UNION ALL SELECT
        'A close friend suddenly sends a social media DM from a new profile asking for an urgent money transfer. What is the safest first step?',
        'Send half the amount quickly to help them out',
        'Ask for their UPI ID in the same chat window',
        'Call your friend directly on a known phone number to verify',
        'Click the payment link they sent right away',
        'C',
        'Always verify urgent money requests through an independent trusted channel to defeat cloned or hijacked accounts.',
        'Social Media Scams'
    UNION ALL SELECT
        'Before purchasing from an unfamiliar online store offering 85% off brand-new smartphones, what should you verify first?',
        'Domain authenticity, independent reviews, HTTPS, and return policies',
        'Whether the sale countdown timer is nearly finished',
        'Whether the product photos look professional',
        'Whether the checkout page accepts direct wallet transfers only',
        'A',
        'Extreme discounts combined with missing policies or non-reversible payment options are strong indicators of fake stores.',
        'Online Shopping Scams'
    UNION ALL SELECT
        'What primary protection does Multi-Factor Authentication (MFA) provide?',
        'It makes your internet connection faster',
        'It blocks unauthorized logins even if a password is leaked',
        'It removes the need to ever install software updates',
        'It automatically hides your public email address',
        'B',
        'MFA requires an extra verification step beyond your password, sharply reducing account takeover risk.',
        'Password Security'
    UNION ALL SELECT
        'You receive an SMS stating "Is this you in this photo?" with a shortened link from an unknown sender. What should you do?',
        'Open the link in incognito mode to check safely',
        'Forward the message to friends to ask if it is real',
        'Do not click the link — delete the message and block the sender',
        'Reply with your full name to unsubscribe',
        'C',
        'Unknown shortened links commonly hide phishing pages or malware downloads; incognito mode does not protect against them.',
        'Phishing Scams'
    UNION ALL SELECT
        'While troubleshooting a failed payment, a support caller asks you to install a remote screen-sharing app. What should you do?',
        'Install it briefly so they can check your transaction',
        'Decline and contact official customer support inside the payment app',
        'Install it after turning off Wi-Fi temporarily',
        'Share screenshots of your bank PIN screen instead',
        'B',
        'Screen-sharing apps let scammers view OTPs, account balances, and even control your device to approve transfers.',
        'UPI Payment Scams'
    UNION ALL SELECT
        'Which password practice offers the strongest everyday security?',
        'Using one memorable password across all websites',
        'Adding your birth year to the end of your name',
        'Using a unique long passphrase for each account with a password manager',
        'Saving passwords in a public notes document',
        'C',
        'Unique, long passwords stop a breach on one website from compromising your email, banking, or social accounts.',
        'Password Security'
    UNION ALL SELECT
        'An online giveaway post asks you to pay a small "courier fee" on an external link to claim a free laptop. What is the safest action?',
        'Pay the small fee using a debit card quickly',
        'Comment your phone number and home address below the post',
        'Ignore and report the post as a likely giveaway scam',
        'Share the post to 10 groups first to unlock free shipping',
        'C',
        'Fake giveaways collect small fees or personal card details without ever shipping a prize.',
        'Social Media Scams'
    UNION ALL SELECT
        'Which way of visiting an online banking portal is safest?',
        'A shortened link received from an unknown SMS sender',
        'A bookmarked official HTTPS domain typed manually into the browser',
        'A sponsored link containing extra hyphens and misspelled bank words',
        'An attachment named login-portal.html inside an email',
        'B',
        'Manually visiting an official bookmark ensures you avoid spoofed domains and malicious redirect links.',
        'Phishing Scams'
    UNION ALL SELECT
        'Why should you avoid posting a clear photo of your airline boarding pass or government ID on social media?',
        'It lowers the photo quality',
        'It can expose personal data and booking codes useful for identity theft',
        'Social networks charge fees for ID photos',
        'It makes your phone battery drain faster',
        'B',
        'Barcodes and visible ID numbers give attackers personal information to impersonate you or access bookings.',
        'Cyber Privacy'
    UNION ALL SELECT
        'What is the first thing you should do if you accidentally transferred money to a suspected scammer?',
        'Wait several weeks to see if they refund it',
        'Immediately report it to your bank and the official cybercrime helpline/portal',
        'Delete all transaction messages and call logs',
        'Pay a recovery agent on social media who guarantees a refund',
        'B',
        'Fast reporting gives banks and authorities the best chance to freeze fraudulent transfers. Beware of fake recovery agents.',
        'Cybercrime Reporting'
    UNION ALL SELECT
        'A delivery agent calls saying you must share an OTP to cancel an order you never placed. What should you do?',
        'Read out the OTP to cancel the order',
        'Hang up and check your official shopping app order history directly',
        'Send a screenshot of the SMS to the caller',
        'Reply with your delivery address and PIN',
        'B',
        'The OTP could actually be for logging into your account or authorizing a payment, not canceling an order.',
        'OTP Scams'
    UNION ALL SELECT
        'Which mobile app permission is most suspicious for a basic flashlight app?',
        'Flash/camera light control',
        'Access to SMS messages, contacts, and call logs',
        'Keeping the screen awake while open',
        'Basic brightness preference',
        'B',
        'Apps requesting excessive permissions like SMS and contacts may harvest OTPs or personal contact lists.',
        'Cyber Privacy'
    UNION ALL SELECT
        'When shopping online, which payment situation is the biggest red flag?',
        'Multiple secure payment options with buyer protection',
        'Clear refund and warranty policy page',
        'Website insists on wire transfer, crypto, or gift cards only',
        'Verified merchant details and physical support address',
        'C',
        'Scammers favor irreversible payment methods like gift cards and direct transfers because refunds are nearly impossible.',
        'Online Shopping Scams'
    UNION ALL SELECT
        'What should you preserve as evidence before filing a cybercrime report?',
        'Nothing — delete everything immediately',
        'Screenshots, URLs, phone numbers, transaction IDs, and message timestamps',
        'Only your memory of the caller accent',
        'Your personal banking password written on paper',
        'B',
        'Accurate evidence (without sharing your own passwords or OTPs) helps investigators trace fraudulent accounts.',
        'Cybercrime Reporting'
    UNION ALL SELECT
        'Does seeing a padlock (HTTPS) icon in the browser always mean a website is legitimate and scam-free?',
        'Yes — scammers cannot obtain HTTPS certificates',
        'No — HTTPS only encrypts traffic; phishing sites frequently use HTTPS too',
        'Yes — browsers block all scam websites automatically',
        'No — HTTPS only works on mobile phones',
        'B',
        'HTTPS protects data in transit, not website trustworthiness. Always check the exact domain name carefully.',
        'Phishing Scams'
    UNION ALL SELECT
        'What is credential stuffing?',
        'Backing up your passwords inside a safe',
        'Attackers automatically trying leaked email/password pairs across many sites',
        'Typing a long passphrase correctly',
        'Clearing browser cookies once a week',
        'B',
        'Because many people reuse passwords, attackers test leaked combinations from one breach on banking and email sites.',
        'Password Security'
) AS seed_data
WHERE (SELECT COUNT(*) FROM `quiz_questions`) < 20;
