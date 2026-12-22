import React from 'react';
import { CheckCircle2, AlertTriangle, X } from 'lucide-react';
import { useAppStore } from './store/useAppStore';
import { ProposalView } from './components/ProposalView';
import { Layout } from './components/Layout';
import { DashboardView } from './components/DashboardView';
import { ConsolidationView } from './components/ConsolidationView';
import { VisitHistoryView } from './components/VisitHistoryView';
import { BuildingsView } from './components/BuildingsView';
import { WorkOrdersView } from './components/WorkOrdersView';
import { AgendaView } from './components/AgendaView';
import { BillingView } from './components/BillingView';
import { FinanceView } from './components/FinanceView';
import { InventoryView } from './components/InventoryView';
import { ClientPortalView } from './components/ClientPortalView';
import { AiHubView } from './components/AiHubView';
import { TechPurchasesView, TechVisitsFichasView } from './components/TechnicianWorkspaceView';
import { OtDrawer } from './components/OtDrawer';
import { OcrScannerModal } from './components/OcrScannerModal';
import { FieldModeModal } from './components/FieldModeModal';

export default function App() {
  const s = useAppStore();

  return (
    <>
      {s.activeMode === 'propuesta' ? (
        <ProposalView
          plans={s.db.pricingPlans}
          addons={s.db.pricingAddons}
          onEnterDemo={s.enterDemoWithPlan}
        />
      ) : (
        <Layout
          db={s.db}
          activeView={s.activeView}
          setActiveView={s.setActiveView}
          activeTenantId={s.activeTenantId}
          setActiveTenantId={s.setActiveTenantId}
          previewPlan={s.previewPlan}
          setPreviewPlan={s.setPreviewPlan}
          activeRole={s.activeRole}
          onSwitchRole={s.switchRole}
          activeTechId={s.activeTechId}
          setActiveTechId={s.setActiveTechId}
          onBackToProposal={() => {
            s.setActiveMode('propuesta');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenOcr={() => s.openOcrForOt(null)}
          onOpenFieldMode={() => s.setFieldModeOpen(true)}
          onOpenOt={(id) => s.setSelectedOtId(id)}
          onResetDemo={s.resetDemo}
          onAddTenant={s.addTenant}
        >
          {s.activeView === 'tech-fichas' && (
            <TechVisitsFichasView
              db={s.db}
              activeTenantId={s.activeTenantId}
              activeTechId={s.activeTechId}
              previewPlan={s.previewPlan}
              onOpenFieldMode={() => s.setFieldModeOpen(true)}
              onOpenOt={(id) => s.setSelectedOtId(id)}
              onCreateOt={s.createWorkOrder}
              onUpdateStatus={s.updateOtStatus}
              onAddWorkPlanStep={s.addWorkPlanStep}
              onToggleWorkPlanStep={s.toggleWorkPlanStep}
              onRemoveWorkPlanStep={s.removeWorkPlanStep}
              onUpdateTechnicalParams={s.updateOtTechnicalParams}
              onCreateCorrectiveFromPreventive={s.createCorrectiveFromPreventive}
            />
          )}
          {s.activeView === 'tech-compras' && (
            <TechPurchasesView
              db={s.db}
              activeTenantId={s.activeTenantId}
              activeTechId={s.activeTechId}
              onAddSupplierInvoice={s.addSupplierInvoice}
            />
          )}
          {s.activeView === 'resumen' && (
            <DashboardView
              db={s.db}
              activeTenantId={s.activeTenantId}
              previewPlan={s.previewPlan}
              setActiveTenantId={s.setActiveTenantId}
              setActiveView={s.setActiveView}
              onOpenOt={(id) => s.setSelectedOtId(id)}
              onOpenOcr={() => s.openOcrForOt(null)}
            />
          )}
          {s.activeView === 'consolidacion' && (
            <ConsolidationView
              db={s.db}
              activeTenantId={s.activeTenantId}
              previewPlan={s.previewPlan}
              onOpenOt={(id) => s.setSelectedOtId(id)}
              onOpenOcrForOt={(id) => s.openOcrForOt(id)}
              onAddSupplierInvoice={s.addSupplierInvoice}
              onCreateClientInvoice={s.createClientInvoiceFromOts}
              onToggleSupplierPaid={s.toggleSupplierInvoicePaid}
            />
          )}
          {s.activeView === 'historial' && (
            <VisitHistoryView
              db={s.db}
              activeTenantId={s.activeTenantId}
              activeRole={s.activeRole}
              onOpenOt={(id) => s.setSelectedOtId(id)}
            />
          )}
          {s.activeView === 'edificios' && (
            <BuildingsView
              db={s.db}
              activeTenantId={s.activeTenantId}
              activeRole={s.activeRole}
              activeTechId={s.activeTechId}
              selectedBuildingId={s.selectedBuildingId}
              setSelectedBuildingId={s.setSelectedBuildingId}
              onOpenOt={(id) => s.setSelectedOtId(id)}
              onAddBuilding={s.addBuilding}
              onAddMercadoPublicoDoc={s.addMercadoPublicoDoc}
              onAddAsset={s.addAsset}
              onAddAssetChangeLog={s.addAssetChangeLog}
            />
          )}
          {s.activeView === 'ordenes' && (
            <WorkOrdersView
              db={s.db}
              activeTenantId={s.activeTenantId}
              onOpenOt={(id) => s.setSelectedOtId(id)}
              onCreateOt={s.createWorkOrder}
            />
          )}
          {s.activeView === 'agenda' && (
            <AgendaView
              db={s.db}
              activeTenantId={s.activeTenantId}
              activeRole={s.activeRole}
              activeTechId={s.activeTechId}
              onOpenOt={(id) => s.setSelectedOtId(id)}
              onRescheduleOt={s.rescheduleOt}
              onUpdateOtSchedule={s.updateOtSchedule}
              onCreateOt={s.createWorkOrder}
            />
          )}
          {s.activeView === 'facturacion' && (
            <BillingView
              db={s.db}
              activeTenantId={s.activeTenantId}
              previewPlan={s.previewPlan}
              onOpenOt={(id) => s.setSelectedOtId(id)}
              onOpenOcr={() => s.openOcrForOt(null)}
              onCreateClientInvoice={s.createClientInvoiceFromOts}
              onRecordPayment={s.recordClientPayment}
              onToggleSupplierPaid={s.toggleSupplierInvoicePaid}
              onUpdateCorrectiveStage={s.updateCorrectiveStage}
              onToggleSecretaryDelivery={s.toggleSecretaryDelivery}
            />
          )}
          {s.activeView === 'finanzas' && (
            <FinanceView
              db={s.db}
              activeTenantId={s.activeTenantId}
              onToggleInstallmentPaid={s.toggleInstallmentPaid}
              onAddSupplierInvoice={s.addSupplierInvoice}
              onOpenOt={(id) => s.setSelectedOtId(id)}
            />
          )}
          {s.activeView === 'inventario' && (
            <InventoryView db={s.db} activeTenantId={s.activeTenantId} activeRole={s.activeRole} />
          )}
          {s.activeView === 'portal' && (
            <ClientPortalView
              db={s.db}
              activeTenantId={s.activeTenantId}
              onCreatePortalRequest={s.createPortalRequest}
            />
          )}
          {s.activeView === 'ia' && (
            <AiHubView
              db={s.db}
              activeTenantId={s.activeTenantId}
              onOpenOt={(id) => s.setSelectedOtId(id)}
              onAddSupplierInvoice={s.addSupplierInvoice}
              onApplyAdditional={s.applyBudgetAdditional}
            />
          )}
        </Layout>
      )}

      {/* Global Overlays */}
      <OtDrawer
        db={s.db}
        otId={s.selectedOtId}
        previewPlan={s.previewPlan}
        activeRole={s.activeRole}
        onClose={() => s.setSelectedOtId(null)}
        onUpdateStatus={s.updateOtStatus}
        onUpdateCorrectiveStage={s.updateCorrectiveStage}
        onToggleChecklist={s.toggleChecklistItem}
        onAddWorkPlanStep={s.addWorkPlanStep}
        onToggleWorkPlanStep={s.toggleWorkPlanStep}
        onRemoveWorkPlanStep={s.removeWorkPlanStep}
        onUpdateTechnicalParams={s.updateOtTechnicalParams}
        onCreateCorrectiveFromPreventive={s.createCorrectiveFromPreventive}
        onOpenOcrForOt={(id) => s.openOcrForOt(id)}
        onApplyAdditional={s.applyBudgetAdditional}
        onCreateClientInvoice={s.createClientInvoiceFromOts}
      />

      <OcrScannerModal
        open={s.ocrModalOpen}
        onClose={() => s.setOcrModalOpen(false)}
        db={s.db}
        activeTenantId={s.activeTenantId}
        initialOtId={s.ocrInitialOtId}
        onConfirm={s.addSupplierInvoice}
      />

      <FieldModeModal
        open={s.fieldModeOpen}
        onClose={() => s.setFieldModeOpen(false)}
        db={s.db}
        activeTenantId={s.activeTenantId}
        onCloseOtFromField={s.closeOtFromField}
        onUpdateFieldProgress={s.updateOtFieldProgress}
        onCreateCorrectiveFromPreventive={s.createCorrectiveFromPreventive}
        onAddAsset={s.addAsset}
      />

      {/* Toasts */}
      <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 max-w-sm no-print">
        {s.toasts.map((t) => (
          <div
            key={t.id}
            className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#17191C] text-[#F5F2EB] text-xs font-medium shadow-xl border border-white/10 animate-rise"
          >
            {t.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 text-[#27A876] flex-none" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-[#E29362] flex-none" />
            )}
            <span className="flex-1">{t.message}</span>
            <button
              onClick={() => s.dismissToast(t.id)}
              className="opacity-60 hover:opacity-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
