import jwt from 'jsonwebtoken';
import { NextResponse } from 'next/server';

export const verifyAuth = (req) => {
  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return { error: 'Unauthorized: No token provided', status: 401 };
    }
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return { user: decoded };
  } catch (error) {
    return { error: 'Unauthorized: Invalid token', status: 403 };
  }
};
