'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import api from '@/lib/api';
import { formatDate } from '@/lib/utils';
import Link from 'next/link';

export default function EmployeeDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];

  useEffect(() => {
    // No authentication - use demo user
    setUser({ name: 'Demo User', role: 'employee' });
    setLoading(false);
  }, [router]);

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center">Loading...</div>;
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Employee Dashboard</h1>
        <p className="text-muted-foreground">Welcome, {user?.name}</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Day Shift Report</CardTitle>
            <CardDescription>Submit your day shift report</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="mb-4 text-sm text-muted-foreground">
              Date: {formatDate(today)}
            </p>
            <Link href={`/forms/shift-report/${todayStr}/day`}>
              <Button className="w-full">Fill Day Shift Report</Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Night Shift Report</CardTitle>
            <CardDescription>Submit your night shift report</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="mb-4 text-sm text-muted-foreground">
              Date: {formatDate(today)}
            </p>
            <Link href={`/forms/shift-report/${todayStr}/night`}>
              <Button className="w-full">Fill Night Shift Report</Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Past Submissions</CardTitle>
            <CardDescription>View your submitted reports</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/forms/history">
              <Button variant="outline" className="w-full">View History</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
