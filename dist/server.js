"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const app_js_1 = __importDefault(require("./app.js"));
const db_js_1 = require("./config/db.js");
const env_js_1 = require("./config/env.js");
const startServer = async () => {
    await (0, db_js_1.connectDB)();
    app_js_1.default.listen(env_js_1.env.PORT, () => {
        console.log(`🚀 [Tenant Management Backend] running on http://localhost:${env_js_1.env.PORT}`);
    });
};
startServer();
