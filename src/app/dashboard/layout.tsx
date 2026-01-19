'use client';

import { ReactNode, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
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
} from 'lucide-react';
import Header from '@/components/header';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { useTranslation } from '@/providers/language-provider';
import { Skeleton } from '@/components/ui/skeleton';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, profile, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();
  const { t } = useTranslation();

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [user, loading, router]);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      toast({
        title: t('dashboard.logoutToastTitle'),
        description: t('dashboard.logoutToastDescription'),
      });
      router.push('/login');
    } catch {
      toast({
        variant: 'destructive',
        title: t('dashboard.logoutErrorToastTitle'),
        description: t('dashboard.logoutErrorToastDescription'),
      });
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen">
        <div className="hidden md:flex flex-col w-64 border-r p-2 gap-2 bg-card">
            <div className="flex items-center gap-2 p-2">
                <Skeleton className="h-8 w-8" />
                <Skeleton className="h-6 w-24" />
            </div>
            <div className="flex-1 p-2">
                <Skeleton className="h-8 w-full" />
            </div>
            <div className="p-2 space-y-2">
                <Separator />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-8 w-full" />
            </div>
        </div>
        <div className="flex-1 flex flex-col">
            <header className="flex h-16 items-center gap-4 border-b px-4 md:px-6">
                <Skeleton className="h-7 w-7 md:hidden" />
                <Skeleton className="h-6 w-32" />
                <div className="flex items-center gap-2 ms-auto">
                    <Skeleton className="h-10 w-10" />
                    <Skeleton className="h-10 w-10" />
                </div>
            </header>
            <main className="flex-1 p-4 md:p-6 lg:p-8">
              <Skeleton className="h-24 w-full" />
              <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                <Skeleton className="h-80 w-full" />
                <Skeleton className="h-80 w-full" />
                <Skeleton className="h-80 w-full" />
              </div>
            </main>
        </div>
      </div>
    );
  }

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
              <SidebarMenuButton href="/dashboard" isActive={pathname === '/dashboard'}>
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
                  <span className="text-sm font-medium truncate">{profile.email}</span>
                  <span className="text-xs text-muted-foreground capitalize">
                    {t(`dashboard.role.${profile.role}` as any)}
                  </span>
                </div>
              </div>
            )
          }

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
        <main className="flex-1 p-4 md:p-6 lg:p-8">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
