import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/models/User';

export async function GET() {
  try {
    await connectDB();

    const targetEmail = 'mubashirmjjawed@gmail.com';

    // Purana user delete karke bilkul fresh admin user banayein
    await User.deleteMany({ email: { $regex: new RegExp(targetEmail, 'i') } });

    const adminUser = await User.create({
      name: 'Mubashir Admin',
      email: targetEmail,
      password: '12345678',
      role: 'Admin'
    });

    return NextResponse.json({
      success: true,
      message: 'Admin User successfully created/reset!',
      loginCredentials: {
        email: adminUser.email,
        password: '12345678'
      }
    }, { status: 201 });

  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}