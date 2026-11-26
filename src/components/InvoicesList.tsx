import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  DollarSign,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Plus,
  Edit3,
  Trash2,
  Building2,
  Receipt,
  Eye,
  FileCheck,
  CreditCard,
  Paperclip,
  FileText,
  RefreshCw,
} from 'lucide-react';
import { Invoice, InvoiceStatus, SurgicalCase, AttachedDocument } from '../types/surgical';
import { formatCurrency, CurrencyCode } from '../lib/currency';
import { getInvoiceUrgency, getDaysDifference, FinancialMetrics, formatDateDMY } from '../lib/surgicalLogic';
import { DateDMYInput } from './DateDMYInput';

interface InvoicesListProps {
  invoices: Invoice[];
  cases: SurgicalCase[];
  currency: CurrencyCode;
  metrics: FinancialMetrics;
  onEditInvoice: (inv: Invoice) => void;
  onNewInvoice: () => void;
  onDeleteInvoice: (id: string) => void;
  onUpdateStatus: (id: string, status: InvoiceStatus) => void;
  onUpdateExpectedDate: (id: string, date: string) => void;
  onUpdateTotalAmount: (id: string, amount: number) => void;
  onViewCase: (caseId: string) => void;
  onViewDocument?: (doc: AttachedDocument, c?: SurgicalCase, inv?: Invoice) => void;
  onSyncInvoices?: () => void;
}

