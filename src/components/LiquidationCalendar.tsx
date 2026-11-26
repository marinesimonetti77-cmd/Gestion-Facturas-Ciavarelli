import React, { useState } from 'react';
import {
  Calendar,
  DollarSign,
  AlertCircle,
  Clock,
  CheckCircle2,
  TrendingUp,
  User,
  Stethoscope,
  Edit3,
  Save,
  Plus,
  Info,
  Paperclip,
  FileText,
  RefreshCw,
} from 'lucide-react';
import { MonthlyLiquidationSchedule, SurgicalCase, Invoice, InvoiceStatus, AttachedDocument } from '../types/surgical';
import { formatCurrency, CurrencyCode } from '../lib/currency';
import { getCaseLiquidationStatus, formatDateDMY } from '../lib/surgicalLogic';

interface LiquidationCalendarProps {
  schedules: MonthlyLiquidationSchedule[];
  cases: SurgicalCase[];
  invoices?: Invoice[];
  currency: CurrencyCode;
  onUpdateSchedule: (monthKey: string, updates: Partial<MonthlyLiquidationSchedule>) => void;
  onSelectCase: (c: SurgicalCase) => void;
  onViewDocument?: (doc: AttachedDocument, c?: SurgicalCase, inv?: Invoice) => void;
  onSyncInvoices?: () => void;
  onUpdateInvoiceStatus?: (id: string, status: InvoiceStatus) => void;
}

