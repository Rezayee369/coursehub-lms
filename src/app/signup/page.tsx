'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useToast } from '@/hooks/use-toast';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { BookOpenCheck } from 'lucide-react';
import Link from 'next/link';
import { useLanguage } from '@/providers/language-provider';

const formSchemaFactory = (t: any) => z
  .object({
    email: z.string().email({ message: t('signup.emailInvalid') }),
    password: z.string().min(6, { message: t('signup.passwordMin') }),
    confirmPassword: z.string(),
    role: z.enum(['student', 'instructor'], {
      required_error: t('signup.roleRequired'),
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: t('signup.passwordMismatch'),
    path: ['confirmPassword'],
  });

export default function SignupPage() {
  const { toast } = useToast();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const { t, language } = useLanguage();
  const formSchema = formSchemaFactory(t);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
      role: 'student',
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        values.email,
        values.password
      );
      const user = userCredential.user;

      const userData: any = {
        uid: user.uid,
        email: user.email,
        role: values.role,
        createdAt: serverTimestamp(),
        points: 0,
        badges: [],
      };

      if (values.role === 'student') {
        userData.enrolledCourses = [];
      }

      await setDoc(doc(db, 'users', user.uid), userData);

      toast({
        title: t('signup.toastSuccessTitle'),
        description: t('signup.toastSuccessDescription'),
      });
      router.push('/dashboard');
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: t('signup.toastErrorTitle'),
        description: error.message || t('signup.toastErrorDescription'),
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-background">
      <div className="flex flex-col items-center justify-center mb-8 text-center">
        <Link href="/" className="flex items-center gap-2 font-bold text-xl mb-4">
          <BookOpenCheck className="h-10 w-10 text-primary" />
        </Link>
        <h1 className="text-4xl font-bold tracking-tight">{t('signup.createAccount')}</h1>
        <p className="text-muted-foreground mt-2">{t('signup.subtitle')}</p>
      </div>
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-2xl">{t('signup.title')}</CardTitle>
          <CardDescription>
            {t('signup.description')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('signup.emailLabel')}</FormLabel>
                    <FormControl>
                      <Input placeholder={t('signup.emailPlaceholder')} {...field} disabled={isLoading} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('signup.passwordLabel')}</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder={t('signup.passwordPlaceholder')} {...field} disabled={isLoading} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('signup.confirmPasswordLabel')}</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder={t('signup.confirmPasswordPlaceholder')} {...field} disabled={isLoading} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                  <FormItem className="space-y-3">
                    <FormLabel>{t('signup.roleLabel')}</FormLabel>
                    <FormControl>
                      <RadioGroup
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        className="flex gap-4"
                        dir={language === 'fa' ? 'rtl' : 'ltr'}
                        disabled={isLoading}
                      >
                        <FormItem className="flex items-center gap-x-3 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="student" />
                          </FormControl>
                          <FormLabel className="font-normal">{t('signup.roleStudent')}</FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center gap-x-3 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="instructor" />
                          </FormControl>
                          <FormLabel className="font-normal">{t('signup.roleInstructor')}</FormLabel>
                        </FormItem>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? t('signup.loadingButton') : t('signup.button')}
              </Button>
            </form>
          </Form>
          <div className="mt-4 text-center text-sm">
            {t('signup.haveAccount')}{' '}
            <Link href="/login" className="underline font-medium text-primary hover:text-primary/80">
              {t('signup.loginLink')}
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
