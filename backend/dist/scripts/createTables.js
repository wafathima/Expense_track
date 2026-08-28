"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// backend/src/scripts/createTables.ts
const pg_1 = require("pg");
const dotenv_1 = __importDefault(require("dotenv"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
dotenv_1.default.config();
const pool = new pg_1.Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});
async function createTables() {
    const client = await pool.connect();
    try {
        console.log("🚀 Starting migration...");
        await client.query("BEGIN");
        // ============================================
        // 1. DROP existing users table if it exists
        // ============================================
        await client.query(`
      DROP TABLE IF EXISTS users CASCADE;
    `);
        console.log("✅ Dropped existing users table");
        // ============================================
        // 2. Create USERS table (SINGLE correct version)
        // ============================================
        await client.query(`
      CREATE TABLE users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
        console.log("✅ Users table created with ALL columns");
        // ============================================
        // 3. Create CATEGORIES table
        // ============================================
        await client.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        icon VARCHAR(50),
        color VARCHAR(20),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
        console.log("✅ Categories table created");
        // ============================================
        // 4. Create PAYMENT METHODS table
        // ============================================
        await client.query(`
      CREATE TABLE IF NOT EXISTS payment_methods (
        id SERIAL PRIMARY KEY,
        name VARCHAR(50) NOT NULL UNIQUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
        console.log("✅ Payment methods table created");
        // ============================================
        // 5. Create EXPENSES table
        // ============================================
        await client.query(`
      CREATE TABLE IF NOT EXISTS expenses (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
        payment_method_id INTEGER REFERENCES payment_methods(id) ON DELETE SET NULL,
        title VARCHAR(200) NOT NULL,
        description TEXT,
        amount DECIMAL(10, 2) NOT NULL CHECK (amount >= 0),
        expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
        console.log("✅ Expenses table created");
        // ============================================
        // 6. Create EXPENSE AUDIT table
        // ============================================
        await client.query(`
      CREATE TABLE IF NOT EXISTS expense_audit (
        id SERIAL PRIMARY KEY,
        expense_id INTEGER REFERENCES expenses(id) ON DELETE CASCADE,
        action VARCHAR(50) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
        console.log("✅ Audit table created");
        // ============================================
        // 7. Create EXPENSE REPORT view
        // ============================================
        await client.query(`
      DROP VIEW IF EXISTS expense_report CASCADE;
    `);
        await client.query(`
      CREATE VIEW expense_report AS
      SELECT 
        e.id,
        e.title,
        e.description,
        e.amount,
        e.expense_date,
        u.name AS user_name,
        c.name AS category_name,
        pm.name AS payment_method_name,
        e.created_at
      FROM expenses e
      JOIN users u ON e.user_id = u.id
      LEFT JOIN categories c ON e.category_id = c.id
      LEFT JOIN payment_methods pm ON e.payment_method_id = pm.id;
    `);
        console.log("✅ Expense report view created");
        // ============================================
        // 8. Insert Default Payment Methods
        // ============================================
        await client.query(`
      INSERT INTO payment_methods (name) VALUES
        ('Cash'),
        ('Credit Card'),
        ('Debit Card'),
        ('UPI'),
        ('Bank Transfer')
      ON CONFLICT (name) DO NOTHING;
    `);
        console.log("✅ Default payment methods inserted");
        // ============================================
        // 9. Insert Default Categories
        // ============================================
        await client.query(`
      INSERT INTO categories (name) VALUES
        ('Food'),
        ('Transport'),
        ('Shopping'),
        ('Entertainment'),
        ('Bills'),
        ('Healthcare'),
        ('Education'),
        ('Other')
      ON CONFLICT (name) DO NOTHING;
    `);
        console.log("✅ Default categories inserted");
        // ============================================
        // 10. Update Categories with Icons and Colors
        // ============================================
        await client.query(`
      UPDATE categories SET 
        icon = CASE name
          WHEN 'Food' THEN '🍔'
          WHEN 'Transport' THEN '🚗'
          WHEN 'Shopping' THEN '🛍️'
          WHEN 'Entertainment' THEN '🎬'
          WHEN 'Bills' THEN '📄'
          WHEN 'Healthcare' THEN '🏥'
          WHEN 'Education' THEN '📚'
          WHEN 'Other' THEN '📌'
        END,
        color = CASE name
          WHEN 'Food' THEN '#FF6B6B'
          WHEN 'Transport' THEN '#4ECDC4'
          WHEN 'Shopping' THEN '#45B7D1'
          WHEN 'Entertainment' THEN '#96CEB4'
          WHEN 'Bills' THEN '#FFEAA7'
          WHEN 'Healthcare' THEN '#DDA0DD'
          WHEN 'Education' THEN '#98D8C8'
          WHEN 'Other' THEN '#A8A8A8'
        END
      WHERE name IN ('Food', 'Transport', 'Shopping', 'Entertainment', 'Bills', 'Healthcare', 'Education', 'Other');
    `);
        console.log("✅ Updated categories with icons and colors");
        // ============================================
        // 11. Create Default User with password
        // ============================================
        const hashedPassword = await bcryptjs_1.default.hash('password123', 10);
        await client.query(`
      INSERT INTO users (name, email, password_hash) 
      VALUES ($1, $2, $3)
      ON CONFLICT (email) DO NOTHING;
    `, ['John Doe', 'john@example.com', hashedPassword]);
        console.log("✅ Default user inserted with password");
        await client.query("COMMIT");
        console.log("🎉 Migration completed successfully!");
    }
    catch (error) {
        await client.query("ROLLBACK");
        console.error("❌ Migration failed:", error);
        throw error;
    }
    finally {
        client.release();
        await pool.end();
    }
}
// Run migration
createTables()
    .then(() => {
    console.log("✅ All done!");
    process.exit(0);
})
    .catch((error) => {
    console.error("❌ Migration failed:", error);
    process.exit(1);
});
