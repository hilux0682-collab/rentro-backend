"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const rateLimiter_js_1 = require("./middleware/rateLimiter.js");
const errorHandler_js_1 = require("./middleware/errorHandler.js");
const authRoutes_js_1 = __importDefault(require("./routes/authRoutes.js"));
const propertyRoutes_js_1 = __importDefault(require("./routes/propertyRoutes.js"));
const tenantRoutes_js_1 = __importDefault(require("./routes/tenantRoutes.js"));
const electricityRoutes_js_1 = __importDefault(require("./routes/electricityRoutes.js"));
const rentRoutes_js_1 = __importDefault(require("./routes/rentRoutes.js"));
const receiptRoutes_js_1 = __importDefault(require("./routes/receiptRoutes.js"));
const dashboardRoutes_js_1 = __importDefault(require("./routes/dashboardRoutes.js"));
const app = (0, express_1.default)();
// Security Header Configuration
app.use((0, helmet_1.default)());
// CORS Configuration
app.use((0, cors_1.default)({
    origin: '*',
    credentials: true,
}));
// Body Parsing
app.use(express_1.default.json());
app.use(express_1.default.urlencoded({ extended: true }));
// Apply Rate Limiter
app.use('/api', rateLimiter_js_1.apiRateLimiter);
// Health Check Endpoint
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
});
// API Routes
app.use('/api/auth', authRoutes_js_1.default);
app.use('/api/properties', propertyRoutes_js_1.default);
app.use('/api/tenants', tenantRoutes_js_1.default);
app.use('/api/electricity', electricityRoutes_js_1.default);
app.use('/api/rent', rentRoutes_js_1.default);
app.use('/api/receipts', receiptRoutes_js_1.default);
app.use('/api/dashboard', dashboardRoutes_js_1.default);
// Centralized Error Handling
app.use(errorHandler_js_1.errorHandler);
exports.default = app;
