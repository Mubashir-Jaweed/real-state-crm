import { NextResponse } from 'next/server';
import { getPublicCompanyConfig } from '@/lib/companyConfig';
import { guard } from '@/lib/policy';

export const dynamic = 'force-dynamic';

async function handle_GET() {
  const company = getPublicCompanyConfig();
  return NextResponse.json(
    {
      success: true,
      service: `${company.name} API`,
      status: 'operational'
    },
    { status: 200 }
  );
}

export const GET = guard('', 'GET', handle_GET);
