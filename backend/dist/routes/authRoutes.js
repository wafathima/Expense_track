"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// backend/src/routes/authRoutes.ts
const express_1 = __importDefault(require("express"));
const authController_1 = require("../controller/authController");
const auth_middleware_1 = require("../middleware/auth.middleware");
const auth_validator_1 = require("../validators/auth.validator");
const router = express_1.default.Router();
// ✅ These need to be defined in authController.ts
router.post("/register", auth_validator_1.validateRegister, authController_1.register);
router.post("/login", auth_validator_1.validateLogin, authController_1.login);
router.get("/me", auth_middleware_1.authenticate, authController_1.getCurrentUser);
exports.default = router;
