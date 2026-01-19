'use client';
import { ReactNode } from 'react';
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
} from 'lucide-react';
import Header from '@/components/header';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, profile } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();

  const handleLogout = async () => {
    try {
      await signOut(auth);
      toast({
        title: 'خروج موفق',
        description: 'شما با موفقیت از حساب خود خارج شدید.',
      });
      router.push('/login');
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'خروج ناموفق',
        description: 'خطایی در هنگام خروج رخ داد.',
      });
    }
  };

  const getRoleInPersian = (role: string | undefined) => {
    if (role === 'student') return 'دانشجو';
    if (role === 'instructor') return 'استاد';
    if (role === 'admin') return 'مدیر';
    return '';
  }

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
          <div className="flex items-center gap-2">
            <BookOpenCheck className="h-8 w-8 text-foreground" />
            <h1 className="text-xl font-bold">کورس‌هاب</h1>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton href="/dashboard" isActive={pathname.startsWith('/dashboard')}>
                <LayoutGrid />
                داشبورد
              </SidebarMenuButton>
            </SidebarMenuItem>
            {profile?.role === 'admin' && (
              <SidebarMenuItem>
                <SidebarMenuButton href="/dashboard" isActive={false}>
                  <Shield />
                  ادمین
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
                  <span className='text-xs text-muted-foreground capitalize'>{getRoleInPersian(profile.role)}</span>
                </div>
            </div>
          )}
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton onClick={handleLogout} variant="ghost">
                <LogOut />
                خروج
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
