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
          CourseHub
        </Link>
        <nav className="flex items-center gap-2">
          <Button variant="ghost" asChild>
            <Link href="/login">Sign In</Link>
          </Button>
          <Button asChild>
            <Link href="/signup">Get Started</Link>
          </Button>
        </nav>
      </header>

      <main className="flex-1">
        <section className="py-24 text-center md:py-32 lg:py-40">
          <div className="container">
            <h1 className="text-4xl font-extrabold tracking-tighter sm:text-6xl md:text-7xl lg:text-8xl">
              Knowledge, Distilled.
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
              A premium learning platform for the modern student and the ambitious instructor. Clean, focused, and powerful.
            </p>
            <div className="mt-8 flex justify-center gap-4">
              <Button size="lg" asChild>
                <Link href="/signup">Get Started Free</Link>
              </Button>
              <Button size="lg" variant="outline">
                Browse Courses
              </Button>
            </div>
          </div>
        </section>

        <section className="py-20 md:py-28 bg-secondary/50">
          <div className="container">
            <div className="mb-16 text-center">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Everything You Need to Succeed
              </h2>
              <p className="mt-4 text-lg text-muted-foreground">
                A powerful suite of tools for students and teachers alike.
              </p>
            </div>
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              <Card className="border-0 bg-transparent shadow-none">
                <CardHeader className="flex flex-row items-center gap-4">
                  <div className="rounded-full bg-primary/10 p-3 flex-shrink-0">
                    <GraduationCap className="h-6 w-6 text-foreground" />
                  </div>
                  <CardTitle className="text-xl">Learn and Grow</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Access a vast library of courses from industry experts. Learn at your own pace and achieve your personal and professional goals.
                  </p>
                </CardContent>
              </Card>
              <Card className="border-0 bg-transparent shadow-none">
                <CardHeader className="flex flex-row items-center gap-4">
                  <div className="rounded-full bg-primary/10 p-3 flex-shrink-0">
                    <PenTool className="h-6 w-6 text-foreground" />
                  </div>
                  <CardTitle className="text-xl">Become an Instructor</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Share your expertise with a global audience. Our intuitive tools make it easy to create, manage, and sell your online courses.
                  </p>
                </CardContent>
              </Card>
              <Card className="border-0 bg-transparent shadow-none">
                <CardHeader className="flex flex-row items-center gap-4">
                  <div className="rounded-full bg-primary/10 p-3 flex-shrink-0">
                    <Zap className="h-6 w-6 text-foreground" />
                  </div>
                  <CardTitle className="text-xl">AI-Powered Tools</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Leverage our generative AI to create compelling course descriptions and get personalized recommendations.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="container flex h-16 items-center justify-between text-sm text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} CourseHub. All rights reserved.</p>
          <div className="flex gap-4">
            <Link href="#" className="hover:text-foreground">Terms of Service</Link>
            <Link href="#" className="hover:text-foreground">Privacy Policy</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
