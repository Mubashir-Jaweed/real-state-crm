import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/models/User';
import Role from '@/models/Role';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export async function POST(req) {
  try {
    await connectDB();
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: 'Email aur Password dono zaroori hain.' },
        { status: 400 }
      );
    }

    // User check and role population according to models
    const user = await User.findOne({ email: email.toLowerCase() }).populate('role');
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Ghalt Email ya Password.' },
        { status: 401 }
      );
    }

    // Password verification
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return NextResponse.json(
        { success: false, message: 'Ghalt Email ya Password.' },
        { status: 401 }
      );
    }

    if (user.status !== 'Active') {
      return NextResponse.json(
        { success: false, message: 'Aapka account inactive hai. Admin se rabta karein.' },
        { status: 403 }
      );
    }

    // JWT Payload
    const tokenData = {
      id: user._id,
      email: user.email,
      role: user.role ? user.role.name : 'User',
      firstName: user.firstName,
      lastName: user.lastName
    };

    const token = jwt.sign(
      tokenData,
      process.env.JWT_SECRET || 'alghafoor_crm_jwt_secret_key_2026',
      { expiresIn: '7d' }
    );

    const response = NextResponse.json({
      success: true,
      message: 'Login Successful!',
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role ? user.role.name : 'User'
      },
      token
    }, { status: 200 });

    // Set HTTP-Only Cookie
    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60,
      path: '/'
    });

    return response;

  } catch (error) {
    console.error("Login API Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}