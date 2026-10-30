import { NextResponse } from 'next/server';

export async function GET() {
  const modules = [
    'users',
    'clients',
    'leads',
    'projects',
    'inventory',
    'bookings',
    'tasks',
    'communications'
  ];

  // Dynamically generate documentation for all modules
  const apiStructure = {};
  
  modules.forEach((mod) => {
    apiStructure[`/api/${mod}`] = {
      GET: "Get all records. Query Params: ?page=1&limit=15&search=text&sortBy=createdAt&sortOrder=desc&[any_field]=value (for exact match filtering)",
      POST: "Create a new record (Send data in request body)",
      DELETE: "Delete all records (Admin access required)"
    };
    apiStructure[`/api/${mod}/[id]`] = {
      GET: "Get a single record by its ID",
      PUT: "Update a single record by its ID (Send updated fields in request body)",
      DELETE: "Delete a single record by its ID"
    };
  });

  // Adding Auth endpoint separately
  const fullEndpoints = {
    "/api/auth/login": {
      POST: "Authenticate user and receive JWT token. Body: { email, password }"
    },
    ...apiStructure
  };

  return NextResponse.json({
    success: true,
    message: 'HELLOWORLD CRM Backend API is Running Successfully!',
    version: '1.0.0',
    notes: 'For protected routes, include "Authorization: Bearer <your_jwt_token>" in the request headers.',
    endpoints: fullEndpoints
  }, { status: 200 });
}