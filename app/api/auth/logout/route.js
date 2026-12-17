import { NextResponse } from 'next/server';
import { guard } from '@/lib/policy';

async function handle_POST() {
  const response = NextResponse.json(
    { success: true, message: 'Logged out successfully.' },
    { status: 200 }
  );

  response.cookies.set('token', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    expires: new Date(0),
    path: '/'
  });

  return response;
}

export const POST = guard('auth/logout', 'POST', handle_POST);
