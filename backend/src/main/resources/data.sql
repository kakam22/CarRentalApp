-- =========================
-- CUSTOMERS
-- =========================

-- Passwords are BCrypt hashes (NFR-S1). The test users' password is: password123
MERGE INTO customer (user_id, first_name, last_name, email, phone, password)
KEY(user_id)
VALUES
(1, 'John', 'Doe', 'john@example.com', '+45 12 34 56 78', '$2a$10$aO2mQGsJlFUM0nL/QoeY4eAT/RY3.poJebcLnnVilHieMM.UxnpD2'),
(2, 'Jane', 'Smith', 'jane@example.com', NULL, '$2a$10$aO2mQGsJlFUM0nL/QoeY4eAT/RY3.poJebcLnnVilHieMM.UxnpD2'),
(3, 'Michael', 'Johnson', 'michael@example.com', NULL, '$2a$10$aO2mQGsJlFUM0nL/QoeY4eAT/RY3.poJebcLnnVilHieMM.UxnpD2');


-- =========================
-- LOCATIONS
-- =========================

MERGE INTO location (location_id, name, address, city, country)
KEY(location_id)
VALUES
(1, 'Odense Central', 'Ostre Stationsvej 27', 'Odense', 'Denmark'),
(2, 'Copenhagen Airport', 'Lufthavnsboulevarden 6', 'Copenhagen', 'Denmark'),
(3, 'Aarhus Central', 'Banegardspladsen 1', 'Aarhus', 'Denmark');


-- =========================
-- VEHICLES
-- =========================

MERGE INTO vehicle
(vehicle_id, make, model, license_plate, type, transmission, fuel, daily_rate, status, location_id)
KEY(vehicle_id)
VALUES
(1, 'Toyota', 'Yaris', 'AB12345', 'ECONOMY', 'MANUAL', 'DIESEL', 350.00, 'AVAILABLE', 1),
(2, 'BMW', 'X5', 'CD67890', 'SUV', 'AUTOMATIC', 'DIESEL', 950.00, 'RENTED', 1),
(3, 'Mercedes-Benz', 'C-Class', 'EF11223', 'LUXURY', 'AUTOMATIC', 'PETROL', 850.00, 'AVAILABLE', 2),
(4, 'Volkswagen', 'Transporter', 'GH44556', 'VAN', 'MANUAL', 'DIESEL', 700.00, 'RESERVED', 3),
(5, 'Tesla', 'Model 3', 'IJ77889', 'ELECTRIC', 'AUTOMATIC', 'ELECTRIC', 650.00, 'MAINTENANCE', 2),
-- More sample cars so the list is not empty (all available)
(6, 'Volkswagen', 'Golf', 'KL10203', 'ECONOMY', 'MANUAL', 'PETROL', 395.00, 'AVAILABLE', 1),
(7, 'Peugeot', '208', 'MN20304', 'ECONOMY', 'MANUAL', 'PETROL', 325.00, 'AVAILABLE', 2),
(8, 'Skoda', 'Octavia Combi', 'OP30405', 'ECONOMY', 'MANUAL', 'DIESEL', 450.00, 'AVAILABLE', 3),
(9, 'Toyota', 'Corolla Hybrid', 'QR40506', 'ECONOMY', 'AUTOMATIC', 'HYBRID', 475.00, 'AVAILABLE', 1),
(10, 'Volvo', 'XC60', 'ST50607', 'SUV', 'AUTOMATIC', 'HYBRID', 895.00, 'AVAILABLE', 2),
(11, 'Kia', 'Sportage', 'UV60708', 'SUV', 'MANUAL', 'DIESEL', 650.00, 'AVAILABLE', 3),
(12, 'Audi', 'A6', 'WX70809', 'LUXURY', 'AUTOMATIC', 'DIESEL', 1150.00, 'AVAILABLE', 1),
(13, 'BMW', '5 Series', 'YZ80910', 'LUXURY', 'AUTOMATIC', 'PETROL', 1250.00, 'AVAILABLE', 2),
(14, 'Tesla', 'Model Y', 'AC91011', 'ELECTRIC', 'AUTOMATIC', 'ELECTRIC', 800.00, 'AVAILABLE', 1),
(15, 'Volkswagen', 'ID.4', 'BD12131', 'ELECTRIC', 'AUTOMATIC', 'ELECTRIC', 700.00, 'AVAILABLE', 3),
(16, 'Ford', 'Transit Custom', 'CE13141', 'VAN', 'MANUAL', 'DIESEL', 750.00, 'AVAILABLE', 2),
(17, 'Mercedes-Benz', 'Vito', 'DF14151', 'VAN', 'AUTOMATIC', 'DIESEL', 850.00, 'AVAILABLE', 1);


-- =========================
-- RESERVATIONS
-- =========================

MERGE INTO reservation
(reservation_id, customer_id, vehicle_id,
 pickup_location_id, return_location_id,
 pickup_date, return_date, reservation_status)
KEY(reservation_id)
VALUES
(1, 1, 2, 1, 1, DATE '2026-11-08', DATE '2026-11-12', 'CONFIRMED'),
(2, 2, 3, 2, 1, DATE '2026-10-01', DATE '2026-10-04', 'CONFIRMED'),
(3, 3, 4, 3, 3, DATE '2026-11-15', DATE '2026-11-18', 'PENDING');


-- =========================
-- RENTALS
-- =========================

MERGE INTO rental
(rental_id, reservation_id, vehicle_id,
 pickup_location_id, return_location_id,
 start_date, end_date, total_cost, status)
KEY(rental_id)
VALUES
(1, 1, 2, 1, 1, DATE '2026-11-08', DATE '2026-11-12', 3800.00, 'ACTIVE'),
(2, 2, 3, 2, 1, DATE '2026-10-01', DATE '2026-10-04', 2550.00, 'COMPLETED');


-- =========================
-- PAYMENTS
-- =========================

MERGE INTO payment
(payment_id, rental_id, amount, payment_date, method, status)
KEY(payment_id)
VALUES
(1, 1, 3800.00, DATE '2026-11-08', 'CREDIT_CARD', 'PAID'),
(2, 2, 2550.00, DATE '2026-10-01', 'PAYPAL', 'PAID');


-- =========================
-- RESTART IDENTITY SEQUENCES
-- Prevents unique constraint collisions with auto-generated IDs
-- =========================

ALTER TABLE customer ALTER COLUMN user_id RESTART WITH 100;
ALTER TABLE location ALTER COLUMN location_id RESTART WITH 100;
ALTER TABLE vehicle ALTER COLUMN vehicle_id RESTART WITH 100;
ALTER TABLE reservation ALTER COLUMN reservation_id RESTART WITH 100;
ALTER TABLE rental ALTER COLUMN rental_id RESTART WITH 100;
ALTER TABLE payment ALTER COLUMN payment_id RESTART WITH 100;
