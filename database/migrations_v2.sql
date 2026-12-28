-- =============================================================================
-- CyberShield Enhancement Migration v2 (Additive & Idempotent)
-- Adds tables for alerts, phone reports, community intel, learning progress,
-- security checklist, preferences, evidence metadata, audit logs, and
-- privacy-aware scan activity logs. Does NOT modify or drop existing tables.
-- =============================================================================

USE `cybercrime_db`;
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS `scam_alerts` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `title` VARCHAR(200) NOT NULL,
    `category` VARCHAR(80) NOT NULL,
    `severity` ENUM('low', 'medium', 'high', 'critical') NOT NULL DEFAULT 'medium',
    `source_name` VARCHAR(160) NOT NULL,
    `source_url` VARCHAR(500) NULL DEFAULT NULL,
    `summary` TEXT NOT NULL,
    `precautions` TEXT NOT NULL,
    `published_at` DATE NOT NULL,
    `is_verified` TINYINT(1) NOT NULL DEFAULT 1,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_scam_alerts_category` (`category`),
    KEY `idx_scam_alerts_severity` (`severity`),
    KEY `idx_scam_alerts_published_at` (`published_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `phone_reports` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` INT UNSIGNED NOT NULL,
    `phone_number` VARCHAR(30) NOT NULL,
    `normalized_phone` VARCHAR(20) NOT NULL,
    `country_code` VARCHAR(8) NOT NULL DEFAULT '+91',
    `category` VARCHAR(80) NOT NULL,
    `description` TEXT NOT NULL,
    `status` ENUM('unverified', 'under_review', 'flagged', 'dismissed') NOT NULL DEFAULT 'unverified',
    `abuse_flags` INT UNSIGNED NOT NULL DEFAULT 0,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_phone_reports_user_num` (`user_id`, `normalized_phone`),
    KEY `idx_phone_reports_normalized` (`normalized_phone`),
    KEY `idx_phone_reports_category` (`category`),
    KEY `idx_phone_reports_status` (`status`),
    CONSTRAINT `fk_phone_reports_user`
        FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `community_posts` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` INT UNSIGNED NOT NULL,
    `title` VARCHAR(180) NOT NULL,
    `category` VARCHAR(80) NOT NULL,
    `description` TEXT NOT NULL,
    `scam_pattern` VARCHAR(300) NULL DEFAULT NULL,
    `status` ENUM('pending', 'approved', 'flagged', 'removed') NOT NULL DEFAULT 'pending',
    `helpful_votes` INT UNSIGNED NOT NULL DEFAULT 0,
    `abuse_reports` INT UNSIGNED NOT NULL DEFAULT 0,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_community_posts_user` (`user_id`),
    KEY `idx_community_posts_category` (`category`),
    KEY `idx_community_posts_status` (`status`),
    KEY `idx_community_posts_created_at` (`created_at`),
    CONSTRAINT `fk_community_posts_user`
        FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `user_learning_progress` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` INT UNSIGNED NOT NULL,
    `awareness_content_id` INT UNSIGNED NOT NULL,
    `completed` TINYINT(1) NOT NULL DEFAULT 0,
    `bookmarked` TINYINT(1) NOT NULL DEFAULT 0,
    `level` ENUM('beginner', 'intermediate', 'advanced') NOT NULL DEFAULT 'beginner',
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_learning_user_content` (`user_id`, `awareness_content_id`),
    KEY `idx_learning_user` (`user_id`),
    CONSTRAINT `fk_learning_user`
        FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_learning_content`
        FOREIGN KEY (`awareness_content_id`) REFERENCES `awareness_content` (`id`)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `security_checklist_items` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` INT UNSIGNED NOT NULL,
    `item_key` VARCHAR(80) NOT NULL,
    `completed` TINYINT(1) NOT NULL DEFAULT 0,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_checklist_user_item` (`user_id`, `item_key`),
    KEY `idx_checklist_user` (`user_id`),
    CONSTRAINT `fk_checklist_user`
        FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `user_preferences` (
    `user_id` INT UNSIGNED NOT NULL,
    `country` VARCHAR(60) NOT NULL DEFAULT 'India',
    `email_alerts` TINYINT(1) NOT NULL DEFAULT 1,
    `scam_alert_notifications` TINYINT(1) NOT NULL DEFAULT 1,
    `share_anonymized_stats` TINYINT(1) NOT NULL DEFAULT 0,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`user_id`),
    CONSTRAINT `fk_user_prefs_user`
        FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `admin_audit_logs` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `admin_user_id` INT UNSIGNED NOT NULL,
    `action` VARCHAR(100) NOT NULL,
    `target_type` VARCHAR(60) NOT NULL,
    `target_id` VARCHAR(60) NULL DEFAULT NULL,
    `details` VARCHAR(500) NULL DEFAULT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_audit_admin` (`admin_user_id`),
    KEY `idx_audit_created_at` (`created_at`),
    CONSTRAINT `fk_audit_admin_user`
        FOREIGN KEY (`admin_user_id`) REFERENCES `users` (`id`)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `report_evidence_files` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `report_id` INT UNSIGNED NOT NULL,
    `user_id` INT UNSIGNED NOT NULL,
    `stored_filename` VARCHAR(160) NOT NULL,
    `original_filename` VARCHAR(255) NOT NULL,
    `mime_type` VARCHAR(100) NOT NULL,
    `size_bytes` INT UNSIGNED NOT NULL,
    `sha256_hash` CHAR(64) NOT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_evidence_report` (`report_id`),
    CONSTRAINT `fk_evidence_report`
        FOREIGN KEY (`report_id`) REFERENCES `scam_reports` (`id`)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_evidence_user`
        FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `scan_activity_logs` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` INT UNSIGNED NOT NULL,
    `scan_type` ENUM('email', 'sms', 'qr', 'url', 'leakage') NOT NULL,
    `risk_level` VARCHAR(30) NOT NULL,
    `risk_score` TINYINT UNSIGNED NULL DEFAULT NULL,
    `summary_label` VARCHAR(180) NOT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_scan_logs_user` (`user_id`),
    KEY `idx_scan_logs_type` (`scan_type`),
    KEY `idx_scan_logs_created_at` (`created_at`),
    CONSTRAINT `fk_scan_logs_user`
        FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed clearly sourced educational advisories from official public guidance
