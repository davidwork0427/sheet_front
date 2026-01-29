'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import api from '@/lib/api';
import { formatCurrency, formatDateTime, formatDate } from '@/lib/utils';

export default function EmployeeDashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [myReports, setMyReports] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);
  const [todayReport, setTodayReport] = useState<any>(null);

  useEffect(() => {
    loadUserData();
    loadMyReports();
    
    // Auto-refresh every 30 seconds for live monitoring
    const interval = setInterval(() => {
      loadMyReports();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const loadUserData = async () => {
    try {
      // TODO: Enable when authentication is ready
      // const response = await api.get('/auth/me');
      // setUser(response.data.user);
      
      // For now, use sample user data
      setUser({
        name: 'John Smith',
        email: 'john@example.com',
        role: 'employee'
      });
    } catch (err) {
      console.error('Failed to load user data:', err);
      // router.push('/login'); // Disabled for development
    }
  };

  const loadMyReports = async () => {
    try {
      const response = await api.get('/shift-reports/my-reports');
      setMyReports(response.data.reports || []);
      
      // Check if today's report exists
      const today = new Date().toISOString().split('T')[0];
      const todaysReports = response.data.reports?.filter((r: any) => r.date === today) || [];
      setTodayReport(todaysReports[0] || null);
    } catch (err: any) {
      console.error('Failed to load reports:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleNewReport = (shiftType: 'day' | 'night') => {
    const today = new Date().toISOString().split('T')[0];
    router.push(`/forms/shift-report/${today}/${shiftType}`);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  const today = new Date().toISOString().split('T')[0];
  const todaysReports = myReports.filter(r => r.date === today);
  const hasDayReport = todaysReports.some(r => r.shiftType === 'day');
  const hasNightReport = todaysReports.some(r => r.shiftType === 'night');

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="container mx-auto p-4 md:p-6 lg:p-8 space-y-6">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-lg p-6 border border-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                My Dashboard
              </h1>
              <p className="text-slate-600 mt-2">Welcome back, <span className="font-semibold">{user?.name}</span></p>
            </div>
            <div className="flex items-center gap-2">
              <div className="bg-green-100 text-green-700 px-4 py-2 rounded-lg font-medium flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                Employee
              </div>
            </div>
          </div>
        </div>

        {/* Today's Shift Actions */}
        <div className="bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl shadow-lg p-6 text-white">
          <h2 className="text-2xl font-bold mb-4">Today's Shift Report</h2>
          <p className="text-blue-100 mb-6">{formatDate(today)}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className={`bg-white bg-opacity-20 rounded-lg p-6 border-2 ${hasDayReport ? 'border-green-400' : 'border-white border-opacity-30'}`}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold">Day Shift</h3>
                {hasDayReport && (
                  <span className="bg-green-500 text-white px-3 py-1 rounded-full text-xs font-bold">
                    ✓ Submitted
                  </span>
                )}
              </div>
              {hasDayReport ? (
                <p className="text-sm text-blue-100">Your day shift report has been submitted</p>
              ) : (
                <Button
                  onClick={() => handleNewReport('day')}
                  className="w-full bg-white text-blue-600 hover:bg-blue-50 font-semibold"
                >
                  Start Day Shift Report
                </Button>
              )}
            </div>
            <div className={`bg-white bg-opacity-20 rounded-lg p-6 border-2 ${hasNightReport ? 'border-green-400' : 'border-white border-opacity-30'}`}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold">Night Shift</h3>
                {hasNightReport && (
                  <span className="bg-green-500 text-white px-3 py-1 rounded-full text-xs font-bold">
                    ✓ Submitted
                  </span>
                )}
              </div>
              {hasNightReport ? (
                <p className="text-sm text-blue-100">Your night shift report has been submitted</p>
              ) : (
                <Button
                  onClick={() => handleNewReport('night')}
                  className="w-full bg-white text-indigo-600 hover:bg-indigo-50 font-semibold"
                >
                  Start Night Shift Report
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Recent Submissions */}
        <div className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">
          <div className="bg-gradient-to-r from-emerald-500 to-green-600 px-6 py-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              My Recent Submissions
            </h3>
            <p className="text-emerald-100 text-sm mt-1">Your last 10 shift reports</p>
          </div>
          <div className="p-6">
            {myReports.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                <svg className="w-20 h-20 mx-auto mb-4 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="text-lg font-semibold">No reports yet</p>
                <p className="text-sm mt-1">Submit your first shift report to get started</p>
              </div>
            ) : (
              <div className="space-y-4">
                {myReports.slice(0, 10).map((report) => {
                  const isToday = report.date === today;
                  const posOverShort = report.posShiftData?.overShort || 0;
                  const lotteryOverShort = report.lotteryShiftData?.overShort || 0;
                  
                  return (
                    <div key={report.id} className={`border-2 rounded-lg p-4 transition-all ${
                      isToday ? 'border-blue-300 bg-blue-50' : 'border-slate-200 hover:border-blue-200'
                    }`}>
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h4 className="font-bold text-lg text-slate-900 capitalize flex items-center gap-2">
                            {report.shiftType} Shift
                            {isToday && <span className="bg-blue-500 text-white px-2 py-1 rounded text-xs">Today</span>}
                          </h4>
                          <p className="text-sm text-slate-600 mt-1">
                            📅 {formatDate(report.date)}
                          </p>
                          <p className="text-xs text-slate-500 mt-1">
                            {report.submittedAt ? `Submitted: ${formatDateTime(report.submittedAt)}` : 'Draft'}
                          </p>
                        </div>
                        <div className="flex flex-col gap-2 items-end">
                          {posOverShort !== 0 && (
                            <div className={`px-3 py-1 rounded-full text-xs font-bold ${
                              posOverShort < 0 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                            }`}>
                              POS: {formatCurrency(posOverShort)}
                            </div>
                          )}
                          {lotteryOverShort !== 0 && (
                            <div className={`px-3 py-1 rounded-full text-xs font-bold ${
                              lotteryOverShort < 0 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                            }`}>
                              Lottery: {formatCurrency(lotteryOverShort)}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {report.posShiftData && (
                          <div className="bg-blue-50 rounded p-3 border-l-4 border-blue-500">
                            <p className="text-xs font-semibold text-blue-900 mb-2">POS Data</p>
                            <div className="text-xs space-y-1 text-slate-700">
                              <div className="flex justify-between">
                                <span>Expected Deposit:</span>
                                <span className="font-semibold">{formatCurrency(report.posShiftData.expectedDeposit)}</span>
                              </div>
                              <div className="flex justify-between font-bold pt-1 border-t border-blue-200">
                                <span>Over/Short:</span>
                                <span className={posOverShort < 0 ? 'text-red-600' : 'text-green-600'}>
                                  {formatCurrency(posOverShort)}
                                </span>
                              </div>
                            </div>
                          </div>
                        )}
                        {report.lotteryShiftData && (
                          <div className="bg-amber-50 rounded p-3 border-l-4 border-amber-500">
                            <p className="text-xs font-semibold text-amber-900 mb-2">Lottery Data</p>
                            <div className="text-xs space-y-1 text-slate-700">
                              <div className="flex justify-between">
                                <span>Video Cash In:</span>
                                <span className="font-semibold">{formatCurrency(report.lotteryShiftData.videoCashIn)}</span>
                              </div>
                              <div className="flex justify-between font-bold pt-1 border-t border-amber-200">
                                <span>Over/Short:</span>
                                <span className={lotteryOverShort < 0 ? 'text-red-600' : 'text-green-600'}>
                                  {formatCurrency(lotteryOverShort)}
                                </span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Important Information */}
        <div className="bg-gradient-to-r from-yellow-50 to-amber-50 border-l-4 border-yellow-500 rounded-lg p-6 shadow-md">
          <div className="flex items-start gap-3">
            <svg className="w-6 h-6 text-yellow-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            <div>
              <p className="font-bold text-yellow-900 text-sm mb-2">Important Notes:</p>
              <ul className="text-sm text-yellow-800 space-y-1 list-disc list-inside">
                <li>You have <strong>10 minutes</strong> after submission to edit your report</li>
                <li>You cannot edit reports from previous days</li>
                <li>Make sure all highlighted fields are filled before submitting</li>
                <li>Contact your manager if you need to correct a submitted report</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
