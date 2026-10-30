import './globals.css';
import { AuthProvider } from '@/context/AuthContext';

export const metadata = {
  title: 'HELLOWORLD CRM - Real Estate Enterprise Platform',
  description: 'Pro-level CRM connected with Next.js Backend',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-[#f8fafc] text-slate-900 antialiased">
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}