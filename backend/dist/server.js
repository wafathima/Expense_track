"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// backend/src/server.ts
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const helmet_1 = __importDefault(require("helmet"));
const db_1 = __importDefault(require("./config/db"));
const expenseRoutes_1 = __importDefault(require("./routes/expenseRoutes"));
const analyticsRoutes_1 = __importDefault(require("./routes/analyticsRoutes"));
const categoryRoutes_1 = __importDefault(require("./routes/categoryRoutes"));
const paymentMethodRoutes_1 = __importDefault(require("./routes/paymentMethodRoutes"));
const authRoutes_1 = __importDefault(require("./routes/authRoutes"));
const error_middleware_1 = require("./middleware/error.middleware");
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 5000;
// Security Middleware
app.use((0, helmet_1.default)({
    crossOriginResourcePolicy: { policy: "cross-origin" },
}));
// CORS - Allow frontend
app.use((0, cors_1.default)({
    origin: ['http://localhost:3000', 'http://localhost:3001'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));
// Body parser
app.use(express_1.default.json({ limit: '10mb' }));
app.use(express_1.default.urlencoded({ extended: true, limit: '10mb' }));
// Health check endpoint
app.get("/health", (req, res) => {
    res.json({
        status: "OK",
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        database: "connected"
    });
});
// Test DB connection
app.get("/api/test-db", async (req, res) => {
    try {
        const result = await db_1.default.query("SELECT NOW()");
        res.json({
            message: "PostgreSQL connected successfully ✅",
            time: result.rows[0].now,
        });
    }
    catch (error) {
        console.error("Database connection error:", error);
        res.status(500).json({
            message: "Database connection failed ❌",
        });
    }
});
// Routes
app.use("/api/auth", authRoutes_1.default);
app.use("/api/expenses", expenseRoutes_1.default);
app.use("/api/analytics", analyticsRoutes_1.default);
app.use("/api/categories", categoryRoutes_1.default);
app.use("/api/payment-methods", paymentMethodRoutes_1.default);
app.use(error_middleware_1.errorHandler);
// Root endpoint
app.get("/", (req, res) => {
    res.json({
        message: "Expense Tracker API is running 🚀",
        version: "1.0.0",
        endpoints: {
            auth: "/api/auth",
            expenses: "/api/expenses",
            analytics: "/api/analytics",
            categories: "/api/categories",
            paymentMethods: "/api/payment-methods"
        }
    });
});
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`💚 Health check: http://localhost:${PORT}/health`);
});
// Handle graceful shutdown
process.on('SIGINT', () => {
    console.log('Shutting down gracefully...');
    db_1.default.end(() => {
        console.log('Database pool closed');
        process.exit(0);
    });
});
