import { withAuth } from '@/lib/guard';

export const PUBLIC = 'public';
export const ANY = 'any'; // any authenticated, active user
export const MANAGERS = ['Admin', 'Super Admin', 'Manager'];
export const ADMINS = ['Admin', 'Super Admin'];

/**
 * ONE table that decides who may call what.
 * key = path under app/api (without /route.js), value = method -> rule.
 * A route that is missing from this table fails at import time on purpose.
 */
export const POLICY = {
  '': { GET: PUBLIC },
  'auth/login': { POST: PUBLIC },
  'auth/logout': { POST: PUBLIC },
  'auth/seed': { GET: PUBLIC, POST: PUBLIC }, // protected by SEED_SECRET inside the handler
  'auth/me': { GET: ANY },
  'config/public': { GET: PUBLIC },

  'approvals': { GET: MANAGERS, PUT: MANAGERS },
  'approvals/[id]': { PUT: MANAGERS },
  'areas': { GET: ANY, POST: ANY },
  'bookings': { GET: ANY, POST: ANY },
  'bookings/[id]': { GET: ANY, PUT: ANY, DELETE: MANAGERS },
  'clients': { GET: ANY, POST: ANY },
  'clients/[id]': { GET: ANY, PUT: ANY, DELETE: MANAGERS },
  'communications': { GET: ANY, POST: ANY },
  'communications/[id]': { GET: ANY, PUT: ANY, DELETE: MANAGERS },
  'dashboard/stats': { GET: ANY },
  'email-templates': { GET: ANY, POST: ADMINS },
  'inventory': { GET: ANY, POST: MANAGERS },
  'inventory/[id]': { GET: ANY, PUT: MANAGERS, DELETE: MANAGERS },
  'kpis': { GET: ANY, POST: ADMINS },
  'leads': { GET: ANY, POST: ANY },
  'leads/[id]': { GET: ANY, PUT: ANY, DELETE: MANAGERS },
  'payments': { GET: ANY, POST: MANAGERS },
  'payments/[id]': { GET: ANY, PUT: MANAGERS, DELETE: MANAGERS },
  'projects': { GET: ANY, POST: MANAGERS },
  'projects/[id]': { GET: ANY, PUT: MANAGERS, DELETE: MANAGERS },
  'rebates': { GET: MANAGERS, POST: ADMINS },
  'recordings': { GET: MANAGERS, POST: ADMINS },
  'reports': { GET: MANAGERS },
  'roles': { GET: MANAGERS },
  'settings': { GET: ANY, PUT: ADMINS },
  'tasks': { GET: ANY, POST: ANY },
  'tasks/[id]': { GET: ANY, PUT: ANY, DELETE: MANAGERS },
  'teams': { GET: ANY, POST: ADMINS },
  'towns': { GET: ANY, POST: ADMINS },
  'users': { GET: MANAGERS, POST: ADMINS },
  'users/[id]': { GET: MANAGERS, PUT: ADMINS, DELETE: ADMINS }
};

export function policyFor(route, method) {
  return POLICY[route]?.[method];
}

export function guard(route, method, handler) {
  const rule = policyFor(route, method);
  if (rule === undefined) {
    throw new Error(`No access policy defined for ${method} /api/${route}`);
  }
  if (rule === PUBLIC) return handler;
  return withAuth(handler, rule === ANY ? {} : { roles: rule });
}
