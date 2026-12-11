import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import TopNav from '@/components/layout/TopNav';
import ToastContainer from '@/components/ui/Toast';
import LegacyImportModal from '@/components/layout/LegacyImportModal';
import PageTransition from '@/components/layout/PageTransition';

/**
 * Authenticated dashboard shell: top navigation (desktop) + bottom tab bar (phone),
 * 1360px max container width, 40px desktop padding / 16px phone padding.
 */
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let user = null;
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    user = data.user;
  } catch {
    user = null;
  }

  if (!user) {
    redirect('/login');
  }

  return (
    <div className="min-h-screen flex flex-col relative overflow-x-hidden">
      <TopNav />
      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 md:px-10 pt-5 pb-[calc(96px+env(safe-area-inset-bottom,0px))] md:py-6 relative z-10">
        <PageTransition>{children}</PageTransition>
      </main>
      <LegacyImportModal />
      <ToastContainer />
    </div>
  );
}
