'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import api from '@/lib/api';
import { formatCurrency } from '@/lib/utils';

const shiftReportSchema = z.object({
  date: z.string(),
  shiftType: z.enum(['day', 'night']),
  employeeName: z.string().min(1),
  atmReport: z.object({
    amount: z.number().min(0),
  }).optional(),
  posShiftData: z.object({
    amStartTill: z.number().min(0),
    expectedDeposit: z.number().min(0),
    lotteryTillAdded: z.number().min(0),
    transferBankActuallyHave: z.number().min(0),
    comments: z.string().optional(),
  }).optional(),
  barbackTipOut: z.object({
    totalTipsMade: z.number().min(0),
    barbackTipOut: z.number().min(0),
  }).optional(),
  lotteryShiftData: z.object({
    amStartTill: z.number().min(0),
    videoCashIn: z.number().min(0),
    onlineSales: z.number().min(0),
    extraMoneyAdded: z.number().min(0).optional(),
    extraMoneyAddedDayshift: z.number().min(0).optional(),
    extraMoneyAddedNightshift: z.number().min(0).optional(),
    onlineValidate: z.number().min(0),
    freeTickets: z.number().min(0),
    scratchItValidate: z.number().min(0),
    miscPayout: z.number().min(0),
    miscPayoutDayshift: z.number().min(0).optional(),
    miscPayoutNightshift: z.number().min(0).optional(),
    transferBank: z.number().min(0),
    comments: z.string().optional(),
  }).optional(),
  lotteryDraws: z.array(z.object({
    drawAmount: z.number().min(0),
    drawNumber: z.number().int().min(1).max(8),
  })).optional(),
  transferBankDeposits: z.array(z.object({
    denominationType: z.enum(['coin', '1', '2', '5', '10', '20', '50', '100']),
    transferBankAmount: z.number().min(0),
    depositAmount: z.number().min(0),
  })).optional(),
  transferBankDetails: z.object({
    transferBankBlueBag: z.number().min(0).optional(),
    depositShouldHave: z.number().min(0).optional(),
    actuallyHaveBlackBag: z.number().min(0).optional(),
    totalCashDeposit: z.number().min(0).optional(),
  }).optional(),
});

type ShiftReportFormData = z.infer<typeof shiftReportSchema>;

interface ShiftReportFormProps {
  date: string;
  shiftType: 'day' | 'night';
  employeeName: string;
}

