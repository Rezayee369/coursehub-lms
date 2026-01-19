import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BookOpenCheck, GraduationCap, PenTool, Zap } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="container mx-auto flex h-20 items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 font-bold text-xl">
          <BookOpenCheck className="h-8 w-8" />
          کورس‌هاب
        </Link>
        <nav className="flex items-center gap-2">
          <Button variant="ghost" asChild>
            <Link href="/login">ورود</Link>
          </Button>
          <Button asChild>
            <Link href="/signup">شروع کنید</Link>
          </Button>
        </nav>
      </header>

      <main className="flex-1">
        <section className="py-24 text-center md:py-32 lg:py-40">
          <div className="container">
            <h1 className="text-4xl font-extrabold tracking-tighter sm:text-6xl md:text-7xl lg:text-8xl">
              دانش، به زبان ساده.
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
              پلتفرم یادگیری ممتاز برای دانشجوی مدرن و استاد بلندپرواز. ساده، متمرکز و قدرتمend.
            </p>
            <div className="mt-8 flex justify-center gap-4">
              <Button size="lg" asChild>
                <Link href="/signup">رایگان شروع کنید</Link>
              </Button>
              <Button size="lg" variant="outline">
                مرور دوره‌ها
              </Button>
            </div>
          </div>
        </section>

        <section className="py-20 md:py-28 bg-secondary/50">
          <div className="container">
            <div className="mb-16 text-center">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                همه چیز برای موفقیت شما
              </h2>
              <p className="mt-4 text-lg text-muted-foreground">
                مجموعه‌ای قدرتمند از ابزارها برای دانشجویان و اساتید.
              </p>
            </div>
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              <Card className="border-0 bg-transparent shadow-none">
                <CardHeader className="flex flex-row items-center gap-4">
                  <div className="rounded-full bg-primary/10 p-3 flex-shrink-0">
                    <GraduationCap className="h-6 w-6 text-foreground" />
                  </div>
                  <CardTitle className="text-xl">یاد بگیرید و رشد کنید</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    به کتابخانه‌ای وسیع از دوره‌های متخصصان صنعت دسترسی پیدا کنید. با سرعت خودتان یاد بگیرید و به اهداف شخصی و حرفه‌ای خود برسید.
                  </p>
                </CardContent>
              </Card>
              <Card className="border-0 bg-transparent shadow-none">
                <CardHeader className="flex flex-row items-center gap-4">
                  <div className="rounded-full bg-primary/10 p-3 flex-shrink-0">
                    <PenTool className="h-6 w-6 text-foreground" />
                  </div>
                  <CardTitle className="text-xl">استاد شوید</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    تخصص خود را با مخاطبان جهانی به اشتراک بگذارید. ابزارهای بصری ما ایجاد، مدیریت و فروش دوره‌های آنلاین شما را آسان می‌کنند.
                  </p>
                </CardContent>
              </Card>
              <Card className="border-0 bg-transparent shadow-none">
                <CardHeader className="flex flex-row items-center gap-4">
                  <div className="rounded-full bg-primary/10 p-3 flex-shrink-0">
                    <Zap className="h-6 w-6 text-foreground" />
                  </div>
                  <CardTitle className="text-xl">ابزارهای هوش مصنوعی</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    از هوش مصنوعی مولد ما برای ایجاد توضیحات جذاب برای دوره و دریافت توصیه‌های شخصی‌سازی‌شده استفاده کنید.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="container flex h-16 items-center justify-between text-sm text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} کورس‌هاب. تمام حقوق محفوظ است.</p>
          <div className="flex gap-4">
            <Link href="#" className="hover:text-foreground">شرایط خدمات</Link>
            <Link href="#" className="hover:text-foreground">سیاست حفظ حریم خصوصی</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
