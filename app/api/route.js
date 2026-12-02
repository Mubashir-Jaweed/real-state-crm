import { NextResponse } from 'next/server';
import { getPublicCompanyConfig } from '@/lib/companyConfig';

export const dynamic = 'force-dynamic';

export async function GET() {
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