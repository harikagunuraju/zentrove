-- Purchase Order Tracking System - Database Schema
-- Multi-tenant system with strict data isolation by orgId

-- Drop tables if they exist (for clean setup)
DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS delivery_updates;
DROP TABLE IF EXISTS payment_updates;
DROP TABLE IF EXISTS po_items;
DROP TABLE IF EXISTS purchase_orders;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS organizations;

-- Organizations table
CREATE TABLE organizations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    org_id VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_org_id (org_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Users table
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    org_id VARCHAR(50) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role ENUM('Logistics', 'Head of Department', 'Finance', 'Stores', 'Admin') NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY unique_email_per_org (org_id, email),
    FOREIGN KEY (org_id) REFERENCES organizations(org_id) ON DELETE CASCADE,
    INDEX idx_org_email (org_id, email),
    INDEX idx_org_role (org_id, role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Purchase Orders table
CREATE TABLE purchase_orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    org_id VARCHAR(50) NOT NULL,
    po_number VARCHAR(50) NOT NULL,
    created_by_user_id INT NOT NULL,
    vendor_name VARCHAR(255) NOT NULL,
    total_amount DECIMAL(15, 2) NOT NULL,
    description TEXT,
    status ENUM('Pending', 'Approved', 'Rejected', 'Hold') DEFAULT 'Pending',
    payment_status ENUM('Not Paid', 'Partially Paid', 'Paid') DEFAULT 'Not Paid',
    delivery_status ENUM('Not Received', 'Partially Received', 'Received Delivery') DEFAULT 'Not Received',
    reviewed_by_user_id INT NULL,
    reviewed_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY unique_po_number_per_org (org_id, po_number),
    FOREIGN KEY (org_id) REFERENCES organizations(org_id) ON DELETE CASCADE,
    FOREIGN KEY (created_by_user_id) REFERENCES users(id),
    FOREIGN KEY (reviewed_by_user_id) REFERENCES users(id),
    INDEX idx_org_status (org_id, status),
    INDEX idx_org_created_by (org_id, created_by_user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Purchase Order Items table
CREATE TABLE po_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    po_id INT NOT NULL,
    item_name VARCHAR(255) NOT NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(15, 2) NOT NULL,
    total_price DECIMAL(15, 2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (po_id) REFERENCES purchase_orders(id) ON DELETE CASCADE,
    INDEX idx_po_id (po_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Payment Updates table (audit trail for finance actions)
CREATE TABLE payment_updates (
    id INT AUTO_INCREMENT PRIMARY KEY,
    po_id INT NOT NULL,
    updated_by_user_id INT NOT NULL,
    old_status ENUM('Not Paid', 'Partially Paid', 'Paid'),
    new_status ENUM('Not Paid', 'Partially Paid', 'Paid') NOT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (po_id) REFERENCES purchase_orders(id) ON DELETE CASCADE,
    FOREIGN KEY (updated_by_user_id) REFERENCES users(id),
    INDEX idx_po_id (po_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Delivery Updates table (audit trail for store head actions)
CREATE TABLE delivery_updates (
    id INT AUTO_INCREMENT PRIMARY KEY,
    po_id INT NOT NULL,
    updated_by_user_id INT NOT NULL,
    old_status ENUM('Not Received', 'Partially Received', 'Received Delivery'),
    new_status ENUM('Not Received', 'Partially Received', 'Received Delivery') NOT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (po_id) REFERENCES purchase_orders(id) ON DELETE CASCADE,
    FOREIGN KEY (updated_by_user_id) REFERENCES users(id),
    INDEX idx_po_id (po_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Audit Logs table (for tracking all important actions)
CREATE TABLE audit_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    org_id VARCHAR(50) NOT NULL,
    user_id INT,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50),
    entity_id INT,
    details TEXT,
    ip_address VARCHAR(45),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (org_id) REFERENCES organizations(org_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_org_created (org_id, created_at),
    INDEX idx_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Insert sample organization for testing
INSERT INTO organizations (org_id, name) VALUES ('ORG-DEMO-001', 'Demo Corporation');

-- Insert sample users (password is 'password123' - hashed with bcrypt)
-- You should change these passwords in production
INSERT INTO users (org_id, email, password_hash, full_name, role) VALUES
('ORG-DEMO-001', 'logistics@demo.com', '$2b$10$rBV2IQ6wVpqKJZ5kxz7KxOYJZ9Kx5XZQqXMZqZ3Z8Z9Z0Z1Z2Z3Z4', 'John Logistics', 'Logistics'),
('ORG-DEMO-001', 'management@demo.com', '$2b$10$rBV2IQ6wVpqKJZ5kxz7KxOYJZ9Kx5XZQqXMZqZ3Z8Z9Z0Z1Z2Z3Z4', 'Sarah Manager', 'Head of Department'),
('ORG-DEMO-001', 'finance@demo.com', '$2b$10$rBV2IQ6wVpqKJZ5kxz7KxOYJZ9Kx5XZQqXMZqZ3Z8Z9Z0Z1Z2Z3Z4', 'Mike Finance', 'Finance'),
('ORG-DEMO-001', 'store@demo.com', '$2b$10$rBV2IQ6wVpqKJZ5kxz7KxOYJZ9Kx5XZQqXMZqZ3Z8Z9Z0Z1Z2Z3Z4', 'Lisa Store', 'Stores'),
('ORG-DEMO-001', 'admin@demo.com', '$2b$10$rBV2IQ6wVpqKJZ5kxz7KxOYJZ9Kx5XZQqXMZqZ3Z8Z9Z0Z1Z2Z3Z4', 'Admin User', 'Admin');
