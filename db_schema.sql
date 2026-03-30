-- ══════════════════════════════════════════════════════
-- BlackKalpak Barbershop — Database Schema
-- SQLite compatible
-- ══════════════════════════════════════════════════════

-- Drop tables if exist (for fresh setup)
DROP TABLE IF EXISTS bookings;

-- Create bookings table
CREATE TABLE bookings (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id         TEXT,
    name            TEXT    NOT NULL,
    phone           TEXT    NOT NULL,
    service         TEXT    NOT NULL,
    service_price   INTEGER NOT NULL DEFAULT 0,
    service_duration INTEGER NOT NULL DEFAULT 0,
    booking_time    DATETIME NOT NULL,
    status          TEXT    NOT NULL DEFAULT 'pending'
                    CHECK(status IN ('pending', 'confirmed', 'cancelled')),
    notes           TEXT,
    created_at      DATETIME NOT NULL DEFAULT (datetime('now')),
    updated_at      DATETIME NOT NULL DEFAULT (datetime('now'))
);

-- Indexes for performance
CREATE INDEX idx_bookings_status      ON bookings(status);
CREATE INDEX idx_bookings_booking_time ON bookings(booking_time);
CREATE INDEX idx_bookings_user_id     ON bookings(user_id);
CREATE INDEX idx_bookings_created_at  ON bookings(created_at);
CREATE INDEX idx_bookings_updated_at  ON bookings(updated_at);

-- Trigger: auto-update updated_at on row update
CREATE TRIGGER update_bookings_updated_at
    AFTER UPDATE ON bookings
    FOR EACH ROW
BEGIN
    UPDATE bookings SET updated_at = datetime('now') WHERE id = OLD.id;
END;

-- Sample data (remove in production)
INSERT INTO bookings (user_id, name, phone, service, service_price, service_duration, booking_time, status, notes)
VALUES
    ('12345678', 'Jasur Karimov',  '+998901234567', 'Soch kesish', 100000, 45, datetime('now', '+1 day', '10:00:00'), 'pending',   'Iltimos tez bo''lsin'),
    ('87654321', 'Bobur Toshmatov','+998901111111', 'Kompleks',    150000, 60, datetime('now', '+1 day', '11:00:00'), 'confirmed', NULL),
    (NULL,       'Sherzod Aliyev', '+998902222222', 'Saqol olish',  70000, 30, datetime('now', '+2 day', '14:00:00'), 'pending',   NULL),
    ('11111111', 'Timur Nazarov',  '+998903333333', 'Soch kesish', 100000, 45, datetime('now', '-1 day', '09:00:00'), 'confirmed', NULL),
    ('22222222', 'Eldor Yusupov',  '+998904444444', 'Kompleks',    150000, 60, datetime('now', '-2 day', '15:00:00'), 'cancelled', 'Mijoz o''zi bekor qildi');

-- ══════════════════════════════════════════════════════
-- Queries for admin analytics
-- ══════════════════════════════════════════════════════

-- Get today's bookings
-- SELECT * FROM bookings WHERE date(booking_time) = date('now') ORDER BY booking_time;

-- Get stats
-- SELECT
--     COUNT(*) as total,
--     SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) as pending,
--     SUM(CASE WHEN status='confirmed' THEN 1 ELSE 0 END) as confirmed,
--     SUM(CASE WHEN status='cancelled' THEN 1 ELSE 0 END) as cancelled,
--     SUM(CASE WHEN date(booking_time)=date('now') THEN 1 ELSE 0 END) as today,
--     SUM(CASE WHEN status='confirmed' THEN service_price ELSE 0 END) as revenue
-- FROM bookings;

-- Get revenue by service
-- SELECT service, COUNT(*) as count, SUM(service_price) as revenue
-- FROM bookings WHERE status='confirmed'
-- GROUP BY service ORDER BY revenue DESC;
