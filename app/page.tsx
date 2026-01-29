'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to manager dashboard immediately
    router.push('/manager/dashboard');
  }, [router]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="z-10 max-w-5xl w-full items-center justify-center font-mono text-sm">
        <h1 className="text-4xl font-bold text-center mb-4">
          Financial Tracking System
        </h1>
        <p className="text-center text-gray-600">
          Redirecting to dashboard...
        </p>
      </div>
    </main>
  );
}
