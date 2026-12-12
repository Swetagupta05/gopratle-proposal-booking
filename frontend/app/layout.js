
import '@/styles/globals.css';
import { RoleProvider } from '@/components/RoleProvider';
import { AppShell } from '@/components/AppShell';

export const metadata = {
  title: 'GoPratle — Event Operations Command Center',
  description:
    'Proposal-based event booking and intelligent reassignment platform with immutable booking history.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <RoleProvider>
          <AppShell>{children}</AppShell>
        </RoleProvider>
      </body>
    </html>
  );
}
