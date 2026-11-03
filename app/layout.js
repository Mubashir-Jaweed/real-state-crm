import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import { AuthProvider } from '@/context/AuthContext'; // Import AuthProvider
import './globals.css';

export const metadata = {
  title: 'Al Ghafoor CRM',
  description: 'Advanced Real Estate CRM System',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="flex h-screen bg-slate-50 overflow-hidden font-sans antialiased">
        <AuthProvider>
          {/* Left Sidebar Fixed */}
          <Sidebar />

          {/* Right Content Area */}
          <div className="flex-1 flex flex-col h-screen overflow-hidden">
            
            {/* Top Header Fixed */}
            <Header />

            {/* Dynamic Page Content */}
            <main className="flex-1 overflow-y-auto p-6">
              {children}
            </main>
            
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}