export const LiquidationCalendar: React.FC<LiquidationCalendarProps> = ({
  schedules,
  cases,
  invoices = [],
  currency,
  onUpdateSchedule,
  onSelectCase,
  onViewDocument,
  onSyncInvoices,
  onUpdateInvoiceStatus,
}) => {
  const [editingMonthKey, setEditingMonthKey] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState<Partial<MonthlyLiquidationSchedule>>({});
  const [activeBannerMonth, setActiveBannerMonth] = useState<'2026-11' | '2026-10'>('2026-11');

  const handleStartEdit = (sched: MonthlyLiquidationSchedule) => {
    setEditingMonthKey(sched.monthKey);
    setEditFormData({ ...sched });
  };

  const handleSaveEdit = (monthKey: string) => {
    onUpdateSchedule(monthKey, editFormData);
    setEditingMonthKey(null);
  };

  // Find upcoming estimated settlements
  const estimatedCases = cases.filter(c => c.estimatedSettlementMonth);
  const dueLiquidationCases = estimatedCases.filter(
    c => getCaseLiquidationStatus(c).stage === 'DUE_FOR_BILLING'
  );
  const dueLiquidationTotal = dueLiquidationCases.reduce(
    (sum, c) => sum + (c.budgetApprovedAmount || c.estimatedSettlementAmount || c.budgetAmount || 0),
    0
  );

  // Totals calculation
  const totalExpectedPayment = schedules.reduce((acc, s) => acc + s.expectedPaymentDay20, 0);
  const totalWithdrawnCollected = schedules.reduce((acc, s) => acc + s.withdrawnCollected, 0);
  const totalPendingCollection = schedules.reduce((acc, s) => acc + s.pendingCollection, 0);
  const totalRegisteredCollections = schedules.reduce((acc, s) => acc + s.registeredCollections, 0);
  const totalEstimatedLiquidations = schedules.reduce((acc, s) => acc + s.estimatedLiquidationsAmount, 0);

  // November specific calculation (Fac 301, 302, 303)
  const novInvoices = invoices.filter(
    i =>
      i.expectedCollectionDate?.includes('2026-11') ||
      i.issueDate?.includes('2026-11') ||
      i.invoiceNumber?.includes('301') ||
      i.invoiceNumber?.includes('302') ||
      i.invoiceNumber?.includes('303') ||
      i.id === 'inv-afip-301' ||
      i.id === 'inv-afip-302' ||
      i.id === 'inv-afip-303'
  );
  const novPendingInvoices = novInvoices.filter(i => i.status !== 'COBRADA');
  const novPendingTotal = novPendingInvoices.reduce(
    (acc, i) => acc + (typeof i.pendingAmount === 'number' ? i.pendingAmount : Number(i.totalAmount) || 0),
    0
  );
  const novCollectedInvoices = novInvoices.filter(i => i.status === 'COBRADA');
  const novCollectedTotal = novCollectedInvoices.reduce(
    (acc, i) => acc + (Number(i.collectedAmount) || Number(i.totalAmount) || 0),
    0
  );

  // October specific calculation (Fac 293, 294, 295)
  const octInvoices = invoices.filter(
    i =>
      i.expectedCollectionDate?.includes('2026-10') ||
      i.issueDate?.includes('2026-10') ||
      i.invoiceNumber?.includes('293') ||
      i.invoiceNumber?.includes('294') ||
      i.invoiceNumber?.includes('295') ||
      i.id === 'inv-afip-293' ||
      i.id === 'inv-afip-294' ||
      i.id === 'inv-afip-295'
  );
  const octPendingInvoices = octInvoices.filter(i => i.status !== 'COBRADA');
  const octPendingTotal = octPendingInvoices.reduce(
    (acc, i) => acc + (typeof i.pendingAmount === 'number' ? i.pendingAmount : Number(i.totalAmount) || 0),
    0
  );
  const octCollectedInvoices = octInvoices.filter(i => i.status === 'COBRADA');
  const octCollectedTotal = octCollectedInvoices.reduce(
    (acc, i) => acc + (Number(i.collectedAmount) || Number(i.totalAmount) || 0),
    0
  );

  const displayedInvoices = activeBannerMonth === '2026-11' ? novInvoices : octInvoices;
  const displayedPendingTotal = activeBannerMonth === '2026-11' ? novPendingTotal : octPendingTotal;
  const displayedCollectedTotal = activeBannerMonth === '2026-11' ? novCollectedTotal : octCollectedTotal;
  const displayedPendingInvoices = activeBannerMonth === '2026-11' ? novPendingInvoices : octPendingInvoices;
  const isBannerNov = activeBannerMonth === '2026-11';

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Title & Rule Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-cyan-600/20 text-cyan-400 border border-cyan-500/30 flex items-center justify-center">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                Calendario claro de liquidaciones y cobros
              </h2>
              <p className="text-xs text-slate-400">
                Dr. Ciavarelli · Control financiero mensual, proyección a 3 meses y registro de cobranzas
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 font-mono">
              Período: Abril 2026 - Diciembre 2026
            </span>
            {onSyncInvoices && (
              <button
                onClick={onSyncInvoices}
                className="px-3 py-1.5 rounded-lg bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-700 text-cyan-300 font-semibold flex items-center gap-1.5 transition"
                title="Sincronizar y recargar facturas oficiales ARCA y liquidaciones"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Sincronizar Oficiales</span>
              </button>
            )}
          </div>
        </div>

        {/* Business Rule Callout */}
        <div className="bg-cyan-950/30 border border-cyan-800/60 rounded-xl p-4 flex items-start gap-3 text-cyan-200 text-xs leading-relaxed">
          <Info className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-white block mb-0.5">Criterio de liquidación y cobro:</span>
            La factura cargada se considera pendiente hasta que registres el cobro. El pago esperado es el día 20 del mes de emisión de la factura; por ejemplo, las facturas oficiales emitidas el 10/11 (Fac 301, 302 y 303) tienen fecha límite de cobro este <strong>20 de Noviembre (20/11)</strong> por un total de <strong>$ 327.841,72</strong>.
          </div>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
          <span className="text-[11px] text-slate-400 block">Total Pagos Retirados / Cobrados</span>
          <span className="text-xl font-bold text-emerald-400 font-mono mt-1 block">
            {formatCurrency(totalWithdrawnCollected, currency)}
          </span>
          <span className="text-[10px] text-emerald-500 mt-1 block">
            {novPendingTotal === 0 && novCollectedTotal > 0
              ? 'Julio a Noviembre liquidados y cobrados ✓'
              : 'Liquidaciones oficiales cobradas'}
          </span>
        </div>

        <div className={`rounded-xl p-4 shadow-md relative overflow-hidden border ${
          novPendingTotal === 0
            ? 'bg-gradient-to-b from-emerald-950/40 to-slate-900 border-emerald-500/70'
            : 'bg-gradient-to-b from-amber-950/30 to-slate-900 border-amber-500/70'
        }`}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-bold block ${novPendingTotal === 0 ? 'text-emerald-300' : 'text-amber-300'}`}>
              Pendiente de Cobro · Noviembre
            </span>
            <span className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded font-mono ${
              novPendingTotal === 0 ? 'bg-emerald-500 text-slate-950' : 'bg-amber-500 text-slate-950'
            }`}>
              {novPendingTotal === 0 ? 'AL DÍA ✓' : 'Vto 20/11'}
            </span>
          </div>
          <span className={`text-xl font-black font-mono mt-1 block ${novPendingTotal === 0 ? 'text-emerald-300' : 'text-amber-300'}`}>
            {formatCurrency(novPendingTotal, currency)}
          </span>
          <span className={`text-[10px] mt-1 block font-medium ${novPendingTotal === 0 ? 'text-emerald-200/90' : 'text-amber-200/90'}`}>
            {novPendingTotal === 0
              ? `✓ Cobrado: ${formatCurrency(novCollectedTotal, currency)} (100% cobrado)`
              : `${novPendingInvoices.length} facturas pendientes (Total: $ 327.841,72)`}
          </span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
          <span className="text-[11px] text-slate-400 block">Liquidaciones Estimadas Futuras</span>
          <span className="text-xl font-bold text-cyan-300 font-mono mt-1 block">
            {formatCurrency(totalEstimatedLiquidations, currency)}
          </span>
          <span className="text-[10px] text-cyan-400 mt-1 block">Noviembre y Diciembre 2026</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
          <span className="text-[11px] text-slate-400 block">Facturación Total Emitida</span>
          <span className="text-xl font-bold text-white font-mono mt-1 block">
            {formatCurrency(totalExpectedPayment, currency)}
          </span>
          <span className="text-[10px] text-slate-400 mt-1 block">Suma de pagos esperados día 20</span>
        </div>
      </div>

      {/* BANNER DESTACADO: Vencimiento de Cobro Día 20 con selector de mes */}
      <div className={`border-2 rounded-2xl p-5 shadow-xl space-y-4 ${
        displayedPendingTotal === 0
          ? 'bg-gradient-to-r from-emerald-950/80 via-slate-900 to-slate-900 border-emerald-500/80'
          : 'bg-gradient-to-r from-amber-950/80 via-slate-900 to-slate-900 border-amber-500/90'
      }`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className={`p-3 rounded-xl border shrink-0 shadow-sm ${
              displayedPendingTotal === 0
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                : 'bg-amber-500/20 border-amber-500/50 text-amber-300'
            }`}>
              {displayedPendingTotal === 0 ? (
                <CheckCircle2 className="w-7 h-7 text-emerald-400" />
              ) : (
                <Clock className="w-7 h-7 text-amber-400 animate-pulse" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded font-mono ${
                  displayedPendingTotal === 0 ? 'bg-emerald-500 text-slate-950' : 'bg-amber-500 text-slate-950'
                }`}>
                  {displayedPendingTotal === 0 ? '✓ AL DÍA · COBRANZA COMPLETA' : '🚨 COBRO PENDIENTE DÍA 20'}
                </span>
                <span className={`text-xs font-bold ${displayedPendingTotal === 0 ? 'text-emerald-200' : 'text-amber-200'}`}>
                  {isBannerNov ? 'Mes en Curso: Noviembre 2026 (20/11/2026)' : 'Mes Anterior: Octubre 2026 (20/10/2026)'}
                </span>
              </div>
              <h3 className="text-lg font-black text-white mt-1">
                {displayedPendingTotal === 0 ? (
                  <>
                    Todas las facturas de {isBannerNov ? 'Noviembre' : 'Octubre'} han sido cobradas:{' '}
                    <span className="text-emerald-400 font-mono text-xl font-black">
                      {formatCurrency(displayedCollectedTotal, currency)}
                    </span>
                  </>
                ) : (
                  <>
                    Pendiente de Cobro para el {isBannerNov ? '20/11/2026' : '20/10/2026'}:{' '}
                    <span className="text-amber-300 font-mono text-xl font-black">
                      {formatCurrency(displayedPendingTotal, currency)}
                    </span>
                  </>
                )}
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                {isBannerNov
                  ? '3 Facturas A emitidas el 10/11 con sus liquidaciones sanatoriales oficiales (Fac 301, 302 y 303):'
                  : 'Facturas A emitidas ante AFIP/ARCA vinculadas a prestaciones de Octubre (Fac 293, 294 y 295):'}
              </p>
            </div>
          </div>

          {/* Month Switcher Pills */}
          <div className="flex items-center gap-2 self-start md:self-center bg-slate-950/80 p-1.5 rounded-xl border border-slate-800 shrink-0">
            <button
              onClick={() => setActiveBannerMonth('2026-11')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                activeBannerMonth === '2026-11'
                  ? 'bg-amber-500 text-slate-950 shadow-md ring-1 ring-amber-300'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Noviembre (20/11)</span>
              {novPendingTotal > 0 && (
                <span className="ml-1 px-1.5 py-0.2 rounded bg-amber-950 text-amber-200 text-[10px] font-mono">
                  {novPendingInvoices.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveBannerMonth('2026-10')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                activeBannerMonth === '2026-10'
                  ? 'bg-amber-500 text-slate-950 shadow-md ring-1 ring-amber-300'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Octubre (20/10)</span>
              {octPendingTotal > 0 && (
                <span className="ml-1 px-1.5 py-0.2 rounded bg-amber-950 text-amber-200 text-[10px] font-mono">
                  {octPendingInvoices.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Detalle Dinámico de las Facturas del Mes Seleccionado */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-1">
          {displayedInvoices.map(inv => {
            const isCobrada = inv.status === 'COBRADA';
            return (
              <div
                key={inv.id}
                className={`border rounded-xl p-4 space-y-2.5 shadow-sm transition flex flex-col justify-between ${
                  isCobrada
                    ? 'bg-slate-950/90 border-emerald-500/50 ring-1 ring-emerald-500/20'
                    : 'bg-slate-950/90 border-amber-500/60 hover:border-amber-400'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-1.5">
                    <span className="font-mono text-xs font-bold text-cyan-400 bg-cyan-950/60 border border-cyan-800/60 px-2 py-0.5 rounded">
                      Factura A N° {inv.invoiceNumber}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isCobrada ? (
                        <span className="text-[10px] font-bold font-mono text-emerald-300 bg-emerald-950/90 border border-emerald-600 px-2 py-0.5 rounded flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                          <span>COBRADA</span>
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold font-mono text-amber-300 bg-amber-950/90 border border-amber-600 px-2 py-0.5 rounded">
                          PENDIENTE
                        </span>
                      )}
                      <span className="text-xs font-bold font-mono text-emerald-400 bg-emerald-950/80 border border-emerald-700/80 px-2 py-0.5 rounded">
                        {formatCurrency(inv.totalAmount, currency)}
                      </span>
                    </div>
                  </div>
                  <h4 className="text-xs font-bold text-white mt-1 leading-snug">
                    {inv.patientName}
                  </h4>
                  <span className="text-[11px] text-slate-400 block">
                    {inv.insuranceProvider} · {inv.clinic}
                  </span>
                </div>

                <div className="text-[11px] text-slate-300 bg-slate-900/80 p-2.5 rounded-lg border border-slate-800 space-y-1">
                  {inv.netTaxableAmount !== undefined && inv.netTaxableAmount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-slate-400">Neto Gravado:</span>
                      <span className="font-mono text-white">{formatCurrency(inv.netTaxableAmount, currency)}</span>
                    </div>
                  )}
                  {inv.netExemptAmount !== undefined && inv.netExemptAmount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-slate-400">Importe Exento:</span>
                      <span className="font-mono text-white">{formatCurrency(inv.netExemptAmount, currency)}</span>
                    </div>
                  )}
                  {inv.ivaAmount !== undefined && inv.ivaAmount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-slate-400">IVA ({inv.ivaRate || 10.5}%):</span>
                      <span className="font-mono text-white">{formatCurrency(inv.ivaAmount, currency)}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-1 border-t border-slate-800 font-bold">
                    <span className={isCobrada ? 'text-emerald-400' : 'text-amber-300'}>
                      {isCobrada ? 'Cobrada:' : 'Vto. para el Cobro:'}
                    </span>
                    <span className={`font-mono ${isCobrada ? 'text-emerald-300' : 'text-amber-300'}`}>
                      {isCobrada
                        ? formatDateDMY(inv.actualCollectionDate || inv.expectedCollectionDate)
                        : (formatDateDMY(inv.expectedCollectionDate) || (isBannerNov ? '20/11/2026' : '20/10/2026'))}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 text-[11px] flex-wrap gap-2">
                  <span className="text-emerald-400 font-semibold text-[10px]">
                    {inv.caeNumber ? `CAE: ${inv.caeNumber}` : 'Comprobante ARCA'}
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {onUpdateInvoiceStatus && (
                      isCobrada ? (
                        <button
                          onClick={() => onUpdateInvoiceStatus(inv.id, 'PENDIENTE')}
                          className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[10px] font-semibold border border-slate-700 transition cursor-pointer"
                          title="Revertir estado a pendiente"
                        >
                          Deshacer
                        </button>
                      ) : (
                        <button
                          onClick={() => onUpdateInvoiceStatus(inv.id, 'COBRADA')}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-bold shadow-xs transition flex items-center gap-1 cursor-pointer"
                          title="Registrar cobro de esta factura"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Cobrada ✓</span>
                        </button>
                      )
                    )}
                    {inv.attachedDocuments?.map((doc, idx) => (
                      <button
                        key={doc.id || idx}
                        onClick={() => onViewDocument?.(doc, undefined, inv)}
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold transition cursor-pointer border ${
                          doc.fileType === 'liquidacion'
                            ? 'bg-amber-950/80 hover:bg-amber-900 text-amber-200 border-amber-700/70'
                            : 'bg-cyan-950 hover:bg-cyan-900 text-cyan-200 border-cyan-700/70'
                        }`}
                      >
                        {doc.fileType === 'liquidacion' ? 'Liquidación' : 'Factura A'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION: Próximas liquidaciones estimadas · 3 meses después */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-purple-400" />
            <h3 className="text-base font-bold text-white">
              Próximas liquidaciones estimadas · 3 meses después del Parte Qx
            </h3>
          </div>
          <span className="text-xs text-purple-300 bg-purple-950/60 border border-purple-800 px-2.5 py-1 rounded-full font-semibold">
            {estimatedCases.length} cirugías en seguimiento contable
          </span>
        </div>

        {/* Business rule callout for 3-month settlements */}
        <div className="bg-amber-950/40 border border-amber-600/60 rounded-xl p-3.5 flex items-start gap-3 text-amber-200 text-xs leading-relaxed">
          <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5 animate-pulse" />
          <div className="flex-1">
            <span className="font-bold text-white block mb-0.5">
              Regla de Facturación & Cobro tras Parte Quirúrgico:
            </span>
            Luego de un parte quirúrgico, el sanatorio / obra social demora aproximadamente <strong>3 meses</strong> en auditar y enviar la liquidación médica oficial. Una vez recibida, el Dr. Ciavarelli confecciona la <strong>Factura A</strong> ante ARCA/AFIP para posteriormente gestionar el cobro o reclamar (habitualmente el día 20 del mes).
            <div className="mt-1.5 text-rose-300 font-bold bg-rose-950/70 p-2 rounded-lg border border-rose-500/60">
              {dueLiquidationCases.length > 0 ? (
                <>
                  🚨 Casos con 3 meses cumplidos sin facturar ({dueLiquidationCases.length}):{' '}
                  {dueLiquidationCases.map(c => `${c.patientName} (Cx ${formatDateDMY(c.surgeryDate)})`).join(', ')} —{' '}
                  {formatCurrency(dueLiquidationTotal, currency)} estimados a la espera de liquidación. ¡Reclamar a los sanatorios!
                </>
              ) : (
                <>✅ Todos los casos con 3 meses cumplidos ya cuentan con factura emitida o están en auditoría dentro de plazo.</>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {estimatedCases.map(c => {
            const liqAlert = getCaseLiquidationStatus(c);
            const isDue = liqAlert.stage === 'DUE_FOR_BILLING';
            const isBilled = liqAlert.stage === 'BILLED';

            return (
              <div
                key={c.id}
                onClick={() => onSelectCase(c)}
                className={`rounded-xl p-4 transition cursor-pointer flex flex-col justify-between space-y-3 border ${
                  isDue
                    ? 'bg-gradient-to-b from-rose-950/30 to-slate-950 border-rose-500/80 shadow-md shadow-rose-950/30 hover:border-rose-400'
                    : isBilled
                    ? 'bg-slate-950/80 border-emerald-800/60 hover:border-emerald-500/60'
                    : 'bg-slate-950 border-slate-800 hover:border-purple-500/60'
                }`}
              >
                {/* 3-Month Status Badge Header */}
                {isDue ? (
                  <div className="bg-rose-950/90 border border-rose-500/80 rounded-lg px-2.5 py-1 text-xs text-rose-200 flex items-center justify-between font-bold animate-pulse">
                    <span className="flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
                      <span>🚨 3 MESES CUMPLIDOS ({liqAlert.daysSinceSurgery} días)</span>
                    </span>
                    <span className="text-[10px] uppercase tracking-wide bg-rose-900/80 px-2 py-0.5 rounded text-white font-mono">
                      A la espera de liquidación
                    </span>
                  </div>
                ) : isBilled ? (
                  <div className="bg-emerald-950/50 border border-emerald-700/70 rounded-lg px-2.5 py-1 text-[11px] text-emerald-300 flex items-center justify-between font-semibold">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Liquidado y facturado</span>
                    </span>
                    <span className="text-[10px] font-mono text-emerald-200">
                      {c.estimatedSettlementMonth}
                    </span>
                  </div>
                ) : (
                  <div className="bg-purple-950/40 border border-purple-800/60 rounded-lg px-2.5 py-1 text-[11px] text-purple-300 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-purple-400" />
                      <span>En auditoría sanatorial ({liqAlert.daysSinceSurgery} días)</span>
                    </span>
                    <span className="text-[10px] font-mono text-purple-200">
                      Espera: {c.estimatedSettlementMonth}
                    </span>
                  </div>
                )}

                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-cyan-400" />
                      <span className="font-bold text-white text-sm">{c.patientName}</span>
                    </div>
                    <div className="text-xs text-purple-300 flex items-center gap-1.5 font-medium">
                      <Stethoscope className="w-3.5 h-3.5" />
                      <span>{c.procedureName}</span>
                    </div>
                    <span className="text-[11px] text-slate-400 block">
                      Cirujano: {c.surgeonName} · {c.estimatedSurgeryClinic}
                    </span>
                    <span className="text-[11px] text-slate-400 block font-mono">
                      Fecha Parte Qx: {formatDateDMY(c.surgeryDate)}
                    </span>
                  </div>

                  <div className="text-right shrink-0">
                    <span className={`inline-block whitespace-nowrap text-xs font-semibold uppercase px-2 py-0.5 rounded border ${
                      isDue ? 'text-rose-300 bg-rose-950/90 border-rose-700 font-bold' : isBilled ? 'text-emerald-300 bg-emerald-950/70 border-emerald-700' : 'text-purple-400 bg-purple-950/80 border-purple-800'
                    }`}>
                      {c.estimatedSettlementMonth}
                    </span>
                    <div className="mt-2 text-base font-bold font-mono text-emerald-400 whitespace-nowrap">
                      {formatCurrency(c.budgetApprovedAmount || c.estimatedSettlementAmount || c.budgetAmount || 0, currency)}
                    </div>
                    {c.budgetApprovedAmount !== undefined && c.budgetAmount && c.budgetApprovedAmount !== c.budgetAmount && (
                      <span className="text-[10px] text-amber-300 font-mono block mt-0.5 whitespace-nowrap">
                        Aprobado final (orig: {formatCurrency(c.budgetAmount, currency)})
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span>{c.notes}</span>
                    {c.attachedDocuments && c.attachedDocuments.length > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onViewDocument?.(c.attachedDocuments![0], c);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-purple-900/60 hover:bg-purple-800 text-purple-200 border border-purple-700 text-[10px] font-semibold transition"
                        title="Abrir documento o protocolo adjunto"
                      >
                        <Paperclip className="w-3 h-3" />
                        <span>{c.attachedDocuments[0].title}</span>
                      </button>
                    )}
                  </div>
                  <span className="text-cyan-400 font-semibold hover:underline">Ver expediente &gt;</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION: Cronograma Mensual Completo (Abril a Diciembre 2026) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-cyan-400" />
            <span>Detalle Mensual de Liquidaciones y Cobros</span>
          </h3>
          <span className="text-xs text-slate-400">
            Haga clic en el lápiz para editar cualquier mes
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {schedules.map(sched => {
            const isEditing = editingMonthKey === sched.monthKey;
            const hasActivity = sched.expectedPaymentDay20 > 0 || sched.pendingCollection > 0 || sched.withdrawnCollected > 0 || sched.estimatedLiquidationsCount > 0;
            const isCurrentMonthNov = sched.monthKey === '2026-11';
            const isCurrentMonthOct = sched.monthKey === '2026-10';

            return (
              <div
                key={sched.monthKey}
                className={`border rounded-2xl p-5 shadow-sm transition flex flex-col justify-between space-y-4 ${
                  isCurrentMonthNov
                    ? 'border-2 border-amber-500/90 bg-gradient-to-b from-amber-950/40 to-slate-900 shadow-lg shadow-amber-500/10 ring-1 ring-amber-400/40'
                    : isCurrentMonthOct
                    ? 'border border-cyan-700/80 bg-gradient-to-b from-cyan-950/30 to-slate-900'
                    : hasActivity
                    ? 'border-slate-700 bg-slate-900/90'
                    : 'border-slate-800/80 bg-slate-900/40 opacity-80'
                }`}
              >
                {/* Month Card Header */}
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                      <h4 className="text-base font-bold text-white capitalize">
                        {sched.monthLabel}
                      </h4>
                      {isCurrentMonthNov && (
                        <span className="text-[10px] font-black uppercase tracking-wider bg-amber-500 text-slate-950 px-2 py-0.5 rounded font-mono shadow-xs">
                          MES ACTUAL · VTO 20/11
                        </span>
                      )}
                      {isCurrentMonthOct && (
                        <span className="text-[10px] font-bold uppercase tracking-wider bg-cyan-950 text-cyan-300 border border-cyan-700 px-2 py-0.5 rounded font-mono">
                          OCTUBRE (20/10)
                        </span>
                      )}
                    </div>
                    {sched.notes && (
                      <span className={`text-[11px] font-medium block mt-0.5 ${isCurrentMonthNov ? 'text-amber-200' : isCurrentMonthOct ? 'text-cyan-200' : 'text-purple-300'}`}>
                        {sched.notes}
                      </span>
                    )}
                  </div>

                  {!isEditing ? (
                    <button
                      onClick={() => handleStartEdit(sched)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-slate-800 transition"
                      title="Editar valores del mes"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      onClick={() => handleSaveEdit(sched.monthKey)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow transition"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Guardar</span>
                    </button>
                  )}
                </div>

                {/* Values List */}
                {!isEditing ? (
                  <div className="space-y-2.5 text-xs">
                    <div className="flex justify-between items-center text-slate-300">
                      <span className="text-slate-400">Pago esperado día 20:</span>
                      <span className={`font-mono font-bold ${sched.expectedPaymentDay20 > 0 ? 'text-white' : 'text-slate-500'}`}>
                        {formatCurrency(sched.expectedPaymentDay20, currency)}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-slate-300">
                      <span className="text-slate-400">Liquidaciones pendientes:</span>
                      <span className={`font-mono font-bold ${sched.pendingLiquidations > 0 ? 'text-amber-400' : 'text-slate-500'}`}>
                        {formatCurrency(sched.pendingLiquidations, currency)}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-slate-300">
                      <span className="text-slate-400">Pagos retirados / cobrados:</span>
                      <span className={`font-mono font-bold ${sched.withdrawnCollected > 0 ? 'text-emerald-400' : 'text-slate-500'}`}>
                        {formatCurrency(sched.withdrawnCollected, currency)}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-slate-300">
                      <span className="text-slate-400">Cobros registrados:</span>
                      <span className={`font-mono font-bold ${sched.registeredCollections > 0 ? 'text-cyan-300' : 'text-slate-500'}`}>
                        {formatCurrency(sched.registeredCollections, currency)}
                      </span>
                    </div>

                    <div className={`flex justify-between items-center ${(isCurrentMonthNov || isCurrentMonthOct) && sched.pendingCollection > 0 ? 'bg-amber-950/40 p-2 rounded-lg border border-amber-500/40 -mx-1' : 'text-slate-300'}`}>
                      <span className={`${(isCurrentMonthNov || isCurrentMonthOct) && sched.pendingCollection > 0 ? 'text-amber-300 font-bold' : 'text-slate-400 font-semibold'}`}>Pendiente de cobro:</span>
                      <span className={`font-mono font-black ${(isCurrentMonthNov || isCurrentMonthOct) && sched.pendingCollection > 0 ? 'text-amber-300 text-sm' : sched.pendingCollection > 0 ? 'text-amber-400 font-bold' : 'text-slate-500'}`}>
                        {formatCurrency(sched.pendingCollection, currency)}
                      </span>
                    </div>

                    <div className="pt-2 border-t border-slate-800 flex justify-between items-center">
                      <span className="text-slate-400">Liquidaciones estimadas:</span>
                      <span className={`font-mono font-bold ${sched.estimatedLiquidationsCount > 0 ? 'text-purple-300' : 'text-slate-500'}`}>
                        {sched.estimatedLiquidationsCount} · {formatCurrency(sched.estimatedLiquidationsAmount, currency)}
                      </span>
                    </div>

                    {/* Month Invoices matching the Day 20 collection rule */}
                    {(() => {
                      const monthInvoices = invoices.filter(inv =>
                        inv.expectedCollectionDate.startsWith(sched.monthKey) || inv.issueDate.startsWith(sched.monthKey)
                      );
                      if (monthInvoices.length === 0) return null;
                      return (
                        <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
                          <span className="text-[10px] text-slate-400 uppercase font-semibold tracking-wider block">
                            Facturas ARCA & Liquidaciones (Vto día 20):
                          </span>
                          <div className="space-y-1.5">
                            {monthInvoices.map(inv => (
                              <div
                                key={inv.id}
                                className="p-1.5 rounded-lg bg-slate-950 border border-slate-750 space-y-1"
                              >
                                <div className="flex items-center justify-between text-[11px]">
                                  <span className="font-mono font-bold text-slate-200">
                                    Fac. {inv.compNumber || inv.invoiceNumber}
                                  </span>
                                  <span className="font-mono text-emerald-400 text-[10px] font-semibold">
                                    {formatCurrency(inv.totalAmount, currency)}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1">
                                  {inv.attachedDocuments?.map(doc => (
                                    <button
                                      key={doc.id}
                                      type="button"
                                      onClick={() => onViewDocument?.(doc, undefined, inv)}
                                      className={`flex-1 flex items-center justify-center gap-1 text-[10px] py-0.5 px-1.5 rounded border transition font-medium ${
                                        doc.fileType === 'liquidacion'
                                          ? 'bg-amber-950/60 hover:bg-amber-900/80 border-amber-700/60 text-amber-300'
                                          : 'bg-emerald-950/60 hover:bg-emerald-900/80 border-emerald-700/60 text-emerald-300'
                                      }`}
                                      title={`Ver ${doc.title}`}
                                    >
                                      <Paperclip className="w-2.5 h-2.5 shrink-0" />
                                      <span className="truncate">
                                        {doc.fileType === 'liquidacion'
                                          ? doc.fileName.replace('.pdf', '')
                                          : 'Factura A'}
                                      </span>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  /* Editable Inputs */
                  <div className="space-y-2 text-xs">
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Pago esperado día 20 ($)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={editFormData.expectedPaymentDay20 ?? sched.expectedPaymentDay20}
                        onChange={e => setEditFormData(prev => ({ ...prev, expectedPaymentDay20: parseFloat(e.target.value) || 0 }))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-white font-mono"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Liquidaciones pendientes ($)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={editFormData.pendingLiquidations ?? sched.pendingLiquidations}
                        onChange={e => setEditFormData(prev => ({ ...prev, pendingLiquidations: parseFloat(e.target.value) || 0 }))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-white font-mono"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Pagos retirados / cobrados ($)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={editFormData.withdrawnCollected ?? sched.withdrawnCollected}
                        onChange={e => setEditFormData(prev => ({ ...prev, withdrawnCollected: parseFloat(e.target.value) || 0 }))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-white font-mono"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Cobros registrados ($)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={editFormData.registeredCollections ?? sched.registeredCollections}
                        onChange={e => setEditFormData(prev => ({ ...prev, registeredCollections: parseFloat(e.target.value) || 0 }))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-white font-mono"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Pendiente de cobro ($)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={editFormData.pendingCollection ?? sched.pendingCollection}
                        onChange={e => setEditFormData(prev => ({ ...prev, pendingCollection: parseFloat(e.target.value) || 0 }))}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-white font-mono"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-0.5">Cant. Estimadas</label>
                        <input
                          type="number"
                          value={editFormData.estimatedLiquidationsCount ?? sched.estimatedLiquidationsCount}
                          onChange={e => setEditFormData(prev => ({ ...prev, estimatedLiquidationsCount: parseInt(e.target.value) || 0 }))}
                          className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-white font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block mb-0.5">Monto Estimado ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={editFormData.estimatedLiquidationsAmount ?? sched.estimatedLiquidationsAmount}
                          onChange={e => setEditFormData(prev => ({ ...prev, estimatedLiquidationsAmount: parseFloat(e.target.value) || 0 }))}
                          className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-white font-mono"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
