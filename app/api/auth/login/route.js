import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/models/User';
import jwt from 'jsonwebtoken';

export async function POST(req) {
  try {
    await connectDB();
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    // Email ko case-insensitive banane ke liye toLowerCase() aur trim() use karein
    const normalizedEmail = email.toLowerCase().trim();

    // Database mein exact ya case-insensitive search karein
    const user = await User.findOne({ 
      email: { $regex: new RegExp(`^${normalizedEmail}$`, 'i') } 
    });

    if (!user) {
      return NextResponse.json({ error: 'Invalid credentials (User not found)' }, { status: 401 });
    }

    // Plain text / Bcrypt check
    const isMatch = password === user.password; 
    if (!isMatch) {
      return NextResponse.json({ error: 'Invalid credentials (Password mismatch)' }, { status: 401 });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role, name: user.name, email: user.email }, 
      process.env.JWT_SECRET || 'secret_key', 
      { expiresIn: '1d' }
    );

    return NextResponse.json({ 
      success: true, 
      token, 
      user: { id: user._id, name: user.name, email: user.email, role: user.role } 
    });

  } catch (error) { 
    return NextResponse.json({ error: error.message }, { status: 500 }); 
  }
}