import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/models/User';
import Role from '@/models/Role';
import jwt from 'jsonwebtoken';

export async function GET(req) {
  try {
    const token = req.cookies.get('token')?.value;

    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Unauthenticated user.' },
        { status: 401 }
      );
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'alghafoor_crm_jwt_secret_key_2026'
    );

    await connectDB();
    const user = await User.findById(decoded.id).select('-password').populate('role');

    if (!user || user.status !== 'Active') {
      return NextResponse.json(
        { success: false, message: 'User account not found or inactive.' },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role ? user.role.name : 'User'
      }
    }, { status: 200 });

  } catch (error) {
    return NextResponse.json(
      { success: false, message: 'Invalid token or session expired.' },
      { status: 401 }
    );
  }
}