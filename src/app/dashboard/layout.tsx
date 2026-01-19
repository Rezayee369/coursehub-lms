'use client';
import { ReactNode, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarInset,
} from '@/components/ui/sidebar';
import {
  BookOpenCheck,
  LayoutGrid,
  LogOut,
  Shield,
  User as UserIcon,
} from 'lucide-react';
import Header from '@/components/header';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { useTranslation } from '@/providers/language-provider';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  // ✅ Hydration Guard — CRITICAL
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;
  // ✅ END Guard

  // ⬇️ کد قبلی تو بدون هیچ تغییری
  const { user, profile } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();
  const { t } = useTranslation();


  const handleLogout = async () => {
    try {
      await signOut(auth);
      toast({
        title: t('dashboard.logoutToastTitle'),
        description: t('dashboard.logoutToastDescription'),
      });
      router.push('/login');
    } catch (error) {
      toast({
        variant: 'destructive',
        title: t('dashboard.logoutErrorToastTitle'),
        description: t('dashboard.logoutErrorToastDescription'),
      });
    }
  };

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
          <div className="flex items-center gap-2">
            <BookOpenCheck className="h-8 w-8 text-primary" />
            <h1 className="text-xl font-bold">{t('appName')}</h1>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton href="/dashboard" isActive={pathname.startsWith('/dashboard')}>
                <LayoutGrid />
                {t('dashboard.sidebar.dashboard')}
              </SidebarMenuButton>
            </SidebarMenuItem>
            {profile?.role === 'admin' && (
              <SidebarMenuItem>
                <SidebarMenuButton href="/dashboard/admin" isActive={pathname.startsWith('/dashboard/admin')}>
                  <Shield />
                  {t('dashboard.sidebar.admin')}
                </SidebarMenuButton>
              </SidebarMenuItem>
            )}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter>
          <Separator className="my-2" />
          {profile && (
             <div className="flex items-center gap-3 p-2">
                <Avatar>
                  <AvatarImage src={user?.photoURL ?? undefined} />
                  <AvatarFallback>{profile.email.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="flex flex-col overflow-hidden">
                  <span className='text-sm font-medium text-foreground truncate'>{profile.email}</span>
                  <span className='text-xs text-muted-foreground capitalize'>{t(`dashboard.role.${profile.role}` as any)}</span>
                </div>
            </div>
          )}
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton onClick={handleLogout} variant="ghost">
                <LogOut />
                {t('dashboard.sidebar.logout')}
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <Header />
        <main className="flex-1 p-4 md:p-6 lg:p-8">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
