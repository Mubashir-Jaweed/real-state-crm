import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import Setting from '@/models/Setting';
import { requireAuth } from '@/lib/auth';
import { getPublicCompanyConfig } from '@/lib/companyConfig';
import { guard } from '@/lib/policy';

async function handle_GET(req) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  try {
    await connectDB();
    const envCompany = getPublicCompanyConfig();
    let settings = await Setting.findOne();

    if (!settings) {
      settings = await Setting.create({});
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          _id: settings._id,
          companyName: envCompany.name,
          logoUrl: envCompany.logoUrl,
          currency: envCompany.currency,
          timezone: envCompany.timezone,
          supportEmail: envCompany.email || settings.supportEmail || '',
          phone: envCompany.phone || settings.phone || '',
          address: envCompany.address || settings.address || '',
          envManaged: {
            companyName: Boolean(process.env.COMPANY_NAME),
            logoUrl: Boolean(process.env.COMPANY_LOGO_URL),
            currency: Boolean(process.env.COMPANY_CURRENCY),
            timezone: Boolean(process.env.COMPANY_TIMEZONE),
            supportEmail: Boolean(process.env.COMPANY_EMAIL),
            phone: Boolean(process.env.COMPANY_PHONE),
            address: Boolean(process.env.COMPANY_ADDRESS)
          }
        }
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('GET Settings Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to load settings.' }, { status: 500 });
  }
}

async function handle_PUT(req) {
  const auth = requireAuth(req);
  if (!auth.authenticated) return auth.response;

  try {
    await connectDB();
    const body = await req.json();
    const envCompany = getPublicCompanyConfig();

    const allowedUpdates = {};
    if (!process.env.COMPANY_EMAIL && body.supportEmail !== undefined) {
      allowedUpdates.supportEmail = String(body.supportEmail).trim();
    }
    if (!process.env.COMPANY_PHONE && body.phone !== undefined) {
      allowedUpdates.phone = String(body.phone).trim();
    }
    if (!process.env.COMPANY_ADDRESS && body.address !== undefined) {
      allowedUpdates.address = String(body.address).trim();
    }

    let settings = await Setting.findOne();
    if (!settings) {
      settings = await Setting.create(allowedUpdates);
    } else if (Object.keys(allowedUpdates).length > 0) {
      settings = await Setting.findByIdAndUpdate(settings._id, allowedUpdates, {
        new: true,
        runValidators: true
      });
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Settings updated successfully.',
        data: {
          _id: settings._id,
          companyName: envCompany.name,
          logoUrl: envCompany.logoUrl,
          currency: envCompany.currency,
          timezone: envCompany.timezone,
          supportEmail: envCompany.email || settings.supportEmail || '',
          phone: envCompany.phone || settings.phone || '',
          address: envCompany.address || settings.address || ''
        }
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('PUT Settings Error:', error);
    return NextResponse.json({ success: false, message: 'Failed to update settings.' }, { status: 500 });
  }
}

export const GET = guard('settings', 'GET', handle_GET);
export const PUT = guard('settings', 'PUT', handle_PUT);
