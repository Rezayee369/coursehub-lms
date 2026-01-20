'use client';

import { createContext, useState, useEffect, ReactNode } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import type { UserProfile } from '@/lib/types';

export interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUser(user);
        const userDocRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);
        
        if (userDoc.exists()) {
          setProfile(userDoc.data() as UserProfile);
        } else {
          // Profile doesn't exist. This can happen if signup fails to create the Firestore doc.
          // Create a default 'student' profile to make the account usable.
          console.warn(
            `Profile not found for user ${user.uid}. Creating a default 'student' profile.`
          );
          
          const newProfileData = {
            uid: user.uid,
            email: user.email,
            role: 'student' as const,
            createdAt: serverTimestamp(),
            enrolledCourses: [],
            points: 0,
            badges: [],
          };
          
          try {
            await setDoc(userDocRef, newProfileData);
            const newUserDoc = await getDoc(userDocRef); // Re-fetch to get server-generated values
            if (newUserDoc.exists()) {
                setProfile(newUserDoc.data() as UserProfile);
            } else {
                setProfile(null); // Should not happen, but safe fallback
            }
          } catch (error) {
              console.error("Failed to create default user profile:", error);
              setProfile(null); // Failed to create, set profile to null
          }
        }
      } else {
        setUser(null);
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const value = { user, profile, loading };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
