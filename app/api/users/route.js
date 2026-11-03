import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/models/User';
import Role from '@/models/Role';
import bcrypt from 'bcryptjs';

// GET: Fetch users with search and role filters
export async function GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const roleId = searchParams.get('role');
    const search = searchParams.get('search');

    let query = {};

    if (roleId && roleId !== 'All') {
      query.role = roleId;
    }

    if (search) {
      query.$or = [
        { firstName: { $regex: search,$options: 'i' } },
        { lastName: { $regex: search,$options: 'i' } },
        { email: { $regex: search,$options: 'i' } },
        { phone: { $regex: search,$options: 'i' } }
      ];
    }

    const users = await User.find(query)
      .select('-password')
      .populate('role', 'name permissions')
      .sort({ createdAt: -1 });

    return NextResponse.json({ success: true, count: users.length, data: users }, { status: 200 });
  } catch (error) {
    console.error("GET Users Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST: Register / Create New User
export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();

    const { firstName, lastName, email, password, phone, role, status } = body;

    if (!firstName || !email || !password || !role) {
      return NextResponse.json(
        { success: false, message: 'First Name, Email, Password, and Role are required.' },
        { status: 400 }
      );
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return NextResponse.json(
        { success: false, message: 'A user with this email address already exists.' },
        { status: 400 }
      );
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = await User.create({
      firstName,
      lastName: lastName || '',
      email: email.toLowerCase(),
      password: hashedPassword,
      phone: phone || '',
      role,
      status: status || 'Active'
    });

    const populatedUser = await User.findById(newUser._id)
      .select('-password')
      .populate('role', 'name');

    return NextResponse.json(
      { success: true, message: 'User created successfully.', data: populatedUser },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST User Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}