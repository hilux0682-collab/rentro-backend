"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateReceiptNumber = void 0;
const generateReceiptNumber = () => {
    const dateStr = new Date().toISOString().slice(0, 7).replace('-', '');
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    return `REC-${dateStr}-${randomSuffix}`;
};
exports.generateReceiptNumber = generateReceiptNumber;
