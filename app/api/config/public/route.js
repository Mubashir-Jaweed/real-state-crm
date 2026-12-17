import { NextResponse } from 'next/server';
import { getPublicCompanyConfig } from '@/lib/companyConfig';
import { guard } from '@/lib/policy';

export const dynamic = 'force-dynamic';

async function handle_GET() {
  return NextResponse.json(
    {
      success: true,
      data: getPublicCompanyConfig()
    },
    { status: 200 }
  );
}

export const GET = guard('config/public', 'GET', handle_GET);
