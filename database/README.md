# Database Documentation — `cybercrime_db`

MySQL 8.0+ database schema and safe sample seed data for the **Cybercrime Awareness and Online Scam Prevention Platform** (Phase 3).

## Files

- `schema.sql` — Creates the `cybercrime_db` database (`InnoDB`, `utf8mb4_unicode_ci`) and all 6 relational tables with primary keys, foreign keys, `CHECK` constraints, unique constraints, and indexes.
- `seed.sql` — Inserts safe sample data for all 6 awareness categories and 12 educational quiz questions. Contains **no** plain-text passwords, real personal data, or admin credentials.

## Database Tables

| Table | Purpose | Key Constraints & Relationships |
| --- | --- | --- |
| `users` | Registered user/admin accounts | `PK (id)`, `UNIQUE (email)`, `role ENUM('user','admin')` |
| `scam_reports` | User-submitted scam incident reports | `PK (id)`, `FK (user_id → users.id) ON DELETE CASCADE`, `status ENUM('pending','reviewed','resolved')` |
| `url_analysis` | URL check history & risk results | `PK (id)`, `FK (user_id → users.id) ON DELETE CASCADE`, `risk_level ENUM('safe','suspicious','unknown')`, `risk_score 0..100` |
| `quiz_questions` | Multiple-choice safety quiz bank | `PK (id)`, `correct_option ENUM('A','B','C','D')`, indexed `category` |
| `quiz_attempts` | Completed quiz scores per user | `PK (id)`, `FK (user_id → users.id) ON DELETE CASCADE`, score & count `CHECK` constraints |
| `awareness_content` | Educational scam awareness guides | `PK (id)`, `UNIQUE (title, category)`, indexed `category` |

## Security Notes

- `users.password_hash` is sized (`VARCHAR(255)`) to store modern password hashes such as **Argon2id** or **bcrypt**. Never store plain-text passwords.
- `seed.sql` intentionally omits user/admin rows so no default credentials exist. Accounts will be created through the FastAPI backend in Phase 4.
- Foreign keys use `ON DELETE CASCADE ON UPDATE CASCADE` to prevent orphan records in child tables (`scam_reports`, `url_analysis`, `quiz_attempts`).

## How to Set Up Using MySQL Workbench

### 1. Open MySQL Workbench & Connect
1. Launch **MySQL Workbench**.
2. Click your local MySQL server connection (e.g., **Local instance MySQL80**).
3. Enter your MySQL password when prompted to open the SQL Editor.

### 2. Create the Database & Tables (`schema.sql`)
1. Go to **File → Open SQL Script...** and select `database/schema.sql`.
2. Click the **Execute** button (lightning bolt icon) or press `Ctrl + Shift + Enter`.
3. Confirm in the **Action Output** panel that all statements succeeded with green checkmarks.
4. Click the **Refresh** icon in the **Schemas** sidebar on the left — `cybercrime_db` will appear with all 6 tables inside **Tables**.

### 3. Insert Safe Sample Data (`seed.sql`)
1. Go to **File → Open SQL Script...** and select `database/seed.sql`.
2. Click the **Execute** button (lightning bolt icon) or press `Ctrl + Shift + Enter`.
3. Verify the **Action Output** shows `6 row(s) affected` for `awareness_content` and `12 row(s) affected` for `quiz_questions`.

### (Optional) Run via MySQL CLI

```powershell
mysql -u root -p < "c:\Users\hp\Desktop\CODE HACK\database\schema.sql"
mysql -u root -p < "c:\Users\hp\Desktop\CODE HACK\database\seed.sql"
```

## How to Verify All Tables & Seed Data

Run these verification queries in a new MySQL Workbench query tab:

```sql
USE cybercrime_db;

-- 1. List all tables
SHOW TABLES;

-- 2. Inspect table structures & foreign keys
DESCRIBE users;
DESCRIBE scam_reports;
DESCRIBE url_analysis;
DESCRIBE quiz_questions;
DESCRIBE quiz_attempts;
DESCRIBE awareness_content;

-- 3. Confirm InnoDB engine & utf8mb4 collation
SELECT TABLE_NAME, ENGINE, TABLE_COLLATION
FROM INFORMATION_SCHEMA.TABLES
WHERE TABLE_SCHEMA = 'cybercrime_db'
ORDER BY TABLE_NAME;

-- 4. Confirm foreign key constraints
SELECT TABLE_NAME, CONSTRAINT_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'cybercrime_db'
  AND REFERENCED_TABLE_NAME IS NOT NULL;

-- 5. Confirm seeded row counts
SELECT 'awareness_content' AS table_name, COUNT(*) AS row_count FROM awareness_content
UNION ALL
SELECT 'quiz_questions', COUNT(*) FROM quiz_questions
UNION ALL
SELECT 'users', COUNT(*) FROM users;
```

Expected seeded row counts:
- `awareness_content`: **6** rows (Phishing, UPI, OTP, Fake Job, Social Media, Online Shopping)
- `quiz_questions`: **12** rows
- `users`: **0** rows (no hardcoded credentials)
