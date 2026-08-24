import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { env } from './config/env.js';
import { User } from './models/User.js';
import { Property } from './models/Property.js';
import { Tenant } from './models/Tenant.js';
import { ElectricityReading } from './models/ElectricityReading.js';
import { RentEntry } from './models/RentEntry.js';
import { Receipt } from './models/Receipt.js';
import { generateReceiptNumber } from './utils/receiptGenerator.js';

const seedDatabase = async () => {
  try {
    console.log('Connecting to MongoDB for seeding...');
    await mongoose.connect(env.MONGODB_URI);
    console.log('Connected to MongoDB.');

    // Clear existing collections
    await User.deleteMany({});
    await Property.deleteMany({});
    await Tenant.deleteMany({});
    await ElectricityReading.deleteMany({});
    await RentEntry.deleteMany({});
    await Receipt.deleteMany({});
    console.log('Cleared existing collections.');

    // 1. Create Owner
    const hashedOwnerPassword = await bcrypt.hash('password123', 10);
    const owner = new User({
      name: 'Vikram Malhotra',
      email: 'owner@demo.com',
      password: hashedOwnerPassword,
      role: 'owner',
    });
    await owner.save();
    console.log('Owner created: owner@demo.com / password123');

    // 2. Create Properties
    const property1 = new Property({
      name: 'Skyline Residency',
      address: '42 MG Road, Koramangala, Bengaluru',
      propertyType: 'Apartment',
      totalRooms: 10,
      owner: owner._id,
    });
    await property1.save();

    const property2 = new Property({
      name: 'Green Palms Villa',
      address: '15 Palm Avenue, Indiranagar, Bengaluru',
      propertyType: 'Villa',
      totalRooms: 6,
      owner: owner._id,
    });
    await property2.save();
    console.log('Properties created.');

    // 3. Create Tenants & User Accounts
    const hashedTenantPassword = await bcrypt.hash('tenant123', 10);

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
      const user = new User({
        name: tData.name,
        mobileNumber: tData.mobileNumber,
        password: hashedTenantPassword,
        role: 'tenant',
      });
      await user.save();

      const tenant = new Tenant({
        ...tData,
        owner: owner._id,
        user: user._id,
      });
      await tenant.save();

      user.tenantRef = tenant._id as any;
      await user.save();

      // Electricity Reading
      const prev = 120;
      const curr = 265;
      const units = curr - prev;
      const rate = 8;
      const elecBill = units * rate;

      const elecDoc = new ElectricityReading({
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
      const rentEntry = new RentEntry({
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
        const receipt = new Receipt({
          receiptNumber: generateReceiptNumber(),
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
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

seedDatabase();
