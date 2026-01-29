'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import api from '@/lib/api';
import { formatCurrency, formatDateTime, formatDate } from '@/lib/utils';

export default function ManagerDashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedWeek, setSelectedWeek] = useState(getWeekStartDate(new Date()));
  const [selectedMonth, setSelectedMonth] = useState({ year: new Date().getFullYear(), month: new Date().getMonth() + 1 });
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [missingReports, setMissingReports] = useState<any>(null);
  const [weeklyData, setWeeklyData] = useState<any>(null);
  const [monthlyData, setMonthlyData] = useState<any>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  function getWeekStartDate(date: Date): string {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is Sunday
    const monday = new Date(d.setDate(diff));
    return monday.toISOString().split('T')[0];
  }

  useEffect(() => {
    // No authentication needed
    if (viewMode === 'daily') {
      loadDashboardData();
      loadMissingReports();
    } else if (viewMode === 'weekly') {
      loadWeeklyData();
    } else if (viewMode === 'monthly') {
      loadMonthlyData();
    }
  }, [selectedDate, selectedWeek, selectedMonth, viewMode, router]);

  // Auto-refresh every 30 seconds when enabled
  useEffect(() => {
    if (!autoRefresh) return;

    const intervalId = setInterval(() => {
      if (viewMode === 'daily') {
        loadDashboardData();
        loadMissingReports();
      } else if (viewMode === 'weekly') {
        loadWeeklyData();
      } else if (viewMode === 'monthly') {
        loadMonthlyData();
      }
      setLastRefresh(new Date());
    }, 30000); // 30 seconds

    return () => clearInterval(intervalId);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRefresh, viewMode, selectedDate, selectedWeek, selectedMonth.month, selectedMonth.year]);

  const loadDashboardData = async () => {
    try {
      const response = await api.get('/dashboard/overview', {
        params: { date: selectedDate },
      });
      setDashboardData(response.data);
    } catch (err: any) {
      console.error('Failed to load dashboard data:', err);
      setDashboardData({
        aggregates: {
          totalVideoCashIn: 0,
          totalPosDeposit: 0,
          totalLotteryDeposit: 0,
        },
        recentSubmissions: [],
        employeeTotals: [],
      });
    } finally {
      setLoading(false);
    }
  };

  const loadMissingReports = async () => {
    try {
      const response = await api.get('/dashboard/missing-reports', {
        params: { date: selectedDate },
      });
      setMissingReports(response.data);
    } catch (err) {
      // If API fails, use empty mock data
      console.error('Failed to load missing reports', err);
      setMissingReports({ missingReports: [] });
    }
  };

  const loadWeeklyData = async () => {
    try {
      const weekStart = new Date(selectedWeek);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);
      
      const dates = [];
      for (let d = new Date(weekStart); d <= weekEnd; d.setDate(d.getDate() + 1)) {
        dates.push(new Date(d).toISOString().split('T')[0]);
      }

      const allReports = await Promise.all(
        dates.map(date => api.get('/aggregates/daily/' + date).catch(() => ({ data: { aggregates: null } })))
      );

      const weeklyTotals = allReports.reduce((acc: any, res: any) => {
        const agg = res.data?.aggregates || { totalVideoCashIn: 0, totalPosDeposit: 0, totalLotteryDeposit: 0 };
        return {
          totalVideoCashIn: acc.totalVideoCashIn + (agg.totalVideoCashIn || 0),
          totalPosDeposit: acc.totalPosDeposit + (agg.totalPosDeposit || 0),
          totalLotteryDeposit: acc.totalLotteryDeposit + (agg.totalLotteryDeposit || 0),
        };
      }, { totalVideoCashIn: 0, totalPosDeposit: 0, totalLotteryDeposit: 0 });

      setWeeklyData({ aggregates: weeklyTotals, dates });
    } catch (err) {
      console.error('Failed to load weekly data', err);
      setWeeklyData({ aggregates: { totalVideoCashIn: 0, totalPosDeposit: 0, totalLotteryDeposit: 0 }, dates: [] });
    }
  };

  const loadMonthlyData = async () => {
    try {
      const response = await api.get(`/aggregates/month/${selectedMonth.year}/${selectedMonth.month}`);
      setMonthlyData({ aggregates: response.data.aggregates });
    } catch (err) {
      console.error('Failed to load monthly data', err);
      setMonthlyData({ aggregates: { totalVideoCashIn: 0, totalPosDeposit: 0, totalLotteryDeposit: 0 } });
    }
  };

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center">Loading...</div>;
  }

  if (!dashboardData) {
    return <div className="container mx-auto p-6">Failed to load dashboard data</div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="container mx-auto p-4 md:p-6 lg:p-8 space-y-6">
        {/* Header with Live Status */}
        <div className="bg-white rounded-xl shadow-lg p-6 border border-slate-200">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                Manager Dashboard
              </h1>
              <div className="flex items-center gap-3 mt-2">
                <div className={`flex items-center gap-2 text-sm ${autoRefresh ? 'text-green-600' : 'text-slate-500'}`}>
                  <div className={`w-2 h-2 rounded-full ${autoRefresh ? 'bg-green-500 animate-pulse' : 'bg-slate-400'}`}></div>
                  <span className="font-medium">{autoRefresh ? 'Live' : 'Paused'}</span>
                </div>
                <span className="text-xs text-slate-500">
                  Last updated: {lastRefresh.toLocaleTimeString()}
                </span>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant={autoRefresh ? 'default' : 'outline'}
                size="sm"
                onClick={() => setAutoRefresh(!autoRefresh)}
                className="flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                {autoRefresh ? 'Auto-Refresh ON' : 'Auto-Refresh OFF'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (viewMode === 'daily') {
                    loadDashboardData();
                    loadMissingReports();
                  } else if (viewMode === 'weekly') {
                    loadWeeklyData();
                  } else if (viewMode === 'monthly') {
                    loadMonthlyData();
                  }
                  setLastRefresh(new Date());
                }}
              >
                Refresh Now
              </Button>
            </div>
          </div>
        </div>

        {/* View Mode & Date Selection */}
        <div className="bg-white rounded-xl shadow-md p-6 border border-slate-200">
          <div className="flex flex-wrap gap-4 items-end">
            <div className="flex gap-2">
              <Button
                variant={viewMode === 'daily' ? 'default' : 'outline'}
                onClick={() => setViewMode('daily')}
                className={viewMode === 'daily' ? 'bg-gradient-to-r from-blue-600 to-indigo-600' : ''}
              >
                📅 Daily
              </Button>
              <Button
                variant={viewMode === 'weekly' ? 'default' : 'outline'}
                onClick={() => setViewMode('weekly')}
                className={viewMode === 'weekly' ? 'bg-gradient-to-r from-blue-600 to-indigo-600' : ''}
              >
                📊 Weekly
              </Button>
              <Button
                variant={viewMode === 'monthly' ? 'default' : 'outline'}
                onClick={() => setViewMode('monthly')}
                className={viewMode === 'monthly' ? 'bg-gradient-to-r from-blue-600 to-indigo-600' : ''}
              >
                📈 Monthly
              </Button>
            </div>
            {viewMode === 'daily' && (
              <div className="flex-1 min-w-[200px]">
                <Label htmlFor="date" className="text-sm font-semibold text-slate-700">Select Date</Label>
                <Input
                  id="date"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full mt-2 h-11 border-2 focus:border-blue-500"
                />
              </div>
            )}
            {viewMode === 'weekly' && (
              <div className="flex-1 min-w-[200px]">
                <Label htmlFor="week" className="text-sm font-semibold text-slate-700">Select Week (Monday)</Label>
                <Input
                  id="week"
                  type="date"
                  value={selectedWeek}
                  onChange={(e) => setSelectedWeek(e.target.value)}
                  className="w-full mt-2 h-11 border-2 focus:border-blue-500"
                />
              </div>
            )}
            {viewMode === 'monthly' && (
              <div className="flex gap-3">
                <div>
                  <Label htmlFor="month" className="text-sm font-semibold text-slate-700">Month</Label>
                  <select
                    id="month"
                    value={selectedMonth.month}
                    onChange={(e) => setSelectedMonth({ ...selectedMonth, month: parseInt(e.target.value) })}
                    className="flex h-11 w-32 mt-2 rounded-md border-2 border-input bg-background px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  >
                    {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((month, idx) => (
                      <option key={idx} value={idx + 1}>{month}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="year" className="text-sm font-semibold text-slate-700">Year</Label>
                  <Input
                    id="year"
                    type="number"
                    min="2020"
                    max="2030"
                    value={selectedMonth.year}
                    onChange={(e) => setSelectedMonth({ ...selectedMonth, year: parseInt(e.target.value) })}
                    className="w-28 mt-2 h-11 border-2 focus:border-blue-500"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Enhanced Totals Cards */}
        <div className="grid gap-6 md:grid-cols-3">
          {/* Video Cash In Card */}
          <div className="bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl shadow-lg p-6 text-white">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-purple-100 text-sm font-medium uppercase tracking-wide">Video Cash In</p>
                <p className="text-xs text-purple-200 mt-1">
                  {viewMode === 'daily' && 'Total for selected date'}
                  {viewMode === 'weekly' && 'Total for selected week'}
                  {viewMode === 'monthly' && `${new Date(selectedMonth.year, selectedMonth.month - 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`}
                </p>
              </div>
              <div className="bg-white bg-opacity-20 rounded-lg p-3">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
            <p className="text-4xl md:text-5xl font-bold mt-4 mb-2">
              {formatCurrency(
                viewMode === 'daily' ? (dashboardData?.aggregates?.totalVideoCashIn || 0) :
                viewMode === 'weekly' ? (weeklyData?.aggregates?.totalVideoCashIn || 0) :
                (monthlyData?.aggregates?.totalVideoCashIn || 0)
              )}
            </p>
            <div className="flex items-center gap-2 mt-3">
              <span className="text-xs bg-white bg-opacity-20 px-2 py-1 rounded">Final Daily Total</span>
            </div>
          </div>

          {/* POS Deposit Card */}
          <div className="bg-gradient-to-br from-blue-500 to-cyan-600 rounded-xl shadow-lg p-6 text-white">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-blue-100 text-sm font-medium uppercase tracking-wide">POS Deposit</p>
                <p className="text-xs text-blue-200 mt-1">
                  {viewMode === 'daily' && 'Total for selected date'}
                  {viewMode === 'weekly' && 'Total for selected week'}
                  {viewMode === 'monthly' && `${new Date(selectedMonth.year, selectedMonth.month - 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`}
                </p>
              </div>
              <div className="bg-white bg-opacity-20 rounded-lg p-3">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                </svg>
              </div>
            </div>
            <p className="text-4xl md:text-5xl font-bold mt-4 mb-2">
              {formatCurrency(
                viewMode === 'daily' ? (dashboardData?.aggregates?.totalPosDeposit || 0) :
                viewMode === 'weekly' ? (weeklyData?.aggregates?.totalPosDeposit || 0) :
                (monthlyData?.aggregates?.totalPosDeposit || 0)
              )}
            </p>
            <div className="flex items-center gap-2 mt-3">
              <span className="text-xs bg-white bg-opacity-20 px-2 py-1 rounded">Final Deposit Total</span>
            </div>
          </div>

          {/* Lottery Deposit Card */}
          <div className="bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl shadow-lg p-6 text-white">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-amber-100 text-sm font-medium uppercase tracking-wide">Lottery Deposit</p>
                <p className="text-xs text-amber-200 mt-1">
                  {viewMode === 'daily' && 'Total for selected date'}
                  {viewMode === 'weekly' && 'Total for selected week'}
                  {viewMode === 'monthly' && `${new Date(selectedMonth.year, selectedMonth.month - 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`}
                </p>
              </div>
              <div className="bg-white bg-opacity-20 rounded-lg p-3">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
                </svg>
              </div>
            </div>
            <p className="text-4xl md:text-5xl font-bold mt-4 mb-2">
              {formatCurrency(
                viewMode === 'daily' ? (dashboardData?.aggregates?.totalLotteryDeposit || 0) :
                viewMode === 'weekly' ? (weeklyData?.aggregates?.totalLotteryDeposit || 0) :
                (monthlyData?.aggregates?.totalLotteryDeposit || 0)
              )}
            </p>
            <div className="flex items-center gap-2 mt-3">
              <span className="text-xs bg-white bg-opacity-20 px-2 py-1 rounded">Final Deposit Total</span>
            </div>
          </div>
        </div>

      {/* Missing Reports Alert (Daily view only) */}
      {viewMode === 'daily' && missingReports && missingReports.missingReports.length > 0 && (
        <Card className="mb-6 border-destructive">
          <CardHeader>
            <CardTitle className="text-destructive">Missing Reports</CardTitle>
            <CardDescription>
              The following employees have not submitted reports for {new Date(selectedDate).toLocaleDateString()}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {missingReports.missingReports.map((missing: any, idx: number) => (
                <div key={idx} className="text-sm">
                  <span className="font-semibold capitalize">{missing.employeeName}</span> - {missing.shiftType} shift
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {/* Recent Submissions */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Submissions</CardTitle>
            <CardDescription>Latest submitted reports</CardDescription>
          </CardHeader>
          <CardContent>
            {dashboardData?.recentSubmissions?.length === 0 ? (
              <p className="text-muted-foreground">No recent submissions</p>
            ) : (
              <div className="space-y-4">
                {dashboardData?.recentSubmissions?.slice(0, 5).map((report: any) => (
                  <div key={report.id} className="border-b pb-3 last:border-0">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-semibold capitalize">
                          {report.employeeName} - {report.shiftType} shift
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {formatDate(report.date)} • {report.submittedAt ? formatDateTime(report.submittedAt) : 'Draft'}
                        </p>
                      </div>
                    </div>
                    {report.posShiftData && (
                      <p className="text-sm mt-1">
                        POS Over/Short:{' '}
                        <span className={parseFloat(report.posShiftData.overShort?.toString() || '0') < 0 ? 'text-destructive' : 'text-green-600'}>
                          {formatCurrency(parseFloat(report.posShiftData.overShort?.toString() || '0'))}
                        </span>
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

          {/* Enhanced Employee Shortage/Overage Tracking */}
          <div className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">
            <div className="bg-gradient-to-r from-emerald-500 to-green-600 px-6 py-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
                Employee Till Tracking
              </h3>
              <p className="text-emerald-100 text-sm mt-1">Running totals of shortages & overages</p>
            </div>
            <div className="p-6">
              {dashboardData?.employeeTotals?.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <svg className="w-16 h-16 mx-auto mb-3 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p>No employee totals available</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {dashboardData?.employeeTotals?.map((total: any) => {
                    const netAmount = (total.totalOverage || 0) - (total.totalShortage || 0);
                    const isShort = netAmount < 0;
                    const isOver = netAmount > 0;

                    return (
                      <div key={total.id || total.employeeName} className="border-2 border-slate-200 rounded-lg p-4 hover:border-blue-300 transition-colors">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <p className="font-bold text-lg text-slate-900">{total.employeeName}</p>
                            <p className="text-xs text-slate-500 mt-1">
                              Last Updated: {formatDateTime(total.lastUpdated)}
                            </p>
                          </div>
                          <div className={`px-3 py-1 rounded-full text-sm font-bold ${
                            isShort ? 'bg-red-100 text-red-700' :
                            isOver ? 'bg-green-100 text-green-700' :
                            'bg-slate-100 text-slate-700'
                          }`}>
                            {isShort ? '⚠️ SHORT' : isOver ? '✅ OVER' : '✓ EVEN'}
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                          <div className="bg-red-50 rounded-lg p-3 border-l-4 border-red-500">
                            <p className="text-xs text-red-600 font-semibold uppercase">Shortage</p>
                            <p className="text-xl font-bold text-red-700 mt-1">
                              {formatCurrency(total.totalShortage || 0)}
                            </p>
                          </div>
                          <div className="bg-green-50 rounded-lg p-3 border-l-4 border-green-500">
                            <p className="text-xs text-green-600 font-semibold uppercase">Overage</p>
                            <p className="text-xl font-bold text-green-700 mt-1">
                              {formatCurrency(total.totalOverage || 0)}
                            </p>
                          </div>
                          <div className={`rounded-lg p-3 border-l-4 ${
                            isShort ? 'bg-red-50 border-red-500' :
                            isOver ? 'bg-green-50 border-green-500' :
                            'bg-slate-50 border-slate-500'
                          }`}>
                            <p className={`text-xs font-semibold uppercase ${
                              isShort ? 'text-red-600' :
                              isOver ? 'text-green-600' :
                              'text-slate-600'
                            }`}>Net Total</p>
                            <p className={`text-xl font-bold mt-1 ${
                              isShort ? 'text-red-700' :
                              isOver ? 'text-green-700' :
                              'text-slate-700'
                            }`}>
                              {formatCurrency(netAmount)}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
