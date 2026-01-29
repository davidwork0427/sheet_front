'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import api from '@/lib/api';
import { formatDate, formatDateTime, formatCurrency } from '@/lib/utils';

export default function HistoryPage() {
  const router = useRouter();
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // No authentication needed
    api.get('/shift-reports')
      .then((response) => {
        setReports(response.data.reports);
      })
      .catch((err) => {
        console.error('Failed to load reports:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [router]);

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center">Loading...</div>;
  }

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Submission History</h1>

      {reports.length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <p className="text-muted-foreground">No reports submitted yet.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {reports.map((report) => (
            <Card key={report.id}>
              <CardHeader>
                <CardTitle className="capitalize">
                  {report.shiftType} Shift - {formatDate(report.date)}
                </CardTitle>
                <CardDescription>
                  Submitted: {report.submittedAt ? formatDateTime(report.submittedAt) : 'Draft'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  {report.posShiftData && (
                    <div>
                      <h3 className="font-semibold mb-2">POS Data</h3>
                      <div className="text-sm space-y-1">
                        <p>Total POS Sales: {formatCurrency(parseFloat(report.posShiftData.totalPosSales?.toString() || '0'))}</p>
                        <p>Over/Short: <span className={parseFloat(report.posShiftData.overShort?.toString() || '0') < 0 ? 'text-destructive' : 'text-green-600'}>
                          {formatCurrency(parseFloat(report.posShiftData.overShort?.toString() || '0'))}
                        </span></p>
                      </div>
                    </div>
                  )}
                  {report.lotteryShiftData && (
                    <div>
                      <h3 className="font-semibold mb-2">Lottery Data</h3>
                      <div className="text-sm space-y-1">
                        <p>Video Cash In: {formatCurrency(parseFloat(report.lotteryShiftData.videoCashIn?.toString() || '0'))}</p>
                        <p>Total Lottery: {formatCurrency(parseFloat(report.lotteryShiftData.totalLottery?.toString() || '0'))}</p>
                        <p>Over/Short: <span className={parseFloat(report.lotteryShiftData.overShort?.toString() || '0') < 0 ? 'text-destructive' : 'text-green-600'}>
                          {formatCurrency(parseFloat(report.lotteryShiftData.overShort?.toString() || '0'))}
                        </span></p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