export default function ShiftReportForm({ date, shiftType, employeeName }: ShiftReportFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [calculations, setCalculations] = useState<any>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ShiftReportFormData>({
    resolver: zodResolver(shiftReportSchema),
    defaultValues: {
      date,
      shiftType,
      employeeName,
      lotteryDraws: Array(8).fill(null).map((_, i) => ({ drawAmount: 0, drawNumber: i + 1 })),
      transferBankDeposits: [
        { denominationType: 'coin', transferBankAmount: 0, depositAmount: 0 },
        { denominationType: '1', transferBankAmount: 0, depositAmount: 0 },
        { denominationType: '2', transferBankAmount: 0, depositAmount: 0 },
        { denominationType: '5', transferBankAmount: 0, depositAmount: 0 },
        { denominationType: '10', transferBankAmount: 0, depositAmount: 0 },
        { denominationType: '20', transferBankAmount: 0, depositAmount: 0 },
        { denominationType: '50', transferBankAmount: 0, depositAmount: 0 },
        { denominationType: '100', transferBankAmount: 0, depositAmount: 0 },
      ],
    },
  });

  // Watch Barback Tip Out for validation
  const barbackFields = watch(['barbackTipOut.totalTipsMade', 'barbackTipOut.barbackTipOut']);
  
  // Watch POS fields for calculations
  const posFields = watch(['posShiftData.amStartTill', 'posShiftData.expectedDeposit', 'posShiftData.lotteryTillAdded', 'posShiftData.transferBankActuallyHave']);
  const lotteryFields = watch([
    'lotteryShiftData.amStartTill',
    'lotteryShiftData.videoCashIn',
    'lotteryShiftData.onlineSales',
    'lotteryShiftData.extraMoneyAdded',
    'lotteryShiftData.extraMoneyAddedDayshift',
    'lotteryShiftData.extraMoneyAddedNightshift',
    'lotteryShiftData.onlineValidate',
    'lotteryShiftData.freeTickets',
    'lotteryShiftData.scratchItValidate',
    'lotteryShiftData.miscPayout',
    'lotteryShiftData.miscPayoutDayshift',
    'lotteryShiftData.miscPayoutNightshift',
    'lotteryShiftData.transferBank',
  ]);

  // Calculate POS totals
  useEffect(() => {
    const [amStartTill, expectedDeposit, lotteryTillAdded, transferBankActuallyHave] = posFields;
    if (amStartTill && expectedDeposit && lotteryTillAdded !== undefined && transferBankActuallyHave !== undefined) {
      const totalPosSales = expectedDeposit - amStartTill - lotteryTillAdded;
      const transferBankShouldHave = amStartTill + totalPosSales + lotteryTillAdded;
      const overShort = transferBankActuallyHave - transferBankShouldHave;
      setCalculations((prev: any) => ({
        ...prev,
        pos: {
          totalPosSales,
          transferBankShouldHave,
          overShort,
        },
      }));
    }
  }, [posFields]);

  // Calculate Lottery totals
  useEffect(() => {
    const [
      amStartTill,
      videoCashIn,
      onlineSales,
      extraMoneyAdded,
      extraMoneyAddedDayshift,
      extraMoneyAddedNightshift,
      onlineValidate,
      freeTickets,
      scratchItValidate,
      miscPayout,
      miscPayoutDayshift,
      miscPayoutNightshift,
      transferBank,
    ] = lotteryFields;

    if (
      amStartTill !== undefined &&
      videoCashIn !== undefined &&
      onlineSales !== undefined &&
      onlineValidate !== undefined &&
      freeTickets !== undefined &&
      scratchItValidate !== undefined &&
      miscPayout !== undefined &&
      transferBank !== undefined
    ) {
      const totalExtraMoneyAdded = (extraMoneyAdded || 0) + (extraMoneyAddedDayshift || 0) + (extraMoneyAddedNightshift || 0);
      const totalMiscPayout = (miscPayout || 0) + (miscPayoutDayshift || 0) + (miscPayoutNightshift || 0);
      const moneyGivenToPos = onlineValidate + freeTickets + scratchItValidate + totalMiscPayout;
      const videoValidate = videoCashIn;
      const totalLottery = amStartTill + videoCashIn + onlineSales + totalExtraMoneyAdded - moneyGivenToPos - transferBank;
      const overShort = totalLottery - (amStartTill + videoCashIn + onlineSales + totalExtraMoneyAdded - moneyGivenToPos - transferBank);

      setCalculations((prev: any) => ({
        ...prev,
        lottery: {
          moneyGivenToPos,
          videoValidate,
          totalLottery,
          overShort,
        },
      }));
    }
  }, [lotteryFields]);

  const onSubmit = async (data: ShiftReportFormData) => {
    setLoading(true);
    setError('');

    try {
      // Convert form data to API format
      const formData = {
        ...data,
        atmReport: data.atmReport ? {
          amount: Number(data.atmReport.amount),
        } : undefined,
        posShiftData: data.posShiftData ? {
          amStartTill: Number(data.posShiftData.amStartTill),
          expectedDeposit: Number(data.posShiftData.expectedDeposit),
          lotteryTillAdded: Number(data.posShiftData.lotteryTillAdded),
          transferBankActuallyHave: Number(data.posShiftData.transferBankActuallyHave),
          comments: data.posShiftData.comments || undefined,
        } : undefined,
        barbackTipOut: data.barbackTipOut ? {
          totalTipsMade: Number(data.barbackTipOut.totalTipsMade),
          barbackTipOut: Number(data.barbackTipOut.barbackTipOut),
        } : undefined,
        lotteryShiftData: data.lotteryShiftData ? {
          amStartTill: Number(data.lotteryShiftData.amStartTill),
          videoCashIn: Number(data.lotteryShiftData.videoCashIn),
          onlineSales: Number(data.lotteryShiftData.onlineSales),
          extraMoneyAdded: data.lotteryShiftData.extraMoneyAdded ? Number(data.lotteryShiftData.extraMoneyAdded) : undefined,
          extraMoneyAddedDayshift: data.lotteryShiftData.extraMoneyAddedDayshift ? Number(data.lotteryShiftData.extraMoneyAddedDayshift) : undefined,
          extraMoneyAddedNightshift: data.lotteryShiftData.extraMoneyAddedNightshift ? Number(data.lotteryShiftData.extraMoneyAddedNightshift) : undefined,
          onlineValidate: Number(data.lotteryShiftData.onlineValidate),
          freeTickets: Number(data.lotteryShiftData.freeTickets),
          scratchItValidate: Number(data.lotteryShiftData.scratchItValidate),
          miscPayout: Number(data.lotteryShiftData.miscPayout),
          miscPayoutDayshift: data.lotteryShiftData.miscPayoutDayshift ? Number(data.lotteryShiftData.miscPayoutDayshift) : undefined,
          miscPayoutNightshift: data.lotteryShiftData.miscPayoutNightshift ? Number(data.lotteryShiftData.miscPayoutNightshift) : undefined,
          transferBank: Number(data.lotteryShiftData.transferBank),
          comments: data.lotteryShiftData.comments || undefined,
        } : undefined,
        lotteryDraws: data.lotteryDraws?.filter(d => d.drawAmount > 0).map(d => ({
          drawAmount: Number(d.drawAmount),
          drawNumber: d.drawNumber,
        })),
        transferBankDeposits: data.transferBankDeposits?.filter(d => d.transferBankAmount > 0 || d.depositAmount > 0),
        transferBankDetails: data.transferBankDetails ? {
          transferBankBlueBag: data.transferBankDetails.transferBankBlueBag ? Number(data.transferBankDetails.transferBankBlueBag) : undefined,
          depositShouldHave: data.transferBankDetails.depositShouldHave ? Number(data.transferBankDetails.depositShouldHave) : undefined,
          actuallyHaveBlackBag: data.transferBankDetails.actuallyHaveBlackBag ? Number(data.transferBankDetails.actuallyHaveBlackBag) : undefined,
          totalCashDeposit: data.transferBankDetails.totalCashDeposit ? Number(data.transferBankDetails.totalCashDeposit) : undefined,
        } : undefined,
      };

      const response = await api.post('/shift-reports', formData);
      const reportId = response.data.shiftReport.id;

      // Submit the report
      await api.post(`/shift-reports/${reportId}/submit`);

      router.push('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to submit report');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-7xl mx-auto p-4 md:p-6 lg:p-8">
      {error && (
        <div className="rounded-lg bg-red-50 border-l-4 border-red-500 p-4 shadow-sm">
          <p className="text-sm font-medium text-red-800">{error}</p>
        </div>
      )}

      {/* Header Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4 bg-gradient-to-br from-slate-50 to-slate-100 border border-slate-200 p-4 md:p-6 rounded-xl shadow-sm">
        <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded-lg shadow-sm">
          <p className="font-bold text-xs md:text-sm text-blue-900 uppercase tracking-wide">DAY SHIFT</p>
          <p className="text-xs mt-2 text-blue-700">Fill out name on Line 5. Run ATM Report and Enter Amount Here</p>
        </div>
        <div className="bg-indigo-50 border-l-4 border-indigo-500 p-4 rounded-lg shadow-sm">
          <p className="font-bold text-xs md:text-sm text-indigo-900 uppercase tracking-wide text-center">NIGHT SHIFT</p>
          <p className="text-xs mt-2 text-indigo-700 text-center">Fill out name on line 5</p>
        </div>
        <div className="bg-pink-50 border-l-4 border-pink-500 p-4 rounded-lg shadow-sm">
          <p className="text-xs font-semibold text-pink-900">Morning Bartenders</p>
          <p className="text-xs mt-1 text-pink-700">Don't forget to add your coin that's in the till's, to your POS and Lotto Start Till's</p>
        </div>
      </div>

      {/* Report Title */}
      <div className="text-center py-4 md:py-6 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl shadow-md">
        <p className="font-bold text-xl md:text-2xl capitalize tracking-wide">{shiftType} Shift Report</p>
        <p className="text-sm md:text-base mt-2 opacity-90">
          {new Date(date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
        <p className="text-sm opacity-75 mt-1">Employee: {employeeName}</p>
      </div>

      {/* ATM Report Section (Day Shift only) */}
      {shiftType === 'day' && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-md overflow-hidden">
          <div className="bg-gradient-to-r from-orange-500 to-amber-500 px-4 md:px-6 py-3 md:py-4">
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
              </svg>
              <p className="font-bold text-sm md:text-base text-white">Must Run ATM Report by 9:30 AM</p>
            </div>
          </div>
          <div className="p-4 md:p-6">
            <Label htmlFor="atmAmount" className="text-sm font-semibold text-slate-700 mb-2 block">ATM Report Amount</Label>
            <Input
              id="atmAmount"
              type="number"
              step="0.01"
              className="bg-amber-50 border-amber-300 focus:border-amber-500 focus:ring-amber-500 max-w-xs h-12 text-lg font-semibold"
              placeholder="$0.00"
              {...register('atmReport.amount', { valueAsNumber: true })}
            />
          </div>
        </div>
      )}

      {/* POS SECTION - Day and Night Shift Side by Side */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-4 md:px-6 py-3">
          <h3 className="font-bold text-base md:text-lg text-white">POS Shift Data</h3>
          <p className="text-xs md:text-sm text-blue-50 mt-1">Point of Sale cash management and reconciliation</p>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          {/* Day Shift POS */}
          <div className="p-4 md:p-6 space-y-4 bg-gradient-to-br from-blue-50 to-indigo-50">
            <h4 className="font-bold text-sm md:text-base text-blue-900 border-b-2 border-blue-300 pb-2">DAY SHIFT POS</h4>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Label className="text-xs md:text-sm flex-1 font-medium">AM START TILL <span className="text-green-600">(+)</span></Label>
                <Input
                  type="number"
                  step="0.01"
                  className="w-28 md:w-32 h-10 text-sm font-semibold bg-white border-blue-300 focus:border-blue-500 focus:ring-blue-500"
                  placeholder="$0.00"
                  {...register('posShiftData.amStartTill', { valueAsNumber: true })}
                />
              </div>
              <div className="flex items-center gap-3">
                <Label className="text-xs md:text-sm flex-1 font-medium">EXPECTED DEPOSIT <span className="text-blue-600">(+/-)</span></Label>
                <Input
                  type="number"
                  step="0.01"
                  className="w-28 md:w-32 h-10 text-sm font-semibold bg-white border-blue-300 focus:border-blue-500 focus:ring-blue-500"
                  placeholder="$0.00"
                  {...register('posShiftData.expectedDeposit', { valueAsNumber: true })}
                />
              </div>
              <div className="flex items-center gap-3">
                <Label className="text-xs md:text-sm flex-1 font-medium">$ ADDED FROM LOTTERY TILL <span className="text-green-600">(+)</span></Label>
                <Input
                  type="number"
                  step="0.01"
                  className="w-28 md:w-32 h-10 text-sm font-semibold bg-white border-blue-300 focus:border-blue-500 focus:ring-blue-500"
                  placeholder="$0.00"
                  {...register('posShiftData.lotteryTillAdded', { valueAsNumber: true })}
                />
              </div>
              <div className="flex items-center gap-3 bg-blue-100 p-2 rounded">
                <Label className="text-xs md:text-sm flex-1 font-bold">TOTAL POS SALES <span className="text-blue-600">(=)</span></Label>
                <span className="w-28 md:w-32 text-center font-bold text-blue-900 bg-white px-3 py-2 rounded border-2 border-blue-300">
                  {formatCurrency(calculations?.pos?.totalPosSales || 0)}
                </span>
              </div>
              <div className="flex items-center gap-3 bg-blue-100 p-2 rounded">
                <Label className="text-xs md:text-sm flex-1 font-bold">TRANSFER BANK SHOULD HAVE <span className="text-blue-600">(=)</span></Label>
                <span className="w-28 md:w-32 text-center font-bold text-blue-900 bg-white px-3 py-2 rounded border-2 border-blue-300">
                  {formatCurrency(calculations?.pos?.transferBankShouldHave || 0)}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <Label className="text-xs md:text-sm flex-1 font-medium">TRANSFER BANK ACTUALLY HAVE</Label>
                <Input
                  type="number"
                  step="0.01"
                  className="w-28 md:w-32 h-10 text-sm font-semibold bg-white border-blue-300 focus:border-blue-500 focus:ring-blue-500"
                  placeholder="$0.00"
                  {...register('posShiftData.transferBankActuallyHave', { valueAsNumber: true })}
                />
              </div>
              <div className="flex items-center gap-3 bg-gradient-to-r from-orange-100 to-amber-100 p-2 rounded">
                <Label className="text-xs md:text-sm flex-1 font-bold text-orange-900">OVER/SHORT</Label>
                <span className={`w-28 md:w-32 text-center font-bold ${
                  calculations?.pos?.overShort === 0 ? 'text-green-700' : 
                  calculations?.pos?.overShort > 0 ? 'text-green-700' : 'text-red-700'
                } bg-white px-3 py-2 rounded border-2`}>
                  {calculations?.pos?.overShort === 0 ? 'Even' : formatCurrency(calculations?.pos?.overShort || 0)}
                </span>
              </div>
              <div className="pt-3">
                <Label className="text-xs md:text-sm font-medium mb-2 block">COMMENTS: FILL OUT BELOW</Label>
                <textarea
                  className="w-full min-h-[80px] rounded-md border border-blue-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:ring-blue-500"
                  placeholder="Enter comments..."
                  {...register('posShiftData.comments')}
                />
              </div>
            </div>
          </div>

          {/* Night Shift POS */}
          <div className="p-4 md:p-6 space-y-4 bg-gradient-to-br from-indigo-50 to-purple-50">
            <h4 className="font-bold text-sm md:text-base text-indigo-900 border-b-2 border-indigo-300 pb-2">NIGHT SHIFT POS</h4>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Label className="text-xs md:text-sm flex-1 font-medium">AM START TILL <span className="text-green-600">(+)</span></Label>
                <Input
                  type="number"
                  step="0.01"
                  className="w-28 md:w-32 h-10 text-sm font-semibold bg-white border-indigo-300 focus:border-indigo-500 focus:ring-indigo-500"
                  placeholder="$0.00"
                  {...register('posShiftData.amStartTill', { valueAsNumber: true })}
                />
              </div>
              <div className="flex items-center gap-3">
                <Label className="text-xs md:text-sm flex-1 font-medium">EXPECTED DEPOSIT <span className="text-blue-600">(+/-)</span></Label>
                <Input
                  type="number"
                  step="0.01"
                  className="w-28 md:w-32 h-10 text-sm font-semibold bg-white border-indigo-300 focus:border-indigo-500 focus:ring-indigo-500"
                  placeholder="$0.00"
                  {...register('posShiftData.expectedDeposit', { valueAsNumber: true })}
                />
              </div>
              <div className="flex items-center gap-3">
                <Label className="text-xs md:text-sm flex-1 font-medium">$ ADDED FROM LOTTERY TILL <span className="text-green-600">(+)</span></Label>
                <Input
                  type="number"
                  step="0.01"
                  className="w-28 md:w-32 h-10 text-sm font-semibold bg-white border-indigo-300 focus:border-indigo-500 focus:ring-indigo-500"
                  placeholder="$0.00"
                  {...register('posShiftData.lotteryTillAdded', { valueAsNumber: true })}
                />
              </div>
              <div className="flex items-center gap-3 bg-indigo-100 p-2 rounded">
                <Label className="text-xs md:text-sm flex-1 font-bold">TOTAL POS SALES <span className="text-blue-600">(=)</span></Label>
                <span className="w-28 md:w-32 text-center font-bold text-indigo-900 bg-white px-3 py-2 rounded border-2 border-indigo-300">
                  {formatCurrency(calculations?.pos?.totalPosSales || 0)}
                </span>
              </div>
              {shiftType === 'night' && (
                <div className="flex items-center gap-3">
                  <Label className="text-xs md:text-sm flex-1 font-medium">TRANSFER BANK [Red Bag]</Label>
                  <Input
                    type="number"
                    step="0.01"
                    className="w-28 md:w-32 h-10 text-sm font-semibold bg-white border-indigo-300 focus:border-indigo-500 focus:ring-indigo-500"
                    placeholder="$0.00"
                    {...register('transferBankDetails.transferBankBlueBag', { valueAsNumber: true })}
                  />
                </div>
              )}
              <div className="flex items-center gap-3 bg-indigo-100 p-2 rounded">
                <Label className="text-xs md:text-sm flex-1 font-bold">DEPOSIT SHOULD HAVE <span className="text-blue-600">(=)</span></Label>
                <span className="w-28 md:w-32 text-center font-bold text-indigo-900 bg-white px-3 py-2 rounded border-2 border-indigo-300">
                  {formatCurrency(calculations?.pos?.transferBankShouldHave || 0)}
                </span>
              </div>
              {shiftType === 'night' && (
                <div className="flex items-center gap-3">
                  <Label className="text-xs md:text-sm flex-1 font-medium">DEPOSIT ACTUALLY HAVE</Label>
                  <Input
                    type="number"
                    step="0.01"
                    className="w-28 md:w-32 h-10 text-sm font-semibold bg-white border-indigo-300 focus:border-indigo-500 focus:ring-indigo-500"
                    placeholder="$0.00"
                    {...register('transferBankDetails.depositShouldHave', { valueAsNumber: true })}
                  />
                </div>
              )}
              <div className="flex items-center gap-3 bg-gradient-to-r from-orange-100 to-amber-100 p-2 rounded">
                <Label className="text-xs md:text-sm flex-1 font-bold text-orange-900">OVER/SHORT</Label>
                <span className={`w-28 md:w-32 text-center font-bold ${
                  calculations?.pos?.overShort === 0 ? 'text-green-700' : 
                  calculations?.pos?.overShort > 0 ? 'text-green-700' : 'text-red-700'
                } bg-white px-3 py-2 rounded border-2`}>
                  {calculations?.pos?.overShort === 0 ? 'Even' : formatCurrency(calculations?.pos?.overShort || 0)}
                </span>
              </div>
              <div className="pt-3">
                <Label className="text-xs md:text-sm font-medium mb-2 block">COMMENTS: FILL OUT BELOW</Label>
                <textarea
                  className="w-full min-h-[80px] rounded-md border border-indigo-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:ring-indigo-500"
                  placeholder="Enter comments..."
                  {...register('posShiftData.comments')}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Barback Tip Out Section */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-md overflow-hidden">
        <div className="bg-gradient-to-r from-yellow-500 to-amber-500 px-4 md:px-6 py-3">
          <h3 className="font-bold text-base md:text-lg text-white">Barback Tip Out Information</h3>
          <p className="text-xs md:text-sm text-yellow-50 mt-1">Total tips made while barback is on shift</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          <div className="p-4 md:p-6 bg-yellow-50">
            <Label className="text-sm font-semibold text-slate-700 mb-2 block">Day Shift - Total Tips Made</Label>
            <Input
              type="number"
              step="0.01"
              className="bg-white border-yellow-300 focus:border-yellow-500 focus:ring-yellow-500 h-11 text-base font-semibold"
              placeholder="$0.00"
              {...register('barbackTipOut.totalTipsMade', { valueAsNumber: true })}
            />
          </div>
          <div className="p-4 md:p-6 bg-yellow-50">
            <Label className="text-sm font-semibold text-slate-700 mb-2 block">Night Shift - Total Tips Made</Label>
            <Input
              type="number"
              step="0.01"
              className="bg-white border-yellow-300 focus:border-yellow-500 focus:ring-yellow-500 h-11 text-base font-semibold"
              placeholder="$0.00"
              {...register('barbackTipOut.totalTipsMade', { valueAsNumber: true })}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          <div className="p-4 md:p-6 bg-amber-50">
            <Label className="text-sm font-semibold text-red-700 mb-2 block flex items-center gap-2">
              <span>Day Shift - Barback Tip Out</span>
              <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded">20% min</span>
            </Label>
            <Input
              type="number"
              step="0.01"
              className={`bg-white border-amber-300 focus:border-amber-500 focus:ring-amber-500 h-11 text-base font-semibold ${
                barbackFields[0] && barbackFields[1] && barbackFields[1] < barbackFields[0] * 0.2
                  ? 'border-red-500 bg-red-50 ring-2 ring-red-200'
                  : ''
              }`}
              placeholder="$0.00"
              {...register('barbackTipOut.barbackTipOut', { valueAsNumber: true })}
            />
            {barbackFields[0] && (
              <p className="text-xs text-blue-600 font-medium mt-2">
                Minimum required: {formatCurrency((barbackFields[0] as number) * 0.2)}
              </p>
            )}
          </div>
          <div className="p-4 md:p-6 bg-amber-50">
            <Label className="text-sm font-semibold text-red-700 mb-2 block flex items-center gap-2">
              <span>Night Shift - Barback Tip Out</span>
              <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded">20% min</span>
            </Label>
            <Input
              type="number"
              step="0.01"
              className="bg-white border-amber-300 focus:border-amber-500 focus:ring-amber-500 h-11 text-base font-semibold"
              placeholder="$0.00"
              {...register('barbackTipOut.barbackTipOut', { valueAsNumber: true })}
            />
          </div>
        </div>
      </div>

      {/* Lottery Draws Section (Day Shift only) */}
      {shiftType === 'day' && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-md overflow-hidden">
          <div className="bg-gradient-to-r from-amber-500 to-yellow-500 px-4 md:px-6 py-3">
            <h3 className="font-bold text-base md:text-lg text-white">Lottery Machine Draws During Day Shift</h3>
          </div>
          <div className="p-4 md:p-6 bg-gradient-to-br from-yellow-50 to-amber-50">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 md:gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="space-y-2">
                  <Label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                    <span className="text-green-600 text-sm">+</span>
                    Draw {i + 1}
                  </Label>
                  <Input
                    type="number"
                    step="0.01"
                    className="h-11 text-sm font-semibold bg-white border-amber-300 focus:border-amber-500 focus:ring-amber-500"
                    placeholder="$0.00"
                    {...register(`lotteryDraws.${i}.drawAmount`, { valueAsNumber: true })}
                  />
                </div>
              ))}
            </div>
            <div className="mt-6 p-4 bg-gradient-to-r from-slate-100 to-slate-200 rounded-lg border-2 border-slate-300 shadow-inner">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  <span className="font-bold text-base text-slate-700">TOTAL DRAWS:</span>
                  <span className="text-red-600 text-lg font-bold">−</span>
                </div>
                <span className="font-bold text-xl text-slate-900 bg-white px-4 py-2 rounded-lg border-2 border-slate-300 shadow-sm">
                  {formatCurrency(
                    watch('lotteryDraws')?.reduce((sum: number, d: any) => sum + (d?.drawAmount || 0), 0) || 0
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Lottery Till Section - Table Layout - BOTH SHIFTS VISIBLE */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        {/* Day Shift Lottery Till - Always show all fields as editable for day shift */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-yellow-500 to-amber-500 px-4 py-3">
            <p className="font-bold text-sm md:text-base text-white tracking-wide">DAY SHIFT LOTTERY TILL</p>
          </div>
          <div className="divide-y divide-slate-100">
            {/* Day Shift Input rows - ALL EDITABLE */}
            <div className="flex items-center px-3 md:px-4 py-2.5 hover:bg-yellow-50 transition-colors">
              <span className="text-xs md:text-sm flex-1 font-medium text-slate-700">AM START TILL</span>
              <span className="text-green-600 text-xs md:text-sm font-bold mr-2">+</span>
              <Input
                type="number"
                step="0.01"
                className="w-24 md:w-28 h-9 text-xs md:text-sm bg-yellow-50 border-yellow-300 focus:border-yellow-500 focus:ring-yellow-500 font-semibold"
                placeholder="$0.00"
                {...register('lotteryShiftData.amStartTill', { valueAsNumber: true })}
              />
            </div>
            <div className="flex items-center px-3 md:px-4 py-2.5 hover:bg-yellow-50 transition-colors">
              <span className="text-xs md:text-sm flex-1 font-medium text-slate-700">VIDEO CASH IN</span>
              <span className="text-green-600 text-xs md:text-sm font-bold mr-2">+</span>
              <Input
                type="number"
                step="0.01"
                className="w-24 md:w-28 h-9 text-xs md:text-sm bg-yellow-50 border-yellow-300 focus:border-yellow-500 focus:ring-yellow-500 font-semibold"
                placeholder="$0.00"
                {...register('lotteryShiftData.videoCashIn', { valueAsNumber: true })}
              />
            </div>
            <div className="flex items-center px-3 md:px-4 py-2.5 hover:bg-yellow-50 transition-colors">
              <span className="text-xs md:text-sm flex-1 font-medium text-slate-700">Online Sales</span>
              <span className="text-green-600 text-xs md:text-sm font-bold mr-2">+</span>
              <Input
                type="number"
                step="0.01"
                className="w-24 md:w-28 h-9 text-xs md:text-sm bg-yellow-50 border-yellow-300 focus:border-yellow-500 focus:ring-yellow-500 font-semibold"
                placeholder="$0.00"
                {...register('lotteryShiftData.onlineSales', { valueAsNumber: true })}
              />
            </div>
            {shiftType === 'day' && (
              <div className="flex items-center px-3 md:px-4 py-2.5 hover:bg-yellow-50 transition-colors">
                <span className="text-xs md:text-sm flex-1 font-medium text-slate-700">Extra Money Added</span>
                <span className="text-green-600 text-xs md:text-sm font-bold mr-2">+</span>
                <Input
                  type="number"
                  step="0.01"
                  className="w-24 md:w-28 h-9 text-xs md:text-sm bg-yellow-50 border-yellow-300 focus:border-yellow-500 focus:ring-yellow-500 font-semibold"
                  placeholder="$0.00"
                  {...register('lotteryShiftData.extraMoneyAdded', { valueAsNumber: true })}
                />
              </div>
            )}
            <div className="flex items-center px-3 md:px-4 py-2.5 hover:bg-red-50 transition-colors">
              <span className="text-xs md:text-sm flex-1 font-medium text-slate-700">Online Validate</span>
              <span className="text-red-600 text-xs md:text-sm font-bold mr-2">−</span>
              <Input
                type="number"
                step="0.01"
                className="w-24 md:w-28 h-9 text-xs md:text-sm bg-red-50 border-red-300 focus:border-red-500 focus:ring-red-500 font-semibold"
                placeholder="$0.00"
                {...register('lotteryShiftData.onlineValidate', { valueAsNumber: true })}
              />
            </div>
            <div className="flex items-center px-3 md:px-4 py-2.5 hover:bg-red-50 transition-colors">
              <span className="text-xs md:text-sm flex-1 font-medium text-slate-700">Free Tickets</span>
              <span className="text-red-600 text-xs md:text-sm font-bold mr-2">−</span>
              <Input
                type="number"
                step="0.01"
                className="w-24 md:w-28 h-9 text-xs md:text-sm bg-red-50 border-red-300 focus:border-red-500 focus:ring-red-500 font-semibold"
                placeholder="$0.00"
                {...register('lotteryShiftData.freeTickets', { valueAsNumber: true })}
              />
            </div>
            <div className="flex items-center px-3 md:px-4 py-2.5 hover:bg-red-50 transition-colors">
              <span className="text-xs md:text-sm flex-1 font-medium text-slate-700">Scratch-it Validate</span>
              <span className="text-red-600 text-xs md:text-sm font-bold mr-2">−</span>
              <Input
                type="number"
                step="0.01"
                className="w-24 md:w-28 h-9 text-xs md:text-sm bg-red-50 border-red-300 focus:border-red-500 focus:ring-red-500 font-semibold"
                placeholder="$0.00"
                {...register('lotteryShiftData.scratchItValidate', { valueAsNumber: true })}
              />
            </div>
            {shiftType === 'day' && (
              <div className="flex items-center px-3 md:px-4 py-2.5 hover:bg-red-50 transition-colors">
                <span className="text-xs md:text-sm flex-1 font-medium text-slate-700">Misc Payout</span>
                <span className="text-red-600 text-xs md:text-sm font-bold mr-2">−</span>
                <Input
                  type="number"
                  step="0.01"
                  className="w-24 md:w-28 h-9 text-xs md:text-sm bg-red-50 border-red-300 focus:border-red-500 focus:ring-red-500 font-semibold"
                  placeholder="$0.00"
                  {...register('lotteryShiftData.miscPayout', { valueAsNumber: true })}
                />
              </div>
            )}
            <div className="flex items-center px-3 md:px-4 py-2.5 bg-blue-50">
              <span className="text-xs md:text-sm flex-1 font-medium text-slate-700">Money Given to POS</span>
              <span className="text-blue-600 text-xs md:text-sm font-bold mr-2">−</span>
              <span className="text-xs md:text-sm w-24 md:w-28 text-center font-semibold text-blue-700 bg-white px-2 py-2 rounded border">
                {formatCurrency(calculations?.lottery?.moneyGivenToPos || 0)}
              </span>
            </div>
            <div className="flex items-center px-3 md:px-4 py-2.5 bg-blue-50">
              <span className="text-xs md:text-sm flex-1 font-medium text-slate-700">Video Validate</span>
              <span className="text-blue-600 text-xs md:text-sm font-bold mr-2">−</span>
              <span className="text-xs md:text-sm w-24 md:w-28 text-center font-semibold text-blue-700 bg-white px-2 py-2 rounded border">
                {formatCurrency(calculations?.lottery?.videoValidate || 0)}
              </span>
            </div>
            <div className="flex items-center px-3 md:px-4 py-3 bg-gradient-to-r from-slate-100 to-slate-200">
              <span className="text-xs md:text-sm flex-1 font-bold text-slate-900">TOTAL LOTTERY</span>
              <span className="text-blue-600 text-xs md:text-sm font-bold mr-2">−</span>
              <span className="text-xs md:text-sm w-24 md:w-28 text-center font-bold text-slate-900 bg-white px-2 py-2 rounded border-2">
                {formatCurrency(calculations?.lottery?.totalLottery || 0)}
              </span>
            </div>
            <div className="flex items-center px-3 md:px-4 py-2.5 hover:bg-red-50 transition-colors">
              <span className="text-xs md:text-sm flex-1 font-medium text-slate-700">TRANSFER BANK</span>
              <span className="text-red-600 text-xs md:text-sm font-bold mr-2">−</span>
              <Input
                type="number"
                step="0.01"
                className="w-24 md:w-28 h-9 text-xs md:text-sm bg-red-50 border-red-300 focus:border-red-500 focus:ring-red-500 font-semibold"
                placeholder="$0.00"
                {...register('lotteryShiftData.transferBank', { valueAsNumber: true })}
              />
            </div>
            <div className="flex items-center px-3 md:px-4 py-3 bg-gradient-to-r from-orange-100 to-amber-100">
              <span className="text-xs md:text-sm flex-1 font-bold text-orange-900">OVER/SHORT</span>
              <span className={`text-xs md:text-sm font-bold ${
                calculations?.lottery?.overShort === 0 ? 'text-green-700' : 
                calculations?.lottery?.overShort > 0 ? 'text-green-700' : 'text-red-700'
              }`}>
                {calculations?.lottery?.overShort === 0 ? 'Even' : formatCurrency(calculations?.lottery?.overShort || 0)}
              </span>
            </div>
          </div>
        </div>

        {/* Night Shift Lottery Till */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-indigo-500 to-purple-500 px-4 py-3">
            <p className="font-bold text-sm md:text-base text-white tracking-wide">NIGHT SHIFT LOTTERY TILL</p>
          </div>
          <div className="divide-y divide-slate-100">
            {/* Night shift inputs - Show actual values from form */}
            <div className="flex items-center px-3 md:px-4 py-2.5 hover:bg-purple-50 transition-colors">
              <span className="text-xs md:text-sm flex-1 font-medium text-slate-700">AM START TILL</span>
              <span className="text-green-600 text-xs md:text-sm font-bold mr-2">+</span>
              <Input
                type="number"
                step="0.01"
                className="w-24 md:w-28 h-9 text-xs md:text-sm bg-purple-50 border-purple-300 focus:border-purple-500 focus:ring-purple-500 font-semibold"
                placeholder="$0.00"
                {...register('lotteryShiftData.amStartTill', { valueAsNumber: true })}
              />
            </div>
            <div className="flex items-center px-3 md:px-4 py-2.5 bg-blue-50">
              <span className="text-xs md:text-sm flex-1 font-medium text-slate-700">VIDEO CASH IN</span>
              <span className="text-green-600 text-xs md:text-sm font-bold mr-2">+</span>
              <span className="text-xs md:text-sm w-24 md:w-28 text-center font-semibold text-blue-700 bg-white px-2 py-2 rounded border">
                {formatCurrency(watch('lotteryShiftData.videoCashIn') || 0)}
              </span>
            </div>
            <div className="flex items-center px-3 md:px-4 py-2.5 bg-blue-50">
              <span className="text-xs md:text-sm flex-1 font-medium text-slate-700">Online Sales</span>
              <span className="text-green-600 text-xs md:text-sm font-bold mr-2">+</span>
              <span className="text-xs md:text-sm w-24 md:w-28 text-center font-semibold text-blue-700 bg-white px-2 py-2 rounded border">
                {formatCurrency(watch('lotteryShiftData.onlineSales') || 0)}
              </span>
            </div>
            {shiftType === 'night' && (
              <>
                <div className="flex items-center px-3 md:px-4 py-2.5 hover:bg-red-50 transition-colors">
                  <span className="text-xs md:text-sm flex-1 font-medium text-slate-700">Extra Money Added Dayshift</span>
                  <span className="text-red-600 text-xs md:text-sm font-bold mr-2">−</span>
                  <Input
                    type="number"
                    step="0.01"
                    className="w-24 md:w-28 h-9 text-xs md:text-sm bg-red-50 border-red-300 focus:border-red-500 focus:ring-red-500 font-semibold"
                    placeholder="$0.00"
                    {...register('lotteryShiftData.extraMoneyAddedDayshift', { valueAsNumber: true })}
                  />
                </div>
                <div className="flex items-center px-3 md:px-4 py-2.5 hover:bg-green-50 transition-colors">
                  <span className="text-xs md:text-sm flex-1 font-medium text-slate-700">Extra Money Added Nightshift</span>
                  <span className="text-green-600 text-xs md:text-sm font-bold mr-2">+</span>
                  <Input
                    type="number"
                    step="0.01"
                    className="w-24 md:w-28 h-9 text-xs md:text-sm bg-green-50 border-green-300 focus:border-green-500 focus:ring-green-500 font-semibold"
                    placeholder="$0.00"
                    {...register('lotteryShiftData.extraMoneyAddedNightshift', { valueAsNumber: true })}
                  />
                </div>
              </>
            )}
            <div className="flex items-center px-3 md:px-4 py-2.5 bg-blue-50">
              <span className="text-xs md:text-sm flex-1 font-medium text-slate-700">Online Validate</span>
              <span className="text-red-600 text-xs md:text-sm font-bold mr-2">−</span>
              <span className="text-xs md:text-sm w-24 md:w-28 text-center font-semibold text-blue-700 bg-white px-2 py-2 rounded border">
                {formatCurrency(watch('lotteryShiftData.onlineValidate') || 0)}
              </span>
            </div>
            <div className="flex items-center px-3 md:px-4 py-2.5 bg-blue-50">
              <span className="text-xs md:text-sm flex-1 font-medium text-slate-700">Free Tickets</span>
              <span className="text-red-600 text-xs md:text-sm font-bold mr-2">−</span>
              <span className="text-xs md:text-sm w-24 md:w-28 text-center font-semibold text-blue-700 bg-white px-2 py-2 rounded border">
                {formatCurrency(watch('lotteryShiftData.freeTickets') || 0)}
              </span>
            </div>
            <div className="flex items-center px-3 md:px-4 py-2.5 bg-blue-50">
              <span className="text-xs md:text-sm flex-1 font-medium text-slate-700">Scratch-it Validate</span>
              <span className="text-red-600 text-xs md:text-sm font-bold mr-2">−</span>
              <span className="text-xs md:text-sm w-24 md:w-28 text-center font-semibold text-blue-700 bg-white px-2 py-2 rounded border">
                {formatCurrency(watch('lotteryShiftData.scratchItValidate') || 0)}
              </span>
            </div>
            {shiftType === 'night' && (
              <>
                <div className="flex items-center px-3 md:px-4 py-2.5 hover:bg-red-50 transition-colors">
                  <span className="text-xs md:text-sm flex-1 font-medium text-slate-700">Misc Payout Dayshift</span>
                  <span className="text-red-600 text-xs md:text-sm font-bold mr-2">−</span>
                  <Input
                    type="number"
                    step="0.01"
                    className="w-24 md:w-28 h-9 text-xs md:text-sm bg-red-50 border-red-300 focus:border-red-500 focus:ring-red-500 font-semibold"
                    placeholder="$0.00"
                    {...register('lotteryShiftData.miscPayoutDayshift', { valueAsNumber: true })}
                  />
                </div>
                <div className="flex items-center px-3 md:px-4 py-2.5 hover:bg-red-50 transition-colors">
                  <span className="text-xs md:text-sm flex-1 font-medium text-slate-700">Misc Payout Nightshift</span>
                  <span className="text-red-600 text-xs md:text-sm font-bold mr-2">−</span>
                  <Input
                    type="number"
                    step="0.01"
                    className="w-24 md:w-28 h-9 text-xs md:text-sm bg-red-50 border-red-300 focus:border-red-500 focus:ring-red-500 font-semibold"
                    placeholder="$0.00"
                    {...register('lotteryShiftData.miscPayoutNightshift', { valueAsNumber: true })}
                  />
                </div>
              </>
            )}
            <div className="flex items-center px-3 md:px-4 py-3 bg-gradient-to-r from-slate-100 to-slate-200">
              <span className="text-xs md:text-sm flex-1 font-bold text-slate-900">TOTAL LOTTERY</span>
              <span className="text-blue-600 text-xs md:text-sm font-bold mr-2">−</span>
              <span className="text-xs md:text-sm w-24 md:w-28 text-center font-bold text-slate-900 bg-white px-2 py-2 rounded border-2">
                {formatCurrency(calculations?.lottery?.totalLottery || 0)}
              </span>
            </div>
            <div className="flex items-center px-3 md:px-4 py-2.5 bg-blue-50">
              <span className="text-xs md:text-sm flex-1 font-medium text-slate-700">TRANSFER BANK (Blue Bag)</span>
              <span className="text-blue-600 text-xs md:text-sm font-bold mr-2">−</span>
              {shiftType === 'night' ? (
                <Input
                  type="number"
                  step="0.01"
                  className="w-24 md:w-28 h-9 text-xs md:text-sm bg-blue-50 border-blue-300 focus:border-blue-500 focus:ring-blue-500 font-semibold"
                  placeholder="$0.00"
                  {...register('transferBankDetails.transferBankBlueBag', { valueAsNumber: true })}
                />
              ) : (
                <span className="text-xs md:text-sm w-24 md:w-28 text-center font-semibold text-blue-700 bg-white px-2 py-2 rounded border">
                  {formatCurrency(watch('lotteryShiftData.transferBank') || 0)}
                </span>
              )}
            </div>
            <div className="flex items-center px-3 md:px-4 py-2.5 bg-emerald-50">
              <span className="text-xs md:text-sm flex-1 font-medium text-slate-700">DEPOSIT SHOULD HAVE</span>
              <span className="text-emerald-600 text-xs md:text-sm font-bold mr-2">=</span>
              {shiftType === 'night' ? (
                <Input
                  type="number"
                  step="0.01"
                  className="w-24 md:w-28 h-9 text-xs md:text-sm bg-emerald-50 border-emerald-300 focus:border-emerald-500 focus:ring-emerald-500 font-semibold"
                  placeholder="$0.00"
                  {...register('transferBankDetails.depositShouldHave', { valueAsNumber: true })}
                />
              ) : (
                <span className="text-xs md:text-sm w-24 md:w-28 text-center font-semibold text-emerald-700 bg-white px-2 py-2 rounded border">—</span>
              )}
            </div>
            <div className="flex items-center px-3 md:px-4 py-2.5 bg-emerald-50">
              <span className="text-xs md:text-sm flex-1 font-medium text-slate-700">ACTUALLY HAVE (Black Bag)</span>
              <span className="text-emerald-600 text-xs md:text-sm font-bold mr-2">=</span>
              {shiftType === 'night' ? (
                <Input
                  type="number"
                  step="0.01"
                  className="w-24 md:w-28 h-9 text-xs md:text-sm bg-emerald-50 border-emerald-300 focus:border-emerald-500 focus:ring-emerald-500 font-semibold"
                  placeholder="$0.00"
                  {...register('transferBankDetails.actuallyHaveBlackBag', { valueAsNumber: true })}
                />
              ) : (
                <span className="text-xs md:text-sm w-24 md:w-28 text-center font-semibold text-emerald-700 bg-white px-2 py-2 rounded border">—</span>
              )}
            </div>
            <div className="flex items-center px-3 md:px-4 py-2.5 bg-sky-50">
              <span className="text-xs md:text-sm flex-1 font-medium text-slate-700">TOTAL CASH DEPOSIT</span>
              <span className="text-xs md:text-sm mr-2"></span>
              {shiftType === 'night' ? (
                <Input
                  type="number"
                  step="0.01"
                  className="w-24 md:w-28 h-9 text-xs md:text-sm bg-sky-50 border-sky-300 focus:border-sky-500 focus:ring-sky-500 font-semibold"
                  placeholder="$0.00"
                  {...register('transferBankDetails.totalCashDeposit', { valueAsNumber: true })}
                />
              ) : (
                <span className="text-xs md:text-sm w-24 md:w-28 text-center font-semibold text-sky-700 bg-white px-2 py-2 rounded border">—</span>
              )}
            </div>
            <div className="flex items-center px-3 md:px-4 py-3 bg-gradient-to-r from-orange-100 to-amber-100">
              <span className="text-xs md:text-sm flex-1 font-bold text-orange-900">OVER/SHORT</span>
              <span className={`text-xs md:text-sm font-bold ${
                calculations?.lottery?.overShort === 0 ? 'text-green-700' : 
                calculations?.lottery?.overShort > 0 ? 'text-green-700' : 'text-red-700'
              }`}>
                {calculations?.lottery?.overShort === 0 ? 'Even' : formatCurrency(calculations?.lottery?.overShort || 0)}
              </span>
            </div>
          </div>
        </div>

        {/* Closing Bartender Section */}
        {shiftType === 'night' && (
          <div className="bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
            <div className="bg-gradient-to-r from-rose-500 to-pink-500 px-4 py-3">
              <p className="font-bold text-xs md:text-sm text-white leading-tight">CLOSING BARTENDER</p>
              <p className="text-xs text-rose-50 mt-1">Fill before starting lottery night shift report</p>
            </div>
            <div className="divide-y divide-slate-100">
              <div className="grid grid-cols-2 gap-3 px-3 md:px-4 py-3 bg-gradient-to-r from-amber-100 to-yellow-100">
                <span className="text-xs md:text-sm font-bold text-slate-800">TRANSFER BANK</span>
                <span className="text-xs md:text-sm font-bold text-slate-800">DEPOSIT</span>
              </div>
              {[
                { label: 'COIN TOTAL', value: 'coin' },
                { label: '$1', value: '1' },
                { label: '$2', value: '2' },
                { label: '$5', value: '5' },
                { label: '$10', value: '10' },
                { label: '$20', value: '20' },
                { label: '$50', value: '50' },
                { label: '$100', value: '100' }
              ].map(({ label, value }, idx) => (
                <div key={value} className="grid grid-cols-2 gap-3 px-3 md:px-4 py-2 hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-2">
                    <span className="text-xs md:text-sm font-medium text-slate-700 flex-1">{label}</span>
                    <Input
                      type="number"
                      step="0.01"
                      className="w-20 md:w-24 h-9 text-xs md:text-sm bg-amber-50 border-amber-300 focus:border-amber-500 focus:ring-amber-500 font-semibold"
                      placeholder="$0.00"
                      {...register(`transferBankDeposits.${idx}.transferBankAmount`, { valueAsNumber: true })}
                    />
                  </div>
                  <div className="flex items-center">
                    <Input
                      type="number"
                      step="0.01"
                      className="w-20 md:w-24 h-9 text-xs md:text-sm bg-pink-50 border-pink-300 focus:border-pink-500 focus:ring-pink-500 font-semibold"
                      placeholder="$0.00"
                      {...register(`transferBankDeposits.${idx}.depositAmount`, { valueAsNumber: true })}
                    />
                  </div>
                </div>
              ))}
              <div className="grid grid-cols-2 gap-3 px-3 md:px-4 py-3 bg-gradient-to-r from-slate-100 to-slate-200">
                <div className="flex items-center gap-2">
                  <span className="text-xs md:text-sm font-bold text-slate-900 flex-1">TOTAL:</span>
                  <span className="text-xs md:text-sm font-bold text-slate-900 w-20 md:w-24 text-center bg-white px-2 py-2 rounded border-2 border-slate-300">
                    {formatCurrency(
                      watch('transferBankDeposits')?.reduce((sum: number, d: any) => sum + (Number(d?.transferBankAmount) || 0), 0) || 0
                    )}
                  </span>
                </div>
                <div className="flex items-center">
                  <span className="text-xs md:text-sm font-bold text-slate-900 w-20 md:w-24 text-center bg-white px-2 py-2 rounded border-2 border-slate-300">
                    {formatCurrency(
                      watch('transferBankDeposits')?.reduce((sum: number, d: any) => sum + (Number(d?.depositAmount) || 0), 0) || 0
                    )}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Warning Message (Night Shift only) */}
      {shiftType === 'night' && (
        <div className="bg-gradient-to-r from-red-50 to-rose-50 border-l-4 border-red-600 rounded-xl shadow-md p-4 md:p-6">
          <div className="flex items-start gap-3">
            <svg className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <div>
              <p className="font-bold text-red-900 text-sm md:text-base mb-1">IMPORTANT NOTICE</p>
              <p className="text-sm md:text-base text-red-800 font-medium">
                If you are low on cash or coin at the end of the night, please post about it on Homebase or text Danielle immediately.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Submit Buttons */}
      <div className="flex flex-col sm:flex-row gap-3 md:gap-4 pt-4">
        <Button 
          type="submit" 
          disabled={loading}
          className="flex-1 sm:flex-none h-12 md:h-14 px-8 md:px-12 text-base md:text-lg font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-lg hover:shadow-xl transition-all duration-200"
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Submitting...
            </span>
          ) : (
            'Submit Report'
          )}
        </Button>
        <Button 
          type="button" 
          variant="outline" 
          onClick={() => router.back()}
          className="flex-1 sm:flex-none h-12 md:h-14 px-8 md:px-12 text-base md:text-lg font-semibold border-2 hover:bg-slate-100 transition-all duration-200"
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
