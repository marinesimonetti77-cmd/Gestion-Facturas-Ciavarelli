import { useState, useEffect } from 'react';
import { SurgicalCase, Invoice, AppSettings, SurgeryStatus, InvoiceStatus, MonthlyLiquidationSchedule, MedicalCertificate } from '../types/surgical';
import { INITIAL_CASES, INITIAL_INVOICES, INITIAL_SETTINGS, INITIAL_MONTHLY_SCHEDULES, INITIAL_CERTIFICATES } from './mockData';

// Storage keys versioned to v12 to update Fabian Quintana's surgery date (21/08/2026) and November/October liquidation projections
const STORAGE_KEY_CASES = 'ciavarelli_hub_cases_v12';
const STORAGE_KEY_INVOICES = 'ciavarelli_hub_invoices_v11';
const STORAGE_KEY_SETTINGS = 'ciavarelli_hub_settings_v9';
const STORAGE_KEY_SCHEDULES = 'ciavarelli_hub_schedules_v12';
const STORAGE_KEY_CERTIFICATES = 'ciavarelli_hub_certificates_v1';

export function useSurgicalStore() {
  const [cases, setCases] = useState<SurgicalCase[]>(() => {
    try {
      const savedV12 = localStorage.getItem(STORAGE_KEY_CASES);
      if (savedV12) {
        const parsed = JSON.parse(savedV12);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      // Migrate from v11 / v10 / v9: apply Quintana 21/08/2026 correction and ensure Lopez Dorado / Rodriguez Facundo exist
      const savedPrev =
        localStorage.getItem('ciavarelli_hub_cases_v11') ||
        localStorage.getItem('ciavarelli_hub_cases_v10') ||
        localStorage.getItem('ciavarelli_hub_cases_v9');
      if (savedPrev) {
        const parsed = JSON.parse(savedPrev);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const hasLopezDorado = parsed.some((c: SurgicalCase) => c.id === 'case-ciav-lopez-dorado' || c.patientName.includes('LOPEZ DORADO'));
          let migrated = parsed.map((c: SurgicalCase) => {
            if (c.id === 'case-ciav-001' && c.surgeryDate === '2026-07-29') {
              const quintanaInit = INITIAL_CASES.find(ic => ic.id === 'case-ciav-001');
              return {
                ...c,
                surgeryDate: '2026-08-21',
                isSurgeryCompleted: true,
                liquidationDueDate: '2026-11-19',
                estimatedSettlementMonth: 'noviembre de 2026',
                notes: quintanaInit?.notes || c.notes,
                attachedDocuments: quintanaInit?.attachedDocuments || c.attachedDocuments,
                updatedAt: '2026-11-25T10:00:00Z',
              };
            }
            if (c.id === 'case-ciav-rodriguez-facundo') {
              return {
                ...c,
                budgetStatus: 'APROBADO',
                budgetApprovalDate: '2026-11-04',
                budgetApprovedAmount: 1000000.0,
                budgetDifference: -600000.0,
                budgetAdjustmentReason: 'Presupuestado por $ 1.600.000. Aprobado por Corporación Médica Asistencial por el valor de $ 1.000.000 (arancel autorizado de equipo según convenio).',
                estimatedSettlementAmount: 1000000.0,
                status: c.status === 'PRESUPUESTADO' ? 'PROGRAMADA' : c.status,
                surgeryDate: c.surgeryDate || '2026-11-12',
              };
            }
            return c;
          });
          if (!hasLopezDorado) {
            const lopezCase = INITIAL_CASES.find(c => c.id === 'case-ciav-lopez-dorado');
            if (lopezCase) migrated.push(lopezCase);
          }
          try {
            localStorage.setItem(STORAGE_KEY_CASES, JSON.stringify(migrated));
          } catch (e) {
            console.error(e);
          }
          return migrated;
        }
      }
      return INITIAL_CASES;
    } catch {
      return INITIAL_CASES;
    }
  });

  const [invoices, setInvoices] = useState<Invoice[]>(() => {
    try {
      const savedV11 = localStorage.getItem(STORAGE_KEY_INVOICES);
      if (savedV11) {
        const parsed: Invoice[] = JSON.parse(savedV11);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      // Migrate from v9 / v10 and ensure November invoices (301, 302, 303) are present
      const savedPrev = localStorage.getItem('ciavarelli_hub_invoices_v10') || localStorage.getItem('ciavarelli_hub_invoices_v9');
      if (savedPrev) {
        const parsed: Invoice[] = JSON.parse(savedPrev);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const existingIds = new Set(parsed.map(i => i.id));
          const newInvs = INITIAL_INVOICES.filter(i => !existingIds.has(i.id));
          const merged = [...parsed, ...newInvs];
          try {
            localStorage.setItem(STORAGE_KEY_INVOICES, JSON.stringify(merged));
          } catch (e) {
            console.error(e);
          }
          return merged;
        }
      }
      return INITIAL_INVOICES;
    } catch {
      return INITIAL_INVOICES;
    }
  });

  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_SETTINGS);
      return saved ? JSON.parse(saved) : INITIAL_SETTINGS;
    } catch {
      return INITIAL_SETTINGS;
    }
  });

  const [schedules, setSchedules] = useState<MonthlyLiquidationSchedule[]>(() => {
    try {
      const savedV12 = localStorage.getItem(STORAGE_KEY_SCHEDULES);
      if (savedV12) {
        const parsed = JSON.parse(savedV12);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      const savedPrev =
        localStorage.getItem('ciavarelli_hub_schedules_v11') ||
        localStorage.getItem('ciavarelli_hub_schedules_v10') ||
        localStorage.getItem('ciavarelli_hub_schedules_v9');
      if (savedPrev) {
        const parsed: MonthlyLiquidationSchedule[] = JSON.parse(savedPrev);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const octInit = INITIAL_MONTHLY_SCHEDULES.find(s => s.monthKey === '2026-10');
          const novInit = INITIAL_MONTHLY_SCHEDULES.find(s => s.monthKey === '2026-11');
          let migrated: MonthlyLiquidationSchedule[] = parsed.map(s => {
            if (s.monthKey === '2026-10' && octInit) {
              return {
                ...s,
                estimatedLiquidationsCount: octInit.estimatedLiquidationsCount,
                estimatedLiquidationsAmount: octInit.estimatedLiquidationsAmount,
                notes: octInit.notes,
              };
            }
            if (s.monthKey === '2026-11' && novInit) {
              return {
                ...s,
                estimatedLiquidationsCount: novInit.estimatedLiquidationsCount,
                estimatedLiquidationsAmount: novInit.estimatedLiquidationsAmount,
                notes: novInit.notes,
              };
            }
            return s;
          });
          const hasNov = migrated.some(s => s.monthKey === '2026-11');
          if (!hasNov && novInit) {
            const decIdx = migrated.findIndex(s => s.monthKey === '2026-12');
            if (decIdx >= 0) {
              migrated.splice(decIdx, 0, novInit);
            } else {
              migrated.push(novInit);
            }
          }
          try {
            localStorage.setItem(STORAGE_KEY_SCHEDULES, JSON.stringify(migrated));
          } catch (e) {
            console.error(e);
          }
          return migrated;
        }
      }
      return INITIAL_MONTHLY_SCHEDULES;
    } catch {
      return INITIAL_MONTHLY_SCHEDULES;
    }
  });

  const [certificates, setCertificates] = useState<MedicalCertificate[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CERTIFICATES);
      if (!saved) return INITIAL_CERTIFICATES;
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_CERTIFICATES;
    } catch {
      return INITIAL_CERTIFICATES;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CERTIFICATES, JSON.stringify(certificates));
    } catch (e) {
      console.error('Failed to save certificates', e);
    }
  }, [certificates]);

  // Synchronize October & November monthly liquidation schedules automatically based on invoice collection status
  useEffect(() => {
    // October calculations
    const octInvs = invoices.filter(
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
    const collectedOct = octInvs
      .filter(i => i.status === 'COBRADA')
      .reduce((sum, i) => sum + (Number(i.collectedAmount) || Number(i.totalAmount) || 0), 0);
    const pendingOct = octInvs
      .filter(i => i.status !== 'COBRADA')
      .reduce(
        (sum, i) =>
          sum + (typeof i.pendingAmount === 'number' ? i.pendingAmount : Number(i.totalAmount) || 0),
        0
      );

    // November calculations (Fac 301, 302, 303)
    const novInvs = invoices.filter(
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
    const collectedNov = novInvs
      .filter(i => i.status === 'COBRADA')
      .reduce((sum, i) => sum + (Number(i.collectedAmount) || Number(i.totalAmount) || 0), 0);
    const pendingNov = novInvs
      .filter(i => i.status !== 'COBRADA')
      .reduce(
        (sum, i) =>
          sum + (typeof i.pendingAmount === 'number' ? i.pendingAmount : Number(i.totalAmount) || 0),
        0
      );

    setSchedules(prev => {
      let changed = false;
      const next = prev.map(s => {
        if (s.monthKey === '2026-10') {
          const allPaid = pendingOct === 0;
          const updatedNotes = allPaid
            ? `Todas las facturas de Octubre han sido cobradas (Total: $ ${collectedOct.toLocaleString('es-AR')}).`
            : s.notes;

          if (
            s.withdrawnCollected !== collectedOct ||
            s.registeredCollections !== collectedOct ||
            s.pendingCollection !== pendingOct ||
            (allPaid && s.notes !== updatedNotes)
          ) {
            changed = true;
            return {
              ...s,
              withdrawnCollected: collectedOct,
              registeredCollections: collectedOct,
              pendingCollection: pendingOct,
              notes: updatedNotes,
            };
          }
        }

        if (s.monthKey === '2026-11') {
          const allPaidNov = pendingNov === 0;
          const updatedNovNotes = allPaidNov
            ? `Todas las facturas de Noviembre han sido cobradas (Total: $ ${collectedNov.toLocaleString('es-AR')}). En espera de liquidación CEMET Quintana ($ 1.600.000 · Cx 21/08, 3 meses cumplidos el 19/11).`
            : '3 Facturas oficiales emitidas el 10/11 para cobro el 20/11: Fac 301 ($ 81.103), Fac 302 ($ 230.937,22) y Fac 303 ($ 15.801,50). Total: $ 327.841,72. En espera de liquidación CEMET Quintana ($ 1.600.000 · Cx 21/08, 3 meses cumplidos el 19/11).';

          if (
            s.withdrawnCollected !== collectedNov ||
            s.registeredCollections !== collectedNov ||
            s.pendingCollection !== pendingNov ||
            (allPaidNov && s.notes !== updatedNovNotes)
          ) {
            changed = true;
            return {
              ...s,
              withdrawnCollected: collectedNov,
              registeredCollections: collectedNov,
              pendingCollection: pendingNov,
              notes: updatedNovNotes,
            };
          }
        }

        return s;
      });

      if (changed) {
        try {
          localStorage.setItem(STORAGE_KEY_SCHEDULES, JSON.stringify(next));
        } catch (e) {
          console.error(e);
        }
        return next;
      }
      return prev;
    });
  }, [invoices]);

  // Clean up obsolete legacy cache keys from localStorage
  useEffect(() => {
    try {
      const oldKeys = [
        'ciavarelli_hub_cases_v6',
        'ciavarelli_hub_invoices_v6',
        'ciavarelli_hub_settings_v6',
        'ciavarelli_hub_schedules_v6',
        'ciavarelli_hub_cases_v7',
        'ciavarelli_hub_invoices_v7',
      ];
      oldKeys.forEach(k => localStorage.removeItem(k));
    } catch {
      // ignore
    }
  }, []);

  // Save changes to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CASES, JSON.stringify(cases));
    } catch (e) {
      console.error('Failed to save cases to localStorage', e);
    }
  }, [cases]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_INVOICES, JSON.stringify(invoices));
    } catch (e) {
      console.error('Failed to save invoices to localStorage', e);
    }
  }, [invoices]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
    } catch (e) {
      console.error('Failed to save settings to localStorage', e);
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SCHEDULES, JSON.stringify(schedules));
    } catch (e) {
      console.error('Failed to save schedules to localStorage', e);
    }
  }, [schedules]);

  // Surgical Cases actions
  const addCase = (newCaseData: Omit<SurgicalCase, 'id' | 'createdAt' | 'updatedAt'>) => {
    const id = `case-${Date.now()}`;
    const now = new Date().toISOString();
    const newCase: SurgicalCase = {
      ...newCaseData,
      id,
      createdAt: now,
      updatedAt: now,
    };
    setCases(prev => [newCase, ...prev]);
    return newCase;
  };

  const updateCase = (id: string, updates: Partial<SurgicalCase>) => {
    setCases(prev =>
      prev.map(c => {
        if (c.id === id) {
          return { ...c, ...updates, updatedAt: new Date().toISOString() };
        }
        return c;
      })
    );
  };

  const updateCaseStatus = (id: string, status: SurgeryStatus) => {
    updateCase(id, { status });
  };

  const deleteCase = (id: string) => {
    setCases(prev => prev.filter(c => c.id !== id));
    setInvoices(prev => prev.filter(inv => inv.caseId !== id));
  };

  // Invoices actions
  const addInvoice = (newInvData: Omit<Invoice, 'id' | 'createdAt' | 'updatedAt'>) => {
    const id = `inv-${Date.now()}`;
    const now = new Date().toISOString();
    const newInvoice: Invoice = {
      ...newInvData,
      id,
      createdAt: now,
      updatedAt: now,
    };
    setInvoices(prev => [newInvoice, ...prev]);

    if (newInvData.caseId) {
      setCases(prev =>
        prev.map(c => (c.id === newInvData.caseId ? { ...c, invoiceId: id } : c))
      );
    }
    return newInvoice;
  };

  const updateInvoice = (id: string, updates: Partial<Invoice>) => {
    setInvoices(prev => {
      const updatedList = prev.map(inv => {
        if (inv.id !== id) return inv;
        const updated: Invoice = {
          ...inv,
          ...updates,
          updatedAt: new Date().toISOString(),
        };

        if (updated.status === 'COBRADA') {
          updated.collectedAmount = updated.totalAmount;
          updated.pendingAmount = 0;
          if (!updated.actualCollectionDate) {
            updated.actualCollectionDate = new Date().toISOString().split('T')[0];
          }
        } else if (updates.status && updates.status !== 'COBRADA' && inv.status === 'COBRADA') {
          updated.collectedAmount = 0;
          updated.pendingAmount = updated.totalAmount;
          updated.actualCollectionDate = undefined;
        }

        return updated;
      });

      try {
        localStorage.setItem(STORAGE_KEY_INVOICES, JSON.stringify(updatedList));
      } catch (e) {
        console.error('Failed to save invoices to localStorage', e);
      }
      return updatedList;
    });
  };

  const updateInvoiceStatus = (id: string, status: InvoiceStatus) => {
    const nowStr = new Date().toISOString().split('T')[0];
    updateInvoice(id, {
      status,
      ...(status === 'COBRADA' ? { actualCollectionDate: nowStr } : { actualCollectionDate: undefined }),
    });
  };

  const deleteInvoice = (id: string) => {
    setInvoices(prev => prev.filter(inv => inv.id !== id));
    setCases(prev =>
      prev.map(c => (c.invoiceId === id ? { ...c, invoiceId: undefined } : c))
    );
  };

  // Budget actions
  const approveBudget = (
    caseId: string,
    approvalData: {
      surgeryDate?: string;
      surgeryTime?: string;
      surgeryClinic?: string;
      operatingRoom?: string;
      notes?: string;
      budgetApprovedAmount?: number;
      budgetAdjustmentReason?: string;
      isCompleted?: boolean;
    }
  ) => {
    const existingCase = cases.find(c => c.id === caseId);
    const sDate = approvalData.surgeryDate || existingCase?.surgeryDate || new Date().toISOString().split('T')[0];
    const isCompleted = approvalData.isCompleted ?? false;

    // Calculate 3-month (90 days) settlement estimated date and month label
    const d = new Date(sDate + 'T12:00:00Z');
    d.setDate(d.getDate() + 90);
    const estimatedSettlementMonth = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' }).format(d);
    const liquidationDueDate = d.toISOString().split('T')[0];

    const approvedAmount =
      approvalData.budgetApprovedAmount !== undefined
        ? Number(approvalData.budgetApprovedAmount)
        : existingCase?.budgetAmount || 0;
    const originalAmount = existingCase?.budgetAmount || 0;
    const diff = approvedAmount - originalAmount;

    updateCase(caseId, {
      budgetStatus: 'APROBADO',
      status: isCompleted ? 'REALIZADA' : 'PROGRAMADA',
      isSurgeryCompleted: isCompleted,
      budgetApprovalDate: approvalData.surgeryDate || new Date().toISOString().split('T')[0],
      budgetApprovedAmount: approvedAmount,
      budgetDifference: diff,
      ...(approvalData.budgetAdjustmentReason ? { budgetAdjustmentReason: approvalData.budgetAdjustmentReason } : {}),
      estimatedSettlementAmount: approvedAmount,
      estimatedSettlementMonth,
      liquidationDueDate,
      ...(approvalData.surgeryDate ? { surgeryDate: approvalData.surgeryDate } : {}),
      ...(approvalData.surgeryTime ? { surgeryTime: approvalData.surgeryTime } : {}),
      ...(approvalData.surgeryClinic ? { estimatedSurgeryClinic: approvalData.surgeryClinic } : {}),
      ...(approvalData.operatingRoom ? { operatingRoom: approvalData.operatingRoom } : {}),
      ...(approvalData.notes ? { notes: approvalData.notes } : {}),
    });
  };

  const rejectBudget = (caseId: string, reason?: string) => {
    updateCase(caseId, {
      budgetStatus: 'RECHAZADO',
      notes: reason ? `Presupuesto rechazado: ${reason}` : undefined,
    });
  };

  // Schedules actions
  const updateSchedule = (monthKey: string, updates: Partial<MonthlyLiquidationSchedule>) => {
    setSchedules(prev => {
      const next = prev.map(s => (s.monthKey === monthKey ? { ...s, ...updates } : s));
      try {
        localStorage.setItem(STORAGE_KEY_SCHEDULES, JSON.stringify(next));
      } catch (e) {
        console.error('Failed to save schedules to localStorage', e);
      }
      return next;
    });
  };

  // Settings actions
  const updateSettings = (updates: Partial<AppSettings>) => {
    setSettings(prev => ({ ...prev, ...updates }));
  };

  const addCatalogItem = (type: 'clinics' | 'surgeons' | 'insurances' | 'specialties', item: string) => {
    const trimmed = item.trim();
    if (!trimmed) return;
    setSettings(prev => {
      if (prev[type].includes(trimmed)) return prev;
      return {
        ...prev,
        [type]: [...prev[type], trimmed],
      };
    });
  };

  const removeCatalogItem = (type: 'clinics' | 'surgeons' | 'insurances' | 'specialties', item: string) => {
    setSettings(prev => ({
      ...prev,
      [type]: prev[type].filter(i => i !== item),
    }));
  };

  const addCertificate = (certData: Omit<MedicalCertificate, 'id' | 'createdAt' | 'updatedAt'>) => {
    const count = certificates.length + 1;
    const certNumber = certData.certificateNumber || `CEMET-2026-${String(count).padStart(3, '0')}`;
    const newCert: MedicalCertificate = {
      ...certData,
      id: `cert-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      certificateNumber: certNumber,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setCertificates(prev => [newCert, ...prev]);
    return newCert;
  };

  const updateCertificate = (id: string, updates: Partial<MedicalCertificate>) => {
    setCertificates(prev =>
      prev.map(c => (c.id === id ? { ...c, ...updates, updatedAt: new Date().toISOString() } : c))
    );
  };

  const deleteCertificate = (id: string) => {
    setCertificates(prev => prev.filter(c => c.id !== id));
  };

  // Manual save and synchronization (does NOT wipe user edits)
  const syncOfficialInvoices = () => {
    try {
      localStorage.setItem(STORAGE_KEY_CASES, JSON.stringify(cases));
      localStorage.setItem(STORAGE_KEY_INVOICES, JSON.stringify(invoices));
      localStorage.setItem(STORAGE_KEY_SCHEDULES, JSON.stringify(schedules));
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
      localStorage.setItem(STORAGE_KEY_CERTIFICATES, JSON.stringify(certificates));
    } catch (e) {
      console.error(e);
    }
  };

  const resetToDemoData = () => {
    setCases(INITIAL_CASES);
    setInvoices(INITIAL_INVOICES);
    setSchedules(INITIAL_MONTHLY_SCHEDULES);
    setSettings(INITIAL_SETTINGS);
    setCertificates(INITIAL_CERTIFICATES);
    try {
      localStorage.setItem(STORAGE_KEY_CASES, JSON.stringify(INITIAL_CASES));
      localStorage.setItem(STORAGE_KEY_INVOICES, JSON.stringify(INITIAL_INVOICES));
      localStorage.setItem(STORAGE_KEY_SCHEDULES, JSON.stringify(INITIAL_MONTHLY_SCHEDULES));
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(INITIAL_SETTINGS));
      localStorage.setItem(STORAGE_KEY_CERTIFICATES, JSON.stringify(INITIAL_CERTIFICATES));
    } catch (e) {
      console.error(e);
    }
  };

  const createInvoiceForCase = (c: SurgicalCase) => {
    const estimatedSurgeonFee = c.estimatedSettlementAmount || 500000;
    const todayStr = new Date().toISOString().split('T')[0];

    // Pago esperado el día 20 del mes de emisión
    const issueDateObj = new Date();
    const expectedYear = issueDateObj.getFullYear();
    const expectedMonth = String(issueDateObj.getMonth() + 1).padStart(2, '0');
    const expectedStr = `${expectedYear}-${expectedMonth}-20`;

    const count = invoices.length + 1;
    const invoiceNumber = `FAC-2026-${String(count).padStart(2, '0')}`;

    const newInv = addInvoice({
      invoiceNumber,
      caseId: c.id,
      patientName: c.patientName,
      patientMedicalRecordNumber: c.patientMedicalRecordNumber,
      insuranceProvider: c.insuranceProvider,
      clinic: c.estimatedSurgeryClinic,
      surgeonFee: estimatedSurgeonFee,
      materialsCost: 0,
      taxRate: 0,
      totalAmount: estimatedSurgeonFee,
      currency: settings.defaultCurrency,
      issueDate: todayStr,
      expectedCollectionDate: expectedStr,
      status: 'PENDIENTE',
      auditNotes: `Liquidación generada para ${c.patientName} (${c.procedureName}). Pago esperado el día 20.`,
    });

    return newInv;
  };

  return {
    cases,
    invoices,
    settings,
    schedules,
    certificates,
    addCase,
    updateCase,
    updateCaseStatus,
    deleteCase,
    addInvoice,
    updateInvoice,
    updateInvoiceStatus,
    deleteInvoice,
    approveBudget,
    rejectBudget,
    syncOfficialInvoices,
    updateSchedule,
    updateSettings,
    addCatalogItem,
    removeCatalogItem,
    resetToDemoData,
    createInvoiceForCase,
    addCertificate,
    updateCertificate,
    deleteCertificate,
  };
}