INSERT IGNORE INTO `scam_alerts`
    (`title`, `category`, `severity`, `source_name`, `source_url`, `summary`, `precautions`, `published_at`, `is_verified`)
VALUES
    (
        'UPI Collect Request & QR Code Refund Traps',
        'UPI/Payment Fraud',
        'high',
        'NPCI & RBI Consumer Awareness',
        'https://www.npci.org.in/',
        'Scammers send UPI collect requests or QR codes claiming you will receive a refund, cashback, or buyer payment. Entering a UPI PIN always debits money — never credits it.',
        'Never enter your UPI PIN to receive money. Verify buyer/seller identity independently. Report unauthorized debits immediately on 1930 or cybercrime.gov.in.',
        '2026-11-15',
        1
    ),
    (
        'Fake KYC Suspension & Bank Impersonation SMS',
        'Phishing',
        'critical',
        'RBI Kehta Hai Advisory',
        'https://rbikehtahai.rbi.org.in/',
        'Urgent SMS and email messages claim your bank account, PAN, or SIM card will be blocked within hours unless you click a short link or share an OTP.',
        'Never click shortened links in urgent banking messages. Call the number printed on the back of your card or open your official banking app directly.',
        '2026-11-22',
        1
    ),
    (
        'Work-From-Home Task & Telegram Job Scams',
        'Fake Job Offers',
        'high',
        'I4C / National Cyber Crime Portal',
        'https://cybercrime.gov.in/',
        'Attackers lure job seekers with easy daily tasks (liking videos, rating hotels) offering small initial payouts before demanding prepaid deposits for larger returns.',
        'Legitimate employers never ask candidates to pay registration or task-unlock fees. Block unknown recruiters requesting Telegram/WhatsApp prepaid transfers.',
        '2026-12-01',
        1
    ),
    (
        'Digital Arrest & Law Enforcement Impersonation Calls',
        'Impersonation',
        'critical',
        'I4C / MHA Public Advisory',
        'https://cybercrime.gov.in/',
        'Fraudsters pose as police, CBI, customs, or telecom officers on video calls claiming your parcel or ID is tied to a crime and demand immediate transfer to a verification account.',
        'No law enforcement agency conducts arrests or demands bail transfers over Skype/WhatsApp video calls. Disconnect immediately and call 1930.',
        '2026-12-08',
        1
    ),
    (
        'Hijacked Social Media Accounts Requesting Emergency Cash',
        'Social Media Scams',
        'medium',
        'CERT-In General Advisory',
        'https://www.cert-in.org.in/',
        'Compromised Instagram/WhatsApp accounts message friends asking for urgent medical or travel transfers via UPI or gift cards.',
        'Always verify urgent money requests via a direct voice call to a previously saved number. Enable two-step verification on messaging apps.',
        '2026-12-12',
        1
    ),
    (
        'Malicious APK Files Disguised as Delivery or Challan Updates',
        'Malicious Links',
        'high',
        'CERT-In Mobile Security Guidance',
        'https://www.cert-in.org.in/',
        'SMS messages referencing courier delays, electricity bills, or traffic challans trick users into installing APK files that steal SMS OTPs and banking credentials.',
        'Install apps exclusively from official app stores. Never sideload APK files sent via SMS, email, or messaging apps.',
        '2026-12-18',
        1
    );
