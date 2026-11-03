import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/models/User';
import Role from '@/models/Role'; // Role model zaroor import karein
import bcrypt from 'bcryptjs';

export async function GET() {
  try {
    await connectDB();

    const targetEmail = 'admin@yopmail.com';
    const plainPassword = '12345678';

    // 1. Check or Create 'Admin' Role according to Role.js model
    let adminRole = await Role.findOne({ roleName: 'Admin' });
    if (!adminRole) {
      adminRole = await Role.create({
        name: 'Admin',
        description: 'Super Administrator with full system access'
      });
    }

    // 2. Hash the password for secure login testing
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(plainPassword, salt);

    // 3. Delete existing user to ensure a fresh reset
    await User.deleteMany({ email: { $regex: new RegExp(targetEmail, 'i') } });

    // 4. Create the new Admin User linked with the Role ObjectId
    const adminUser = await User.create({
      firstName: "Admin",
      lastName: "User", // Added fallback last name
      email: targetEmail,
      password: hashedPassword, // Hashed password database mein jayega
      role: adminRole._id,      // Role ki _id map hogi
      status: 'Active'          // CRM active user status
    });

    return NextResponse.json({
      success: true,
      message: 'Admin User and Role successfully created/reset!',
      loginCredentials: {
        email: adminUser.email,
        password: plainPassword,
        note: "Password has been securely hashed in the DB. Ready for Login API testing!"
      }
    }, { status: 201 });

  } catch (error) {
    console.error("Seeding Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}