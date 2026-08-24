"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const env_js_1 = require("./config/env.js");
const User_js_1 = require("./models/User.js");
const Property_js_1 = require("./models/Property.js");
const Tenant_js_1 = require("./models/Tenant.js");
const ElectricityReading_js_1 = require("./models/ElectricityReading.js");
const RentEntry_js_1 = require("./models/RentEntry.js");
const Receipt_js_1 = require("./models/Receipt.js");
const receiptGenerator_js_1 = require("./utils/receiptGenerator.js");
const seedDatabase = async () => {
    try {
        console.log('Connecting to MongoDB for seeding...');
        await mongoose_1.default.connect(env_js_1.env.MONGODB_URI);
        console.log('Connected to MongoDB.');
        // Clear existing collections
        await User_js_1.User.deleteMany({});
        await Property_js_1.Property.deleteMany({});
        await Tenant_js_1.Tenant.deleteMany({});
        await ElectricityReading_js_1.ElectricityReading.deleteMany({});
        await RentEntry_js_1.RentEntry.deleteMany({});
        await Receipt_js_1.Receipt.deleteMany({});
        console.log('Cleared existing collections.');
        // 1. Create Owner
        const hashedOwnerPassword = await bcryptjs_1.default.hash('password123', 10);
        const owner = new User_js_1.User({
            name: 'Vikram Malhotra',
            email: 'owner@demo.com',
            password: hashedOwnerPassword,
            role: 'owner',
        });
        await owner.save();
        console.log('Owner created: owner@demo.com / password123');
        // 2. Create Properties
        const property1 = new Property_js_1.Property({
            name: 'Skyline Residency',
            address: '42 MG Road, Koramangala, Bengaluru',
            propertyType: 'Apartment',
            totalRooms: 10,
            owner: owner._id,
        });
        await property1.save();
        const property2 = new Property_js_1.Property({
            name: 'Green Palms Villa',
            address: '15 Palm Avenue, Indiranagar, Bengaluru',
            propertyType: 'Villa',
            totalRooms: 6,
            owner: owner._id,
        });
        await property2.save();
        console.log('Properties created.');
        // 3. Create Tenants & User Accounts
        const hashedTenantPassword = await bcryptjs_1.default.hash('tenant123', 10);
        const tenantUsers = [
            {
                name: 'Rahul Sharma',
                mobileNumber: '9876543210',
                aadhaarNumber: '123456789012',
                property: property1._id,
                roomNumber: '101',
                monthlyRent: 15000,
                deposit: 30000,
                moveInDate: new Date('2025-01-10'),
                status: 'Active',
            },
            {
                name: 'Priya Verma',
                mobileNumber: '9876543211',
                aadhaarNumber: '234567890123',
                property: property1._id,
                roomNumber: '102',
                monthlyRent: 18000,
                deposit: 36000,
                moveInDate: new Date('2025-02-01'),
                status: 'Active',
            },
            {
                name: 'Amit Patel',
                mobileNumber: '9876543212',
                aadhaarNumber: '345678901234',
                property: property2._id,
                roomNumber: 'A-1',
                monthlyRent: 22000,
                deposit: 44000,
                moveInDate: new Date('2025-03-15'),
                status: 'Active',
            },
        ];
        const currentMonth = new Date().toISOString().slice(0, 7);
        for (const tData of tenantUsers) {
            const user = new User_js_1.User({
                name: tData.name,
                mobileNumber: tData.mobileNumber,
                password: hashedTenantPassword,
                role: 'tenant',
            });
            await user.save();
            const tenant = new Tenant_js_1.Tenant({
                ...tData,
                owner: owner._id,
                user: user._id,
            });
            await tenant.save();
            user.tenantRef = tenant._id;
            await user.save();
            // Electricity Reading
            const prev = 120;
            const curr = 265;
            const units = curr - prev;
            const rate = 8;
            const elecBill = units * rate;
            const elecDoc = new ElectricityReading_js_1.ElectricityReading({
                tenant: tenant._id,
                property: tData.property,
                month: currentMonth,
                previousReading: prev,
                currentReading: curr,
                unitsConsumed: units,
                ratePerUnit: rate,
                totalBill: elecBill,
            });
            await elecDoc.save();
            // Rent Entry
            const isPaid = tData.mobileNumber === '9876543210';
            const rentEntry = new RentEntry_js_1.RentEntry({
                tenant: tenant._id,
                property: tData.property,
                month: currentMonth,
                rentAmount: tData.monthlyRent,
                electricityBill: elecBill,
                totalAmount: tData.monthlyRent + elecBill,
                dueDate: new Date(new Date().getFullYear(), new Date().getMonth(), 5),
                status: isPaid ? 'Paid' : 'Pending',
                paidAmount: isPaid ? tData.monthlyRent + elecBill : 0,
                paymentDate: isPaid ? new Date() : undefined,
                paymentMethod: isPaid ? 'UPI' : undefined,
            });
            await rentEntry.save();
            if (isPaid) {
                const receipt = new Receipt_js_1.Receipt({
                    receiptNumber: (0, receiptGenerator_js_1.generateReceiptNumber)(),
                    rentEntry: rentEntry._id,
                    tenant: tenant._id,
                    property: tData.property,
                    roomNumber: tData.roomNumber,
                    month: currentMonth,
                    amount: rentEntry.totalAmount,
                    paymentMethod: 'UPI',
                    paymentDate: new Date(),
                });
                await receipt.save();
            }
        }
        console.log('Seeding completed successfully!');
        console.log('----------------------------------------------------');
        console.log('Demo Credentials:');
        console.log('Owner Email: owner@demo.com | Password: password123');
        console.log('Tenant Mobile: 9876543210 | Password: tenant123');
        console.log('----------------------------------------------------');
        process.exit(0);
    }
    catch (error) {
        console.error('Error seeding database:', error);
        process.exit(1);
    }
};
seedDatabase();
