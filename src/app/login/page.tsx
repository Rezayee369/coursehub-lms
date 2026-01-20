"use client";

import { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { useRouter } from "next/navigation";
import Link from 'next/link';
import { auth } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BookOpenCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "@/providers/language-provider";

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { t } = useTranslation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      await signInWithEmailAndPassword(auth, email, password);
      router.push("/dashboard");
    } catch (err: any) {
      let description = t('login.toastErrorDescription'); // Default message
      switch (err.code) {
        case 'auth/user-not-found':
        case 'auth/invalid-email':
          description = t('login.toastErrorUserNotFound');
          break;
        case 'auth/wrong-password':
        case 'auth/invalid-credential':
          description = t('login.toastErrorWrongPassword');
          break;
      }
      toast({
        variant: "destructive",
        title: t('login.toastErrorTitle'),
        description: description,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4">
       <div className="flex flex-col items-center justify-center mb-8 text-center">
         <Link href="/" className="flex items-center gap-2 font-bold text-xl mb-4">
            <BookOpenCheck className="h-10 w-10 text-primary" />
         </Link>
        <h1 className="text-4xl font-bold tracking-tight">{t('login.welcome')}</h1>
        <p className="text-muted-foreground mt-2">{t('login.subtitle')}</p>
      </div>
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-2xl">{t('login.title')}</CardTitle>
          <CardDescription>
           {t('login.description')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">{t('login.emailLabel')}</Label>
              <Input
                id="email"
                type="email"
                placeholder={t('login.emailPlaceholder')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">{t('login.passwordLabel')}</Label>
              <Input
                id="password"
                type="password"
                placeholder={t('login.passwordPlaceholder')}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>
            <Button
              type="submit"
              className="w-full"
              disabled={isLoading}
            >
              {isLoading ? t('login.loadingButton') : t('login.button')}
            </Button>
          </form>
           <div className="mt-4 text-center text-sm">
            {t('login.noAccount')}{' '}
            <Link href="/signup" className="underline font-medium text-primary hover:text-primary/80">
              {t('login.signupLink')}
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
