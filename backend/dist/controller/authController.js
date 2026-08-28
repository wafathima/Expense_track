"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCurrentUser = exports.login = exports.register = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
// import jwt from "jsonwebtoken";
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const db_1 = __importDefault(require("../config/db"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
// ============================================
// ✅ REGISTER - Create new user
// ============================================
const register = async (req, res) => {
    try {
        const { name, email, password } = req.body;
        // Validate input
        if (!name || !email || !password) {
            return res.status(400).json({ message: "All fields are required" });
        }
        if (password.length < 6) {
            return res.status(400).json({ message: "Password must be at least 6 characters" });
        }
        // Check if user exists
        const userExists = await db_1.default.query("SELECT id FROM users WHERE email = $1", [email.toLowerCase()]);
        if (userExists.rows.length > 0) {
            return res.status(400).json({ message: "User already exists" });
        }
        // Hash password
        const hashedPassword = await bcryptjs_1.default.hash(password, 10);
        // Create user
        const result = await db_1.default.query(`INSERT INTO users (name, email, password_hash) 
       VALUES ($1, $2, $3) 
       RETURNING id, name, email`, [name.trim(), email.toLowerCase(), hashedPassword]);
        const user = result.rows[0];
        // Generate JWT
        const JWT_SECRET = process.env.JWT_SECRET;
        if (!JWT_SECRET) {
            throw new Error("JWT_SECRET is not defined");
        }
        // const token = jwt.sign(
        //   { id: user.id, email: user.email, name: user.name },
        //   JWT_SECRET,
        //   { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
        // );
        const jwtOptions = {
            expiresIn: (process.env.JWT_EXPIRES_IN || "7d"),
        };
        const token = jsonwebtoken_1.default.sign({ id: user.id, email: user.email, name: user.name }, JWT_SECRET, jwtOptions);
        res.status(201).json({
            message: "User registered successfully",
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
            },
        });
    }
    catch (error) {
        console.error("Registration error:", error);
        res.status(500).json({ message: "Registration failed" });
    }
};
exports.register = register;
// ============================================
// ✅ LOGIN - Authenticate user
// ============================================
const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required" });
        }
        // Find user
        const result = await db_1.default.query("SELECT id, name, email, password_hash FROM users WHERE email = $1", [email.toLowerCase()]);
        if (result.rows.length === 0) {
            return res.status(401).json({ message: "Invalid credentials" });
        }
        const user = result.rows[0];
        // Compare password
        const isPasswordValid = await bcryptjs_1.default.compare(password, user.password_hash);
        if (!isPasswordValid) {
            return res.status(401).json({ message: "Invalid credentials" });
        }
        // Generate JWT
        const JWT_SECRET = process.env.JWT_SECRET;
        if (!JWT_SECRET) {
            throw new Error("JWT_SECRET is not defined");
        }
        // const token = jwt.sign(
        //   { id: user.id, email: user.email, name: user.name },
        //   JWT_SECRET,
        //   { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
        // );
        const jwtOptions = {
            expiresIn: (process.env.JWT_EXPIRES_IN || "7d"),
        };
        const token = jsonwebtoken_1.default.sign({ id: user.id, email: user.email, name: user.name }, JWT_SECRET, jwtOptions);
        res.json({
            message: "Login successful",
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
            },
        });
    }
    catch (error) {
        console.error("Login error:", error);
        res.status(500).json({ message: "Login failed" });
    }
};
exports.login = login;
// ============================================
// ✅ GET CURRENT USER - Get authenticated user info
// ============================================
const getCurrentUser = async (req, res) => {
    try {
        if (!req.user) {
            return res.status(401).json({ message: "Not authenticated" });
        }
        const result = await db_1.default.query("SELECT id, name, email FROM users WHERE id = $1", [req.user.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ message: "User not found" });
        }
        res.json(result.rows[0]);
    }
    catch (error) {
        console.error("Get user error:", error);
        res.status(500).json({ message: "Failed to get user" });
    }
};
exports.getCurrentUser = getCurrentUser;
