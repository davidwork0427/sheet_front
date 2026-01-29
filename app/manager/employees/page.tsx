'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import api from '@/lib/api';
import { formatCurrency, formatDateTime } from '@/lib/utils';

export default function EmployeesPage() {
  const router = useRouter();
  const [totals, setTotals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // No authentication needed
    loadEmployeeTotals();
  }, [router]);

  const loadEmployeeTotals = async () => {
    try {
      const response = await api.get('/aggregates/employee-totals');
      setTotals(response.data.totals);
    } catch (err: any) {
      console.error('Failed to load employee totals:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="container mx-auto p-4 md:p-6 lg:p-8 space-y-6">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-lg p-6 border border-slate-200">
          <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-emerald-600 to-green-600 bg-clip-text text-transparent">
            Employee Performance Tracking
          </h1>
          <p className="text-slate-600 mt-2">Monitor cash shortages, overages, and till accuracy by employee</p>
        </div>

        {totals.length === 0 ? (
          <div className="bg-white rounded-xl shadow-md border border-slate-200 p-12">
            <div className="text-center text-slate-500">
              <svg className="w-20 h-20 mx-auto mb-4 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
              <p className="text-lg font-semibold">No employee data available</p>
              <p className="text-sm mt-1">Employee totals will appear here once shift reports are submitted</p>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {totals.map((total: any) => {
              const netAmount = (total.totalOverage || 0) - (total.totalShortage || 0);
              const isShort = netAmount < 0;
              const isOver = netAmount > 0;
              const accuracy = total.totalShortage + total.totalOverage === 0 ? 100 : 
                Math.max(0, 100 - (Math.abs(netAmount) / Math.max(total.totalOverage + total.totalShortage, 1)) * 100);

              return (
                <div key={total.id || total.employeeName} className="bg-white rounded-xl shadow-lg border-2 border-slate-200 overflow-hidden hover:shadow-xl transition-shadow">
                  <div className={`p-6 ${
                    isShort ? 'bg-gradient-to-br from-red-500 to-rose-600' :
                    isOver ? 'bg-gradient-to-br from-green-500 to-emerald-600' :
                    'bg-gradient-to-br from-slate-500 to-slate-600'
                  }`}>
                    <div className="flex items-center justify-between text-white">
                      <div>
                        <p className="text-sm font-medium opacity-90">Employee</p>
                        <h3 className="text-2xl font-bold mt-1">{total.employeeName}</h3>
                      </div>
                      <div className="bg-white bg-opacity-20 rounded-full p-3">
                        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                      </div>
                    </div>
                    <p className="text-xs text-white opacity-75 mt-3">
                      Last Updated: {formatDateTime(total.lastUpdated)}
                    </p>
                  </div>
                  <div className="p-6 space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-red-50 rounded-lg p-4 border-l-4 border-red-500">
                        <p className="text-xs text-red-600 font-semibold uppercase mb-1">Total Shortage</p>
                        <p className="text-2xl font-bold text-red-700">
                          {formatCurrency(total.totalShortage || 0)}
                        </p>
                      </div>
                      <div className="bg-green-50 rounded-lg p-4 border-l-4 border-green-500">
                        <p className="text-xs text-green-600 font-semibold uppercase mb-1">Total Overage</p>
                        <p className="text-2xl font-bold text-green-700">
                          {formatCurrency(total.totalOverage || 0)}
                        </p>
                      </div>
                    </div>
                    <div className={`rounded-lg p-4 border-2 ${
                      isShort ? 'bg-red-50 border-red-300' :
                      isOver ? 'bg-green-50 border-green-300' :
                      'bg-slate-50 border-slate-300'
                    }`}>
                      <div className="flex items-center justify-between">
                        <p className={`text-sm font-bold uppercase ${
                          isShort ? 'text-red-700' :
                          isOver ? 'text-green-700' :
                          'text-slate-700'
                        }`}>Net Balance</p>
                        <div className={`px-3 py-1 rounded-full text-xs font-bold ${
                          isShort ? 'bg-red-200 text-red-800' :
                          isOver ? 'bg-green-200 text-green-800' :
                          'bg-slate-200 text-slate-800'
                        }`}>
                          {isShort ? '⚠️ SHORT' : isOver ? '✅ OVER' : '✓ BALANCED'}
                        </div>
                      </div>
                      <p className={`text-3xl font-bold mt-2 ${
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
  );
}
