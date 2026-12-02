-- ============================================
-- FIELD FORCE PRO - ENTERPRISE DATABASE SCHEMA
-- ============================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================
-- USERS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name VARCHAR(100) NOT NULL,
    mobile VARCHAR(15),

    email VARCHAR(255) UNIQUE NOT NULL,
    password TEXT,

    role VARCHAR(20)
        CHECK (role IN ('admin', 'employee')),

    territory TEXT,

    home_lat DOUBLE PRECISION,
    home_lng DOUBLE PRECISION,

    requires_password_change BOOLEAN DEFAULT TRUE,

    flag_status CHAR(1) DEFAULT '1'
        CHECK (flag_status IN ('0', '1')),

    created_by TEXT,
    updated_by TEXT,
    deleted_by TEXT,

    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ
);

-- ============================================
-- USERS AUDIT TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS users_audit (
    audit_id BIGSERIAL PRIMARY KEY,

    users_id TEXT,

    operation_type VARCHAR(10),

    old_data JSONB,
    new_data JSONB,

    changed_by TEXT,

    ip_address TEXT,
    device_info TEXT,

    changed_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- ATTENDANCE TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS attendance (
    id BIGSERIAL PRIMARY KEY,

    employee_id UUID
        REFERENCES users(id)
        ON DELETE CASCADE,

    check_in_time TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    check_out_time TIMESTAMPTZ,

    check_in_lat DOUBLE PRECISION,
    check_in_lng DOUBLE PRECISION,

    route_data JSONB DEFAULT '[]'::jsonb,

    flag_status CHAR(1) DEFAULT '1'
        CHECK (flag_status IN ('0', '1')),

    created_by TEXT,
    updated_by TEXT,
    deleted_by TEXT,

    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ
);

-- ============================================
-- ATTENDANCE AUDIT TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS attendance_audit (
    audit_id BIGSERIAL PRIMARY KEY,

    attendance_id BIGINT,

    operation_type VARCHAR(10),

    old_data JSONB,
    new_data JSONB,

    changed_by TEXT,

    ip_address TEXT,
    device_info TEXT,

    changed_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- SHOPS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS shops (
    id BIGSERIAL PRIMARY KEY,

    employee_id UUID
        REFERENCES users(id)
        ON DELETE SET NULL,

    shop_name TEXT NOT NULL,
    owner_name TEXT NOT NULL,

    phone VARCHAR(15),

    address TEXT,
    city VARCHAR(100),
    state VARCHAR(100),
    pincode VARCHAR(10),

    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,

    selfie_with_shop_image TEXT,

    flag_status CHAR(1) DEFAULT '1'
        CHECK (flag_status IN ('0', '1')),

    created_by TEXT,
    updated_by TEXT,
    deleted_by TEXT,

    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ
);

-- ============================================
-- SHOPS AUDIT TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS shops_audit (
    audit_id BIGSERIAL PRIMARY KEY,

    shop_id BIGINT,

    operation_type VARCHAR(10),

    old_data JSONB,
    new_data JSONB,

    changed_by TEXT,

    ip_address TEXT,
    device_info TEXT,

    changed_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- ORDERS TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS orders (
    id BIGSERIAL PRIMARY KEY,

    employee_id UUID
        REFERENCES users(id)
        ON DELETE SET NULL,

    shop_id BIGINT
        REFERENCES shops(id)
        ON DELETE SET NULL,

    shop_name TEXT,

    order_total NUMERIC(12,2) NOT NULL
        CHECK (order_total >= 0),

    geo_lat DOUBLE PRECISION,
    geo_lng DOUBLE PRECISION,

    visit_selfie_url TEXT,

    items JSONB DEFAULT '[]'::jsonb,

    status VARCHAR(20) DEFAULT 'pending',

    flag_status CHAR(1) DEFAULT '1'
        CHECK (flag_status IN ('0', '1')),

    created_by TEXT,
    updated_by TEXT,
    deleted_by TEXT,

    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ
);

-- ============================================
-- ORDERS AUDIT TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS orders_audit (
    audit_id BIGSERIAL PRIMARY KEY,

    order_id BIGINT,

    operation_type VARCHAR(10),

    old_data JSONB,
    new_data JSONB,

    changed_by TEXT,

    ip_address TEXT,
    device_info TEXT,

    changed_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- DISTRIBUTOR TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS distributor (
    id BIGSERIAL PRIMARY KEY,

    name VARCHAR(100) NOT NULL,

    contact VARCHAR(15) NOT NULL,

    pincode VARCHAR(10) NOT NULL,

    flag_status CHAR(1) DEFAULT '1'
        CHECK (flag_status IN ('0', '1')),

    created_by TEXT,
    updated_by TEXT,
    deleted_by TEXT,

    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ
);

-- ============================================
-- DISTRIBUTOR AUDIT TABLE
-- ============================================

CREATE TABLE IF NOT EXISTS distributor_audit (
    audit_id BIGSERIAL PRIMARY KEY,

    distributor_id BIGINT,

    operation_type VARCHAR(10),

    old_data JSONB,
    new_data JSONB,

    changed_by TEXT,

    ip_address TEXT,
    device_info TEXT,

    changed_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- LEGACY AUDIT LOGS TABLE (Compatibility)
-- ============================================

CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    action TEXT NOT NULL,
    entity TEXT NOT NULL,
    entity_id TEXT,
    actor_uid TEXT,
    actor_email TEXT,
    actor_name TEXT,
    timestamp TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    details JSONB DEFAULT '{}'::jsonb
);

-- ============================================
-- GENERIC AUDIT FUNCTION
-- ============================================

CREATE OR REPLACE FUNCTION fn_generic_audit()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    audit_table TEXT;
    id_column TEXT;
BEGIN
    audit_table := TG_TABLE_NAME || '_audit';
    id_column := TG_TABLE_NAME || '_id';

    IF TG_OP = 'INSERT' THEN
        EXECUTE format(
            'INSERT INTO %I (%I, operation_type, new_data, changed_at) VALUES ($1, ''INSERT'', $2, CURRENT_TIMESTAMP)',
            audit_table, id_column
        ) USING NEW.id, to_jsonb(NEW);
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        EXECUTE format(
            'INSERT INTO %I (%I, operation_type, old_data, new_data, changed_at) VALUES ($1, ''UPDATE'', $2, $3, CURRENT_TIMESTAMP)',
            audit_table, id_column
        ) USING NEW.id, to_jsonb(OLD), to_jsonb(NEW);
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        EXECUTE format(
            'INSERT INTO %I (%I, operation_type, old_data, changed_at) VALUES ($1, ''DELETE'', $2, CURRENT_TIMESTAMP)',
            audit_table, id_column
        ) USING OLD.id, to_jsonb(OLD);
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$;

-- ============================================
-- AUDIT TRIGGERS
-- ============================================

DROP TRIGGER IF EXISTS trg_users_audit ON users;
CREATE TRIGGER trg_users_audit AFTER INSERT OR UPDATE OR DELETE ON users FOR EACH ROW EXECUTE FUNCTION fn_generic_audit();

DROP TRIGGER IF EXISTS trg_attendance_audit ON attendance;
CREATE TRIGGER trg_attendance_audit AFTER INSERT OR UPDATE OR DELETE ON attendance FOR EACH ROW EXECUTE FUNCTION fn_generic_audit();

DROP TRIGGER IF EXISTS trg_shops_audit ON shops;
CREATE TRIGGER trg_shops_audit AFTER INSERT OR UPDATE OR DELETE ON shops FOR EACH ROW EXECUTE FUNCTION fn_generic_audit();

DROP TRIGGER IF EXISTS trg_orders_audit ON orders;
CREATE TRIGGER trg_orders_audit AFTER INSERT OR UPDATE OR DELETE ON orders FOR EACH ROW EXECUTE FUNCTION fn_generic_audit();

DROP TRIGGER IF EXISTS trg_distributor_audit ON distributor;
CREATE TRIGGER trg_distributor_audit AFTER INSERT OR UPDATE OR DELETE ON distributor FOR EACH ROW EXECUTE FUNCTION fn_generic_audit();

-- ============================================
-- INDEXES
-- ============================================

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_attendance_employee ON attendance(employee_id);
CREATE INDEX IF NOT EXISTS idx_shops_employee ON shops(employee_id);
CREATE INDEX IF NOT EXISTS idx_orders_employee ON orders(employee_id);
CREATE INDEX IF NOT EXISTS idx_orders_shop ON orders(shop_id);
CREATE INDEX IF NOT EXISTS idx_distributor_contact ON distributor(contact);
