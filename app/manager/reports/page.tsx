'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import api from '@/lib/api';
import { formatDate, formatDateTime, formatCurrency } from '@/lib/utils';

export default function ReportsPage() {
  const router = useRouter();
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [groupBy, setGroupBy] = useState<'date' | 'month' | 'employee'>('month');
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    shiftType: '',
    employeeName: '',
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
  });

  useEffect(() => {
    // No authentication needed
    loadReports();
  }, [filters, router]);

  const loadReports = async () => {
    try {
      const params: any = {};
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;
      if (filters.shiftType) params.shiftType = filters.shiftType;
      if (filters.employeeName) params.employeeName = filters.employeeName;

      const response = await api.get('/shift-reports', { params });
      setReports(response.data.reports || []);
    } catch (err: any) {
      console.error('Failed to load reports:', err);
      setReports([]);
    } finally {
      setLoading(false);
    }
  };

  // Group reports by selected grouping method
  const groupReports = () => {
    if (groupBy === 'month') {
      const grouped: any = {};
      reports.forEach((report: any) => {
        const date = new Date(report.date);
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        const label = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        if (!grouped[key]) {
          grouped[key] = { label, reports: [] };
        }
        grouped[key].reports.push(report);
      });
      return Object.entries(grouped).sort((a, b) => b[0].localeCompare(a[0]));
    } else if (groupBy === 'date') {
      const grouped: any = {};
      reports.forEach((report: any) => {
        const key = report.date;
        if (!grouped[key]) {
          grouped[key] = { label: formatDate(key), reports: [] };
        }
        grouped[key].reports.push(report);
      });
      return Object.entries(grouped).sort((a, b) => b[0].localeCompare(a[0]));
    } else {
      // Group by employee
      const grouped: any = {};
      reports.forEach((report: any) => {
        const key = report.employeeName;
        if (!grouped[key]) {
          grouped[key] = { label: key, reports: [] };
        }
        grouped[key].reports.push(report);
      });
      return Object.entries(grouped).sort((a, b) => a[0].localeCompare(b[0]));
    }
  };

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center">Loading...</div>;
  }

  const groupedReports = groupReports();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="container mx-auto p-4 md:p-6 lg:p-8 space-y-6">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-lg p-6 border border-slate-200">
          <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            Shift Reports
          </h1>
          <p className="text-slate-600 mt-2">View and manage all shift reports, organized by date, month, or employee</p>
        </div>

        {/* Filters & Grouping */}
        <div className="bg-white rounded-xl shadow-md border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900">Filters & Organization</h2>
            <div className="flex gap-2">
              <Button
                variant={groupBy === 'month' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setGroupBy('month')}
              >
                📅 By Month
              </Button>
              <Button
                variant={groupBy === 'date' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setGroupBy('date')}
              >
                📆 By Date
              </Button>
              <Button
                variant={groupBy === 'employee' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setGroupBy('employee')}
              >
                👤 By Employee
              </Button>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label htmlFor="startDate" className="text-sm font-semibold">Start Date</Label>
              <Input
                id="startDate"
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                className="h-10"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endDate" className="text-sm font-semibold">End Date</Label>
              <Input
                id="endDate"
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                className="h-10"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="filterShiftType" className="text-sm font-semibold">Shift Type</Label>
              <select
                id="filterShiftType"
                className="flex h-10 w-full rounded-md border-2 border-input bg-background px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                value={filters.shiftType}
                onChange={(e) => setFilters({ ...filters, shiftType: e.target.value })}
              >
                <option value="">All Shifts</option>
                <option value="day">Day Shift</option>
                <option value="night">Night Shift</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="filterEmployee" className="text-sm font-semibold">Employee Name</Label>
              <Input
                id="filterEmployee"
                type="text"
                value={filters.employeeName}
                onChange={(e) => setFilters({ ...filters, employeeName: e.target.value })}
                placeholder="Filter by name"
                className="h-10"
              />
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            <Button 
              onClick={() => setFilters({ startDate: '', endDate: '', shiftType: '', employeeName: '', month: new Date().getMonth() + 1, year: new Date().getFullYear() })}
              variant="outline"
              size="sm"
            >
              Clear Filters
            </Button>
            <div className="flex-1"></div>
            <span className="text-sm text-slate-600 flex items-center">
              {reports.length} report{reports.length !== 1 ? 's' : ''} found
            </span>
          </div>
        </div>

        {/* Grouped Reports Display */}
        {reports.length === 0 ? (
          <div className="bg-white rounded-xl shadow-md border border-slate-200 p-12">
            <div className="text-center text-slate-500">
              <svg className="w-20 h-20 mx-auto mb-4 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <p className="text-lg font-semibold">No reports found</p>
              <p className="text-sm mt-1">Try adjusting your filters or date range</p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {groupedReports.map(([key, group]: any) => (
              <div key={key} className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">
                <div className="bg-gradient-to-r from-indigo-500 to-purple-600 px-6 py-4">
                  <h2 className="text-xl font-bold text-white">{group.label}</h2>
                  <p className="text-indigo-100 text-sm mt-1">{group.reports.length} report{group.reports.length !== 1 ? 's' : ''}</p>
                </div>
                <div className="p-6 space-y-4">
                  {group.reports.map((report: any) => (
                    <div key={report.id} className="border-2 border-slate-200 rounded-lg p-4 hover:border-blue-300 hover:shadow-md transition-all">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="text-lg font-bold text-slate-900 capitalize">
                            {report.shiftType} Shift
                          </h3>
                          <p className="text-sm text-slate-600 mt-1">
                            📅 {formatDate(report.date)} • 👤 {report.employeeName}
                          </p>
                          <p className="text-xs text-slate-500 mt-1">
                            Submitted: {report.submittedAt ? formatDateTime(report.submittedAt) : 'Draft'}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          {report.posShiftData?.overShort !== undefined && (
                            <div className={`px-3 py-1 rounded-full text-xs font-bold ${
                              parseFloat(report.posShiftData.overShort?.toString() || '0') < 0 ? 'bg-red-100 text-red-700' :
                              parseFloat(report.posShiftData.overShort?.toString() || '0') > 0 ? 'bg-green-100 text-green-700' :
                              'bg-slate-100 text-slate-700'
                            }`}>
                              POS: {formatCurrency(parseFloat(report.posShiftData.overShort?.toString() || '0'))}
                            </div>
                          )}
                          {report.lotteryShiftData?.overShort !== undefined && (
                            <div className={`px-3 py-1 rounded-full text-xs font-bold ${
                              parseFloat(report.lotteryShiftData.overShort?.toString() || '0') < 0 ? 'bg-red-100 text-red-700' :
                              parseFloat(report.lotteryShiftData.overShort?.toString() || '0') > 0 ? 'bg-green-100 text-green-700' :
                              'bg-slate-100 text-slate-700'
                            }`}>
                              Lottery: {formatCurrency(parseFloat(report.lotteryShiftData.overShort?.toString() || '0'))}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {report.posShiftData && (
                          <div className="bg-blue-50 rounded-lg p-4 border-l-4 border-blue-500">
                            <h4 className="font-bold text-blue-900 mb-3 flex items-center gap-2">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                              </svg>
                              POS Data
                            </h4>
                            <div className="text-xs space-y-1.5 text-slate-700">
                              <div className="flex justify-between">
                                <span>AM Start Till:</span>
                                <span className="font-semibold">{formatCurrency(parseFloat(report.posShiftData.amStartTill?.toString() || '0'))}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Expected Deposit:</span>
                                <span className="font-semibold">{formatCurrency(parseFloat(report.posShiftData.expectedDeposit?.toString() || '0'))}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Total POS Sales:</span>
                                <span className="font-semibold">{formatCurrency(parseFloat(report.posShiftData.totalPosSales?.toString() || '0'))}</span>
                              </div>
                              <div className="flex justify-between font-bold pt-2 border-t border-blue-200">
                                <span>Over/Short:</span>
                                <span className={parseFloat(report.posShiftData.overShort?.toString() || '0') < 0 ? 'text-red-600' : 'text-green-600'}>
                                  {formatCurrency(parseFloat(report.posShiftData.overShort?.toString() || '0'))}
                                </span>
                              </div>
                            </div>
                          </div>
                        )}
                        {report.lotteryShiftData && (
                          <div className="bg-amber-50 rounded-lg p-4 border-l-4 border-amber-500">
                            <h4 className="font-bold text-amber-900 mb-3 flex items-center gap-2">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
                              </svg>
                              Lottery Data
                            </h4>
                            <div className="text-xs space-y-1.5 text-slate-700">
                              <div className="flex justify-between">
                                <span>AM Start Till:</span>
                                <span className="font-semibold">{formatCurrency(parseFloat(report.lotteryShiftData.amStartTill?.toString() || '0'))}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Video Cash In:</span>
                                <span className="font-semibold">{formatCurrency(parseFloat(report.lotteryShiftData.videoCashIn?.toString() || '0'))}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Total Lottery:</span>
                                <span className="font-semibold">{formatCurrency(parseFloat(report.lotteryShiftData.totalLottery?.toString() || '0'))}</span>
                              </div>
                              <div className="flex justify-between font-bold pt-2 border-t border-amber-200">
                                <span>Over/Short:</span>
                                <span className={parseFloat(report.lotteryShiftData.overShort?.toString() || '0') < 0 ? 'text-red-600' : 'text-green-600'}>
                                  {formatCurrency(parseFloat(report.lotteryShiftData.overShort?.toString() || '0'))}
                                </span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
