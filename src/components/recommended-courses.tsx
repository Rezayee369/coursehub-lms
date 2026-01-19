'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { recommendCourses, type RecommendCoursesOutput } from '@/ai/flows/personalized-course-recommendations';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from './ui/carousel';
import { Skeleton } from './ui/skeleton';
import { Lightbulb } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';

export default function RecommendedCourses() {
  const { user } = useAuth();
  const [recommendations, setRecommendations] = useState<RecommendCoursesOutput['courseRecommendations']>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.uid) {
      const getRecommendations = async () => {
        setLoading(true);
        // Check local storage first
        const cachedRecs = localStorage.getItem(`recs_${user.uid}`);
        if (cachedRecs) {
          try {
            const parsedRecs = JSON.parse(cachedRecs);
            if (Array.isArray(parsedRecs) && parsedRecs.length > 0) {
              setRecommendations(parsedRecs);
              setLoading(false);
              return;
            }
          } catch (e) {
            // if parsing fails, remove the invalid data
            localStorage.removeItem(`recs_${user.uid}`);
          }
        }

        // If not in cache, fetch from AI
        try {
          const result = await recommendCourses({ studentId: user.uid });
          if (result.courseRecommendations && result.courseRecommendations.length > 0) {
            setRecommendations(result.courseRecommendations);
            // Store in local storage
            localStorage.setItem(`recs_${user.uid}`, JSON.stringify(result.courseRecommendations));
          }
        } catch (error) {
          console.error("Failed to get course recommendations:", error);
          // Don't show an error to the user, just show no recommendations.
        } finally {
          setLoading(false);
        }
      };
      getRecommendations();
    } else {
        setLoading(false);
    }
  }, [user]);

  if (loading) {
    return (
       <div className="w-full mb-12">
        <h2 className="text-3xl font-bold tracking-tight mb-6">Just for You</h2>
        <Carousel
          opts={{
            align: 'start',
          }}
          className="w-full"
        >
          <CarouselContent>
            {[...Array(3)].map((_, i) => (
              <CarouselItem key={i} className="md:basis-1/2 lg:basis-1/3">
                <div className="p-1 h-full">
                  <Skeleton className="h-44 w-full" />
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>
      </div>
    );
  }

  if (recommendations.length === 0) {
    return null;
  }

  return (
    <div className="w-full mb-12">
      <h2 className="text-3xl font-bold tracking-tight mb-6">Just for You</h2>
      <Carousel
        opts={{
          align: "start",
          loop: true,
        }}
        className="w-full"
      >
        <CarouselContent>
          {recommendations.map((rec) => (
            <CarouselItem key={rec.courseId} className="md:basis-1/2 lg:basis-1/3">
              <div className="p-1 h-full">
                <Card className="h-full bg-accent/20 border-accent/50">
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span className="line-clamp-1">{rec.title}</span>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Lightbulb className="h-5 w-5 text-accent cursor-pointer" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="max-w-xs">{rec.reason}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </CardTitle>
                    <CardDescription className="line-clamp-2 h-[40px]">{rec.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm font-semibold text-accent">Recommended because: <span className="font-normal italic">"{rec.reason}"</span></p>
                  </CardContent>
                </Card>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>
    </div>
  );
}
