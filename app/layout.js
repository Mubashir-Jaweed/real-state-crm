import { AuthProvider } from '@/context/AuthContext';
import LayoutWrapper from '@/components/LayoutWrapper';
import { getPublicCompanyConfig } from '@/lib/companyConfig';
import './globals.css';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const company = getPublicCompanyConfig();
  return {
    title: company.name,
    description: `${company.name} Management System`
  };
}

export default function RootLayout({ children }) {
  const companyConfig = getPublicCompanyConfig();

  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <LayoutWrapper companyConfig={companyConfig}>
            {children}
          </LayoutWrapper>
        </AuthProvider>
      </body>
    </html>
  );
}