export const InvoicesList: React.FC<InvoicesListProps> = ({
  invoices,
  cases,
  currency,
  metrics,
  onEditInvoice,
  onNewInvoice,
  onDeleteInvoice,
  onUpdateStatus,
  onUpdateExpectedDate,
  onUpdateTotalAmount,
  onViewCase,
  onViewDocument,
  onSyncInvoices,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedInsurance, setSelectedInsurance] = useState<string>('ALL');
  const [quickFilter, setQuickFilter] = useState<'ALL' | 'PENDING_NOV' | 'NOV_ALL' | 'PENDING_OCT' | 'OCT_ALL' | 'COLLECTED'>('ALL');
  const [activeBannerCycle, setActiveBannerCycle] = useState<'2026-11' | '2026-10'>('2026-11');

  const insurancesList = useMemo(() => {
    const set = new Set<string>();
    invoices.forEach(i => {
      if (i.insuranceProvider) set.add(i.insuranceProvider);
    });
    return Array.from(set);
  }, [invoices]);

  // November 20 collections (Fac 301, 302, 303)
  const novemberPendingInvoices = useMemo(() => {
    return invoices.filter(
      i =>
        i.status !== 'COBRADA' &&
        (i.expectedCollectionDate?.includes('2026-11') ||
          i.issueDate?.includes('2026-11') ||
          i.invoiceNumber?.includes('301') ||
          i.invoiceNumber?.includes('302') ||
          i.invoiceNumber?.includes('303') ||
          i.id === 'inv-afip-301' ||
          i.id === 'inv-afip-302' ||
          i.id === 'inv-afip-303')
    );
  }, [invoices]);

  const novemberAllInvoices = useMemo(() => {
    return invoices.filter(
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
  }, [invoices]);

  const novemberPendingTotal = useMemo(() => {
    return novemberPendingInvoices.reduce(
      (acc, i) => acc + (typeof i.pendingAmount === 'number' ? i.pendingAmount : Number(i.totalAmount) || 0),
      0
    );
  }, [novemberPendingInvoices]);

  const novemberCollectedTotal = useMemo(() => {
    return novemberAllInvoices
      .filter(i => i.status === 'COBRADA')
      .reduce((acc, i) => acc + (Number(i.collectedAmount) || Number(i.totalAmount) || 0), 0);
  }, [novemberAllInvoices]);

  // Specific calculation for October 20 collections
  const octoberPendingInvoices = useMemo(() => {
    return invoices.filter(
      i =>
        i.status !== 'COBRADA' &&
        (i.expectedCollectionDate?.includes('2026-10') ||
          i.issueDate?.includes('2026-10') ||
          i.invoiceNumber?.includes('293') ||
          i.invoiceNumber?.includes('294') ||
          i.invoiceNumber?.includes('295') ||
          i.id === 'inv-afip-293' ||
          i.id === 'inv-afip-294' ||
          i.id === 'inv-afip-295')
    );
  }, [invoices]);

  const octoberAllInvoices = useMemo(() => {
    return invoices.filter(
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
  }, [invoices]);

  const octoberPendingTotal = useMemo(() => {
    return octoberPendingInvoices.reduce(
      (acc, i) => acc + (typeof i.pendingAmount === 'number' ? i.pendingAmount : Number(i.totalAmount) || 0),
      0
    );
  }, [octoberPendingInvoices]);

  const octoberCollectedTotal = useMemo(() => {
    return octoberAllInvoices
      .filter(i => i.status === 'COBRADA')
      .reduce((acc, i) => acc + (Number(i.collectedAmount) || Number(i.totalAmount) || 0), 0);
  }, [octoberAllInvoices]);

  const filteredInvoices = useMemo(() => {
    const list = invoices.filter(inv => {
      // Quick tab filter
      if (quickFilter === 'PENDING_NOV') {
        const isNov =
          inv.status !== 'COBRADA' &&
          (inv.expectedCollectionDate?.includes('2026-11') ||
            inv.issueDate?.includes('2026-11') ||
            inv.invoiceNumber?.includes('301') ||
            inv.invoiceNumber?.includes('302') ||
            inv.invoiceNumber?.includes('303') ||
            inv.id === 'inv-afip-301' ||
            inv.id === 'inv-afip-302' ||
            inv.id === 'inv-afip-303');
        if (!isNov) return false;
      } else if (quickFilter === 'NOV_ALL') {
        const isNov =
          inv.expectedCollectionDate?.includes('2026-11') ||
          inv.issueDate?.includes('2026-11') ||
          inv.invoiceNumber?.includes('301') ||
          inv.invoiceNumber?.includes('302') ||
          inv.invoiceNumber?.includes('303') ||
          inv.id === 'inv-afip-301' ||
          inv.id === 'inv-afip-302' ||
          inv.id === 'inv-afip-303';
        if (!isNov) return false;
      } else if (quickFilter === 'PENDING_OCT') {
        const isOct =
          inv.status !== 'COBRADA' &&
          (inv.expectedCollectionDate?.includes('2026-10') ||
            inv.issueDate?.includes('2026-10') ||
            inv.invoiceNumber?.includes('293') ||
            inv.invoiceNumber?.includes('294') ||
            inv.invoiceNumber?.includes('295') ||
            inv.id === 'inv-afip-293' ||
            inv.id === 'inv-afip-294' ||
            inv.id === 'inv-afip-295');
        if (!isOct) return false;
      } else if (quickFilter === 'OCT_ALL') {
        const isOct =
          inv.expectedCollectionDate?.includes('2026-10') ||
          inv.issueDate?.includes('2026-10') ||
          inv.invoiceNumber?.includes('293') ||
          inv.invoiceNumber?.includes('294') ||
          inv.invoiceNumber?.includes('295') ||
          inv.id === 'inv-afip-293' ||
          inv.id === 'inv-afip-294' ||
          inv.id === 'inv-afip-295';
        if (!isOct) return false;
      } else if (quickFilter === 'COLLECTED') {
        if (inv.status !== 'COBRADA') return false;
      }

      if (selectedStatus !== 'ALL' && inv.status !== selectedStatus) {
        return false;
      }
      if (selectedInsurance !== 'ALL' && inv.insuranceProvider !== selectedInsurance) {
        return false;
      }
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchesNum = inv.invoiceNumber.toLowerCase().includes(query);
        const matchesPatient = inv.patientName.toLowerCase().includes(query);
        const matchesHC = inv.patientMedicalRecordNumber?.toLowerCase().includes(query);
        const matchesIns = inv.insuranceProvider.toLowerCase().includes(query);
        const matchesClinic = inv.clinic.toLowerCase().includes(query);
        const matchesRef = inv.paymentReference?.toLowerCase().includes(query);
        if (!matchesNum && !matchesPatient && !matchesHC && !matchesIns && !matchesClinic && !matchesRef) {
          return false;
        }
      }
      return true;
    });

    // Sort newest issueDate first so October 2026 invoices appear at the top!
    return [...list].sort(
      (a, b) => new Date(b.issueDate).getTime() - new Date(a.issueDate).getTime()
    );
  }, [invoices, quickFilter, selectedStatus, selectedInsurance, searchTerm]);

  const handleExportCSV = () => {
    const headers = [
      'N° Factura',
      'Paciente',
      'N° Historia Clinica',
      'Obra Social / Entidad',
      'Clinica',
      'Honorarios Medicos',
      'Materiales / Gastos',
      'IVA / Impuesto %',
      'Monto Total',
      'Fecha Emision',
      'Fecha Estimada Cobro',
      'Fecha Real Cobro',
      'Estado',
      'Referencia Pago',
      'Observaciones Auditoria',
    ];

    const rows = filteredInvoices.map(inv => [
      `"${inv.invoiceNumber}"`,
      `"${inv.patientName}"`,
      `"${inv.patientMedicalRecordNumber || ''}"`,
      `"${inv.insuranceProvider}"`,
      `"${inv.clinic}"`,
      inv.surgeonFee,
      inv.materialsCost,
      inv.taxRate,
      inv.totalAmount,
      `"${inv.issueDate}"`,
      `"${inv.expectedCollectionDate}"`,
      `"${inv.actualCollectionDate || ''}"`,
      `"${inv.status}"`,
      `"${inv.paymentReference || ''}"`,
      `"${(inv.auditNotes || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `facturacion_cobranzas_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getStatusBadgeClass = (status: InvoiceStatus) => {
    switch (status) {
      case 'COBRADA':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
      case 'VENCIDA':
        return 'bg-rose-500/15 text-rose-400 border-rose-500/40 font-bold';
      case 'OBSERVADA':
        return 'bg-amber-500/15 text-amber-300 border-amber-500/40 font-bold';
      case 'EN_AUDITORIA':
        return 'bg-purple-500/10 text-purple-300 border-purple-500/30';
      case 'EMITIDA':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/30';
      case 'PENDIENTE':
      default:
        return 'bg-slate-700/40 text-slate-300 border-slate-600';
    }
  };

  return (
    <div className="space-y-4">
      {/* Financial Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">Total Facturado</span>
            <Receipt className="w-4 h-4 text-cyan-400" />
          </div>
          <p className="text-lg sm:text-xl font-bold text-white mt-1">
            {formatCurrency(metrics.totalBilled, currency)}
          </p>
          <span className="text-[10px] text-slate-500">
            {metrics.invoicesCount} facturas emitidas
          </span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs text-emerald-400 font-semibold">Total Cobrado</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-lg sm:text-xl font-bold text-emerald-300 mt-1">
            {formatCurrency(metrics.totalCollected, currency)}
          </p>
          <span className="text-[10px] text-emerald-500 font-medium">
            Tasa de cobranza: {metrics.collectionRate}%
          </span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs text-cyan-400">Pendiente de Cobro</span>
            <Clock className="w-4 h-4 text-cyan-400" />
          </div>
          <p className="text-lg sm:text-xl font-bold text-cyan-300 mt-1">
            {formatCurrency(metrics.totalPending, currency)}
          </p>
          <span className="text-[10px] text-slate-400">
            A liquidar según fecha estimada
          </span>
        </div>

        <div className={`border rounded-xl p-4 shadow-sm ${
          metrics.overdueCount > 0
            ? 'bg-rose-950/20 border-rose-800/80'
            : 'bg-slate-900 border-slate-800'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-xs text-rose-400 font-semibold">Vencido / En Reclamo</span>
            <AlertTriangle className={`w-4 h-4 ${metrics.overdueCount > 0 ? 'text-rose-400 animate-pulse' : 'text-slate-500'}`} />
          </div>
          <p className="text-lg sm:text-xl font-bold text-rose-300 mt-1">
            {formatCurrency(metrics.totalOverdue, currency)}
          </p>
          <span className="text-[10px] text-rose-400/90">
            {metrics.overdueCount} {metrics.overdueCount === 1 ? 'factura con atraso' : 'facturas con atraso'}
          </span>
        </div>
      </div>

      {/* Banner Destacado: Cobranzas de Noviembre / Octubre 2026 con selector */}
      {(() => {
        const isNov = activeBannerCycle === '2026-11';
        const pendingInvs = isNov ? novemberPendingInvoices : octoberPendingInvoices;
        const allCycleInvs = isNov ? novemberAllInvoices : octoberAllInvoices;
        const pendingTotal = isNov ? novemberPendingTotal : octoberPendingTotal;
        const collectedTotal = isNov ? novemberCollectedTotal : octoberCollectedTotal;
        const isPending = pendingTotal > 0;

        return (
          <div className={`border-2 rounded-2xl p-5 shadow-xl relative overflow-hidden space-y-4 ${
            isPending
              ? 'bg-gradient-to-r from-amber-950/60 via-slate-900 to-slate-900 border-amber-500/80'
              : 'bg-gradient-to-r from-emerald-950/70 via-slate-900 to-slate-900 border-emerald-500/80'
          }`}>
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className={`p-2.5 rounded-xl border shrink-0 mt-0.5 shadow-sm ${
                  isPending
                    ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                    : 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                }`}>
                  {isPending ? (
                    <Clock className="w-6 h-6 text-amber-400 animate-pulse" />
                  ) : (
                    <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                  )}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded font-mono ${
                      isPending ? 'bg-amber-500 text-slate-950' : 'bg-emerald-500 text-slate-950'
                    }`}>
                      {isPending ? 'Vto. Cobro Día 20' : '✓ AL DÍA · COBRANZA COMPLETA'}
                    </span>
                    <span className={`text-xs font-semibold ${isPending ? 'text-amber-200' : 'text-emerald-200'}`}>
                      {isNov ? 'Mes en Curso · Noviembre 2026 (20/11)' : 'Mes Anterior · Octubre 2026 (20/10)'}
                    </span>
                  </div>

                  <h3 className="text-base sm:text-lg font-bold text-white">
                    {isPending ? (
                      <>
                        Pendiente de Cobro para el {isNov ? '20/11/2026' : '20/10/2026'}:{' '}
                        <span className="text-amber-300 font-mono font-black">{formatCurrency(pendingTotal, currency)}</span>
                      </>
                    ) : (
                      <>
                        Todas las facturas de {isNov ? 'Noviembre' : 'Octubre'} han sido cobradas:{' '}
                        <span className="text-emerald-300 font-mono font-black">{formatCurrency(collectedTotal, currency)}</span>
                      </>
                    )}
                  </h3>
                  <p className="text-xs text-slate-300 max-w-2xl">
                    {isNov
                      ? '3 Facturas A oficiales emitidas el 10/11 con sus liquidaciones sanatoriales (Fac 301, 302 y 303):'
                      : 'Facturas A emitidas ante AFIP/ARCA vinculadas a prestaciones de Octubre (Fac 293, 294 y 295):'}
                  </p>
                </div>
              </div>

              {/* Cycle Selector Pills */}
              <div className="flex items-center gap-2 self-start lg:self-center bg-slate-950/80 p-1.5 rounded-xl border border-slate-800 shrink-0">
                <button
                  onClick={() => {
                    setActiveBannerCycle('2026-11');
                    setQuickFilter('ALL');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                    activeBannerCycle === '2026-11'
                      ? 'bg-amber-500 text-slate-950 shadow-md ring-1 ring-amber-300'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Noviembre (20/11)</span>
                  {novemberPendingTotal > 0 && (
                    <span className="ml-1 px-1.5 py-0.2 rounded bg-amber-950 text-amber-200 text-[10px] font-mono">
                      {novemberPendingInvoices.length}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => {
                    setActiveBannerCycle('2026-10');
                    setQuickFilter('ALL');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                    activeBannerCycle === '2026-10'
                      ? 'bg-amber-500 text-slate-950 shadow-md ring-1 ring-amber-300'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Octubre (20/10)</span>
                  {octoberPendingTotal > 0 && (
                    <span className="ml-1 px-1.5 py-0.2 rounded bg-amber-950 text-amber-200 text-[10px] font-mono">
                      {octoberPendingInvoices.length}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Sub-tarjetas de facturas del ciclo */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
              {allCycleInvs.map(inv => {
                const isCobrada = inv.status === 'COBRADA';
                return (
                  <div
                    key={inv.id}
                    className={`bg-slate-950/90 border rounded-xl p-3 flex flex-col justify-between space-y-2 shadow-sm ${
                      isCobrada ? 'border-emerald-500/40 ring-1 ring-emerald-500/20' : 'border-amber-500/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-bold text-cyan-400">
                            {inv.invoiceNumber}
                          </span>
                          {isCobrada && (
                            <span className="text-[9px] font-mono text-emerald-400 bg-emerald-950 px-1.5 py-0.2 rounded border border-emerald-600/50 font-bold">
                              ✓ COBRADA
                            </span>
                          )}
                        </div>
                        <h4 className="text-xs font-bold text-white mt-0.5">
                          {inv.patientName}
                        </h4>
                        <span className="text-[11px] text-slate-400 block">
                          {inv.insuranceProvider} · {inv.clinic}
                        </span>
                      </div>
                      <span className="text-xs font-bold font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-700/60 px-2 py-0.5 rounded shrink-0">
                        {formatCurrency(inv.totalAmount, currency)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-900 text-[11px] flex-wrap gap-1.5">
                      <span className={isCobrada ? 'text-emerald-300 font-medium' : 'text-amber-300 font-medium'}>
                        {isCobrada
                          ? `✓ Cobrada: ${formatDateDMY(inv.actualCollectionDate || inv.expectedCollectionDate)}`
                          : `📅 Vto: ${formatDateDMY(inv.expectedCollectionDate)}`}
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {inv.attachedDocuments?.map((doc, idx) => (
                          <button
                            key={doc.id || idx}
                            onClick={() => onViewDocument?.(doc, undefined, inv)}
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold transition border ${
                              doc.fileType === 'liquidacion'
                                ? 'bg-amber-950/80 hover:bg-amber-900 text-amber-200 border-amber-700/70'
                                : 'bg-cyan-950 hover:bg-cyan-900 text-cyan-200 border-cyan-700/70'
                            }`}
                          >
                            {doc.fileType === 'liquidacion' ? 'Liquidación' : 'Factura A'}
                          </button>
                        ))}
                        {isCobrada ? (
                          <button
                            onClick={() => onUpdateStatus(inv.id, 'PENDIENTE')}
                            className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[10px] font-semibold border border-slate-700 transition cursor-pointer"
                            title="Revertir a estado pendiente"
                          >
                            Deshacer
                          </button>
                        ) : (
                          <button
                            onClick={() => onUpdateStatus(inv.id, 'COBRADA')}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[11px] font-bold transition shadow-xs cursor-pointer flex items-center gap-1"
                            title="Marcar como cobrada"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Cobrada ✓</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* Control bar: Search, Filters, CSV & Create */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Buscar por N° factura, paciente, HC, obra social o clínica..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-4 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-white"
              >
                Limpiar
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {onSyncInvoices && (
              <button
                onClick={onSyncInvoices}
                className="flex items-center gap-1.5 px-3 py-2 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 rounded-lg text-xs font-semibold border border-emerald-500/50 transition shadow-sm cursor-pointer"
                title="Guardar y respaldar todas las cobranzas y cambios manuales"
              >
                <RefreshCw className="w-3.5 h-3.5 text-emerald-400" />
                <span>Guardar y Respaldar</span>
              </button>
            )}

            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold border border-slate-700 transition"
              title="Descargar liquidaciones a CSV"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>Exportar Facturas</span>
            </button>

            <button
              onClick={onNewInvoice}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-semibold shadow-md shadow-cyan-600/30 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nueva Factura</span>
            </button>
          </div>
        </div>

        {/* Quick Filter Pill Buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80 text-xs">
          <span className="text-slate-400 text-[11px] font-semibold">Acceso rápido:</span>
          <button
            onClick={() => setQuickFilter('ALL')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
              quickFilter === 'ALL'
                ? 'bg-slate-700 text-white'
                : 'bg-slate-800/60 text-slate-300 hover:text-white'
            }`}
          >
            Todas ({invoices.length})
          </button>
          <button
            onClick={() => setQuickFilter('PENDING_NOV')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition flex items-center gap-1 ${
              quickFilter === 'PENDING_NOV'
                ? 'bg-amber-500 text-slate-950 font-bold'
                : 'bg-amber-500/20 text-amber-300 border border-amber-500/30 hover:bg-amber-500/30'
            }`}
          >
            <span>Pendientes 20/11</span>
            <span className="px-1.5 py-0.2 rounded bg-amber-950/80 text-amber-200 text-[10px] font-mono">
              {novemberPendingInvoices.length}
            </span>
          </button>
          <button
            onClick={() => setQuickFilter('NOV_ALL')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
              quickFilter === 'NOV_ALL'
                ? 'bg-cyan-600 text-white font-bold'
                : 'bg-cyan-950/60 text-cyan-300 border border-cyan-800/60 hover:bg-cyan-900/60'
            }`}
          >
            Noviembre Completo ({novemberAllInvoices.length})
          </button>
          <button
            onClick={() => setQuickFilter('PENDING_OCT')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition flex items-center gap-1 ${
              quickFilter === 'PENDING_OCT'
                ? 'bg-amber-500 text-slate-950 font-bold'
                : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <span>Octubre 20/10</span>
            {octoberPendingInvoices.length > 0 && (
              <span className="px-1.5 py-0.2 rounded bg-amber-950 text-amber-300 text-[10px] font-mono">
                {octoberPendingInvoices.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setQuickFilter('COLLECTED')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
              quickFilter === 'COLLECTED'
                ? 'bg-emerald-600 text-white font-bold'
                : 'bg-emerald-950/60 text-emerald-300 border border-emerald-800/60 hover:bg-emerald-900/60'
            }`}
          >
            Cobradas
          </button>
        </div>

        {/* Filter bar */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-800/80 text-xs">
          <div className="flex items-center gap-1.5 text-slate-400">
            <Filter className="w-3.5 h-3.5" />
            <span>Filtrar liquidaciones:</span>
          </div>

          {/* Filter by Status */}
          <div>
            <select
              value={selectedStatus}
              onChange={e => setSelectedStatus(e.target.value)}
              className="bg-slate-950 border border-slate-800 text-slate-200 rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-cyan-500"
            >
              <option value="ALL">Todos los Estados ({invoices.length})</option>
              <option value="EMITIDA">Emitidas</option>
              <option value="EN_AUDITORIA">En Auditoría Médica</option>
              <option value="OBSERVADA">Observadas / Reclamadas</option>
              <option value="COBRADA">Cobradas</option>
              <option value="VENCIDA">Vencidas</option>
              <option value="PENDIENTE">Pendientes de emitir</option>
            </select>
          </div>

          {/* Filter by Insurance */}
          <div>
            <select
              value={selectedInsurance}
              onChange={e => setSelectedInsurance(e.target.value)}
              className="bg-slate-950 border border-slate-800 text-slate-200 rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-cyan-500"
            >
              <option value="ALL">Todas las Obras Sociales / Prepagas</option>
              {insurancesList.map(ins => (
                <option key={ins} value={ins}>{ins}</option>
              ))}
            </select>
          </div>

          {(selectedStatus !== 'ALL' || selectedInsurance !== 'ALL' || searchTerm) && (
            <button
              onClick={() => {
                setSelectedStatus('ALL');
                setSelectedInsurance('ALL');
                setSearchTerm('');
              }}
              className="text-cyan-400 hover:underline ml-auto"
            >
              Restablecer filtros
            </button>
          )}
        </div>
      </div>

      {/* Invoices Table with Direct In-Line Edits */}
      {filteredInvoices.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center">
          <Receipt className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-300">No se encontraron facturas</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            No hay liquidaciones que coincidan con los filtros aplicados.
          </p>
          <button
            onClick={onNewInvoice}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold rounded-lg shadow transition"
          >
            <Plus className="w-4 h-4" />
            <span>Crear Factura</span>
          </button>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/80 border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Factura & Paciente</th>
                  <th className="py-3 px-4">Obra Social & Clínica</th>
                  <th className="py-3 px-4">Monto Total (Editable)</th>
                  <th className="py-3 px-4">Fecha Emisión</th>
                  <th className="py-3 px-4">
                    <span className="text-cyan-400 font-bold">Fecha Estimada Cobro (Editable)</span>
                  </th>
                  <th className="py-3 px-4">Estado (Editable)</th>
                  <th className="py-3 px-4">Comprobante ARCA / PDF</th>
                  <th className="py-3 px-4">Referencia / Pago</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-200">
                {filteredInvoices.map(inv => {
                  const urgency = getInvoiceUrgency(inv.expectedCollectionDate, inv.status);
                  const daysDiff = getDaysDifference(inv.expectedCollectionDate);

                  return (
                    <tr
                      key={inv.id}
                      className={`hover:bg-slate-800/40 transition-colors ${
                        urgency === 'overdue' && inv.status !== 'COBRADA'
                          ? 'bg-rose-950/15'
                          : urgency === 'due-soon' && inv.status !== 'COBRADA'
                          ? 'bg-amber-950/10'
                          : ''
                      }`}
                    >
                      {/* Factura & Paciente */}
                      <td className="py-3 px-4">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono text-xs font-bold text-cyan-400">
                              {inv.invoiceNumber}
                            </span>
                            {(inv.expectedCollectionDate === '2026-11-20' || inv.id === 'inv-afip-301' || inv.id === 'inv-afip-302' || inv.id === 'inv-afip-303') && inv.status !== 'COBRADA' && (
                              <span className="text-[10px] bg-amber-500 text-slate-950 font-black px-1.5 py-0.2 rounded font-mono shadow-xs">
                                📅 VTO 20/11
                              </span>
                            )}
                            {(inv.expectedCollectionDate === '2026-10-20' || inv.id === 'inv-afip-294' || inv.id === 'inv-afip-295') && inv.status !== 'COBRADA' && (
                              <span className="text-[10px] bg-cyan-500 text-slate-950 font-black px-1.5 py-0.2 rounded font-mono shadow-xs">
                                📅 VTO 20/10
                              </span>
                            )}
                          </div>
                          <span className="font-semibold text-white text-sm">
                            {inv.patientName}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {inv.patientMedicalRecordNumber || 'Sin HC'}
                          </span>
                        </div>
                      </td>

                      {/* Insurance & Clinic */}
                      <td className="py-3 px-4">
                        <span className="font-semibold text-emerald-400 block">
                          {inv.insuranceProvider}
                        </span>
                        <span className="text-[11px] text-slate-400 block mt-0.5">
                          {inv.clinic}
                        </span>
                      </td>

                      {/* Total Amount (INLINE EDITABLE INPUT) */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs text-slate-400">$</span>
                          <input
                            type="number"
                            value={inv.totalAmount}
                            onChange={e => onUpdateTotalAmount(inv.id, parseFloat(e.target.value) || 0)}
                            className="w-32 bg-slate-950 border border-slate-700 hover:border-cyan-500 rounded-lg px-2 py-1 text-xs font-mono font-bold text-cyan-300 focus:outline-none focus:ring-1 focus:ring-cyan-500 text-right"
                            title="Haga clic para editar el monto total"
                          />
                        </div>
                        <span className="text-[10px] text-slate-500 block mt-0.5 text-right">
                          Honorarios: {formatCurrency(inv.surgeonFee, currency)}
                        </span>
                      </td>

                      {/* Issue Date */}
                      <td className="py-3 px-4 whitespace-nowrap text-slate-400 font-mono">
                        {formatDateDMY(inv.issueDate)}
                      </td>

                      {/* EXPECTED COLLECTION DATE (INLINE EDITABLE DATE PICKER) */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex flex-col gap-1">
                          <DateDMYInput
                            value={inv.expectedCollectionDate}
                            onChange={iso => onUpdateExpectedDate(inv.id, iso)}
                            compact
                            ariaLabel={`Fecha estimada de cobro de ${inv.invoiceNumber}`}
                            title="Haga clic para cambiar la fecha estimada de cobro (DD/MM/AAAA)"
                            className={`w-28 border rounded-lg py-1 pl-2 pr-6 text-xs font-mono font-semibold focus:outline-none focus:ring-1 focus:ring-cyan-500 ${
                              urgency === 'overdue' && inv.status !== 'COBRADA'
                                ? 'bg-rose-950/70 border-rose-600 text-rose-300'
                                : urgency === 'due-soon' && inv.status !== 'COBRADA'
                                ? 'bg-amber-950/70 border-amber-600 text-amber-300'
                                : 'bg-slate-950 border-slate-700 text-slate-200 hover:border-cyan-500'
                            }`}
                          />
                          {inv.status === 'COBRADA' ? (
                            <span className="text-[10px] text-emerald-400 flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Cobrado el {inv.actualCollectionDate ? formatDateDMY(inv.actualCollectionDate) : 'fecha pactada'}</span>
                            </span>
                          ) : urgency === 'overdue' ? (
                            <span className="text-[10px] font-bold text-rose-400 flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" />
                              <span>Vencida hace {Math.abs(daysDiff)} días</span>
                            </span>
                          ) : urgency === 'due-soon' ? (
                            <span className="text-[10px] font-semibold text-amber-300 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              <span>Vence en {daysDiff} días</span>
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-400">
                              En plazo ({daysDiff} días)
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Status (INLINE EDITABLE DROPDOWN & QUICK COBRAR BUTTON) */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex flex-col gap-1 items-start">
                          <select
                            value={inv.status}
                            onChange={e => onUpdateStatus(inv.id, e.target.value as InvoiceStatus)}
                            className={`text-xs font-bold px-2.5 py-1 rounded-lg border focus:outline-none focus:ring-2 focus:ring-cyan-500 cursor-pointer ${getStatusBadgeClass(inv.status)}`}
                            title="Haga clic para cambiar el estado de la liquidación"
                          >
                            <option value="PENDIENTE">PENDIENTE</option>
                            <option value="EMITIDA">EMITIDA</option>
                            <option value="EN_AUDITORIA">EN AUDITORÍA</option>
                            <option value="OBSERVADA">OBSERVADA</option>
                            <option value="COBRADA">COBRADA</option>
                            <option value="VENCIDA">VENCIDA</option>
                          </select>
                          {inv.status !== 'COBRADA' ? (
                            <button
                              type="button"
                              onClick={() => onUpdateStatus(inv.id, 'COBRADA')}
                              className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300 hover:text-white bg-emerald-950/80 hover:bg-emerald-800 border border-emerald-600/70 px-2 py-0.5 rounded transition shadow-xs"
                              title="Registrar cobro total de esta factura"
                            >
                              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                              <span>Cobrar ✓</span>
                            </button>
                          ) : (
                            <span className="text-[10px] text-emerald-400 font-medium flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                              <span>{inv.actualCollectionDate ? formatDateDMY(inv.actualCollectionDate) : 'Cobrada'}</span>
                            </span>
                          )}
                        </div>
                      </td>

                      {/* ARCA Comprobante & Liquidación PDF */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        {inv.attachedDocuments && inv.attachedDocuments.length > 0 ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {inv.attachedDocuments.map(doc => (
                              <button
                                key={doc.id}
                                type="button"
                                onClick={() => onViewDocument ? onViewDocument(doc, undefined, inv) : onEditInvoice(inv)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold shadow-xs transition border ${
                                  doc.fileType === 'liquidacion'
                                    ? 'bg-amber-950/70 hover:bg-amber-900 border-amber-600/80 text-amber-300'
                                    : 'bg-emerald-950/70 hover:bg-emerald-900 border-emerald-600/80 text-emerald-300'
                                }`}
                                title={`Ver ${doc.title} en formato oficial`}
                              >
                                <Paperclip className="w-3.5 h-3.5" />
                                <span>
                                  {doc.fileType === 'liquidacion'
                                    ? doc.fileName.replace('.pdf', '')
                                    : 'Factura A'}
                                </span>
                              </button>
                            ))}
                          </div>
                        ) : (
                          <button
                            onClick={() => onEditInvoice(inv)}
                            className="text-[11px] text-slate-500 hover:text-cyan-400 flex items-center gap-1"
                            title="Adjuntar comprobante"
                          >
                            <Paperclip className="w-3 h-3" />
                            <span>+ Adjuntar</span>
                          </button>
                        )}
                      </td>

                      {/* Payment Reference */}
                      <td className="py-3 px-4">
                        {inv.paymentReference ? (
                          <span className="font-mono text-[11px] text-emerald-300 bg-emerald-950/40 border border-emerald-800/60 px-2 py-0.5 rounded">
                            {inv.paymentReference}
                          </span>
                        ) : inv.auditNotes ? (
                          <span className="text-[11px] text-slate-400 line-clamp-1 italic" title={inv.auditNotes}>
                            {inv.auditNotes}
                          </span>
                        ) : (
                          <span className="text-slate-600 text-[11px]">-</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {inv.caseId && (
                            <button
                              onClick={() => onViewCase(inv.caseId!)}
                              className="p-1.5 text-slate-400 hover:text-cyan-400 hover:bg-cyan-950/40 rounded-lg transition"
                              title="Ver caso quirúrgico"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => onEditInvoice(inv)}
                            className="p-1.5 text-slate-400 hover:text-blue-400 hover:bg-blue-950/40 rounded-lg transition"
                            title="Editar factura completa"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`¿Eliminar la factura ${inv.invoiceNumber}?`)) {
                                onDeleteInvoice(inv.id);
                              }
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 rounded-lg transition"
                            title="Eliminar factura"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
