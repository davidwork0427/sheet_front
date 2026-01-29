'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import ShiftReportForm from '@/components/forms/ShiftReportForm';
import api from '@/lib/api';

export default function ShiftReportPage() {
  const router = useRouter();
  const params = useParams();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const date = params.date as string;
  const shiftType = params.shiftType as 'day' | 'night';

  useEffect(() => {
    // No authentication - use demo user
    setUser({ name: 'Demo User', role: 'employee' });
    setLoading(false);
  }, [router]);

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center">Loading...</div>;
  }

  if (!user) {
    return null;
  }

  if (shiftType !== 'day' && shiftType !== 'night') {
    return <div className="container mx-auto p-6">Invalid shift type</div>;
  }

  return (
    <div className="container mx-auto p-6">
      <ShiftReportForm
        date={date}
        shiftType={shiftType}
        employeeName={user.name}
      />
    </div>
  );
}
