import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import User from '@/models/User';
import bcrypt from 'bcryptjs';

// GET: Single User Details
export async function GET(req, { params }) {
  try {
    await connectDB();
    const user = await User.findById(params.id)
      .select('-password')
      .populate('role', 'name permissions');

    if (!user) {
      return NextResponse.json({ success: false, message: 'User not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: user }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PUT: Update User Info or Password
export async function PUT(req, { params }) {
  try {
    await connectDB();
    const body = await req.json();

    if (body.password) {
      const salt = await bcrypt.genSalt(10);
      body.password = await bcrypt.hash(body.password, salt);
    } else {
      delete body.password;
    }

    const updatedUser = await User.findByIdAndUpdate(params.id, body, {
      new: true,
      runValidators: true
    })
      .select('-password')
      .populate('role', 'name');

    if (!updatedUser) {
      return NextResponse.json({ success: false, message: 'User update failed.' }, { status: 404 });
    }

    return NextResponse.json(
      { success: true, message: 'User details updated successfully.', data: updatedUser },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// DELETE: Delete User Account
export async function DELETE(req, { params }) {
  try {
    await connectDB();
    const deletedUser = await User.findByIdAndDelete(params.id);

    if (!deletedUser) {
      return NextResponse.json({ success: false, message: 'User not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'User deleted successfully.' }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}