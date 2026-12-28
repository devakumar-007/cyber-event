-- =============================================================================
-- Cybercrime Awareness and Online Scam Prevention Platform
-- Database Schema (MySQL 8.0+ / InnoDB / utf8mb4)
-- Phase 3: Database Design
-- =============================================================================

CREATE DATABASE IF NOT EXISTS `cybercrime_db`
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE `cybercrime_db`;

-- Ensure consistent engine and character set for this session
SET default_storage_engine = InnoDB;
SET NAMES utf8mb4;

-- =============================================================================
-- 1. users
-- Stores registered user and admin accounts.
-- Passwords MUST always be stored as strong hashes (e.g., Argon2id or bcrypt).
-- =============================================================================
CREATE TABLE IF NOT EXISTS `users` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `full_name` VARCHAR(120) NOT NULL,
    `email` VARCHAR(255) NOT NULL,
    `password_hash` VARCHAR(255) NOT NULL,
    `role` ENUM('user', 'admin') NOT NULL DEFAULT 'user',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_users_email` (`email`),
    KEY `idx_users_role` (`role`),
    KEY `idx_users_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 2. scam_reports
-- Stores user-submitted scam incident reports.
-- =============================================================================
CREATE TABLE IF NOT EXISTS `scam_reports` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` INT UNSIGNED NOT NULL,
    `scam_type` VARCHAR(100) NOT NULL,
    `website_url` VARCHAR(500) NULL DEFAULT NULL,
    `phone_number` VARCHAR(30) NULL DEFAULT NULL,
    `description` TEXT NOT NULL,
    `incident_date` DATE NOT NULL,
    `status` ENUM('pending', 'reviewed', 'resolved') NOT NULL DEFAULT 'pending',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_scam_reports_user_id` (`user_id`),
    KEY `idx_scam_reports_scam_type` (`scam_type`),
    KEY `idx_scam_reports_status` (`status`),
    KEY `idx_scam_reports_incident_date` (`incident_date`),
    KEY `idx_scam_reports_created_at` (`created_at`),
    CONSTRAINT `fk_scam_reports_user`
        FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 3. url_analysis
-- Stores URL inspection history and risk scoring results for users.
-- =============================================================================
CREATE TABLE IF NOT EXISTS `url_analysis` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` INT UNSIGNED NOT NULL,
    `submitted_url` VARCHAR(2048) NOT NULL,
    `risk_level` ENUM('safe', 'suspicious', 'unknown') NOT NULL DEFAULT 'unknown',
    `risk_score` TINYINT UNSIGNED NOT NULL DEFAULT 0,
    `analysis_reason` TEXT NULL DEFAULT NULL,
    `analyzed_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_url_analysis_user_id` (`user_id`),
    KEY `idx_url_analysis_risk_level` (`risk_level`),
    KEY `idx_url_analysis_analyzed_at` (`analyzed_at`),
    KEY `idx_url_analysis_submitted_url` (`submitted_url`(255)),
    CONSTRAINT `chk_url_analysis_risk_score`
        CHECK (`risk_score` BETWEEN 0 AND 100),
    CONSTRAINT `fk_url_analysis_user`
        FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 4. quiz_questions
-- Stores multiple-choice questions for the Cyber Safety Quiz.
-- =============================================================================
CREATE TABLE IF NOT EXISTS `quiz_questions` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `question` TEXT NOT NULL,
    `option_a` VARCHAR(500) NOT NULL,
    `option_b` VARCHAR(500) NOT NULL,
    `option_c` VARCHAR(500) NOT NULL,
    `option_d` VARCHAR(500) NOT NULL,
    `correct_option` ENUM('A', 'B', 'C', 'D') NOT NULL,
    `explanation` TEXT NOT NULL,
    `category` VARCHAR(100) NOT NULL,
    PRIMARY KEY (`id`),
    KEY `idx_quiz_questions_category` (`category`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 5. quiz_attempts
-- Stores completed quiz attempt summaries per user.
-- =============================================================================
CREATE TABLE IF NOT EXISTS `quiz_attempts` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` INT UNSIGNED NOT NULL,
    `total_questions` SMALLINT UNSIGNED NOT NULL,
    `correct_answers` SMALLINT UNSIGNED NOT NULL,
    `score` DECIMAL(5, 2) NOT NULL,
    `completed_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_quiz_attempts_user_id` (`user_id`),
    KEY `idx_quiz_attempts_score` (`score`),
    KEY `idx_quiz_attempts_completed_at` (`completed_at`),
    CONSTRAINT `chk_quiz_attempts_total_positive`
        CHECK (`total_questions` > 0),
    CONSTRAINT `chk_quiz_attempts_correct_range`
        CHECK (`correct_answers` <= `total_questions`),
    CONSTRAINT `chk_quiz_attempts_score_range`
        CHECK (`score` BETWEEN 0.00 AND 100.00),
    CONSTRAINT `fk_quiz_attempts_user`
        FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- 6. awareness_content
-- Stores educational guides covering common cybercrime and online scam types.
-- =============================================================================
CREATE TABLE IF NOT EXISTS `awareness_content` (
    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
    `title` VARCHAR(180) NOT NULL,
    `category` VARCHAR(100) NOT NULL,
    `description` VARCHAR(500) NOT NULL,
    `content` LONGTEXT NOT NULL,
    `image_url` VARCHAR(500) NULL DEFAULT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_awareness_content_title_category` (`title`, `category`),
    KEY `idx_awareness_content_category` (`category`),
    KEY `idx_awareness_content_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
