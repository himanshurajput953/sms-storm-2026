import { motion } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { AdminView } from './components/admin/AdminView';
import { AnalyticsView } from './components/analytics/AnalyticsView';
import { AuthModal } from './components/common/AuthModal';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ToastContainer } from './components/common/ToastContainer';
import { LiveConsolePanel } from './components/console/LiveConsolePanel';
import { DashboardView } from './components/dashboard/DashboardView';
import { CyberBackground } from './components/layout/CyberBackground';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { SimulatorView } from './components/simulator/SimulatorView';
import { VirtualPhonePreview } from './components/simulator/VirtualPhonePreview';
import { TemplatesView } from './components/templates/TemplatesView';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider, useToast } from './context/ToastContext';
import { useSimulationEngine } from './hooks/useSimulationEngine';
import { api } from './services/api';

function AppShell() {
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);

  const [dashboardData, setDashboardData] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [appConfig, setAppConfig] = useState({
    maxSpeedMsgPerSec: 500,
    maxBatchQuantity: 5000,
    demoWatermarkLabel: 'DEMO MODE • LOCAL SANDBOX SIMULATION ONLY',
  });

  const refreshTelemetry = useCallback(async () => {
    setDashboardLoading(true);
    try {
      const [dash, health] = await Promise.all([api.dashboard(), api.health()]);
      setDashboardData(dash);
      if (health?.config) {
        setAppConfig((prev) => ({ ...prev, ...health.config }));
      }
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Backend Telemetry Unavailable',
        message: err.message,
      });
    } finally {
      setDashboardLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    refreshTelemetry();
  }, [refreshTelemetry]);

  const engine = useSimulationEngine({
    onTelemetryChange: refreshTelemetry,
  });

  const handleQuickBurst = async () => {
    setActiveTab('simulator');
    await engine.startSimulation({
      targetPhone: '+1 (555) 010-0042',
      senderName: 'CYBER-TURBO',
      messageTemplate:
        'SMS STORM Turbo #{{SEQ}} at {{TIME}} — Fictional OTP: {{DEMO_OTP}} (DEMO MODE)',
      quantity: 150,
      speedMsgPerSec: Math.min(500, appConfig.maxSpeedMsgPerSec || 500),
      randomize: true,
      category: 'otp',
    });
  };

  const handleUseTemplate = (tpl) => {
    engine.loadTemplateIntoSimulator(tpl);
    setActiveTab('simulator');
  };

  return (
    <div className="relative flex min-h-screen w-full text-slate-900 dark:text-slate-100">
      <CyberBackground />

      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        simStatus={engine.status}
        generatedCount={engine.generatedCount}
        targetQuantity={engine.config.quantity}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          activeTab={activeTab}
          onOpenMobileMenu={() => setMobileOpen(true)}
          demoBannerText={appConfig.demoWatermarkLabel}
          simStatus={engine.status}
        />

        <main className="mx-auto w-full max-w-[1600px] flex-1 p-4 sm:p-6">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16 }}
          >
            {activeTab === 'dashboard' && (
                <DashboardView
                  data={dashboardData}
                  loading={dashboardLoading}
                  onRefresh={refreshTelemetry}
                  onNavigate={setActiveTab}
                  onQuickBurst={handleQuickBurst}
                  simStatus={engine.status}
                  activeGeneratedCount={engine.generatedCount}
                />
              )}

              {activeTab === 'simulator' && (
                <SimulatorView
                  engine={engine}
                  maxSpeedAllowed={appConfig.maxSpeedMsgPerSec}
                  maxQuantityAllowed={appConfig.maxBatchQuantity}
                />
              )}

              {activeTab === 'console' && (
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                  <div className="xl:col-span-8">
                    <LiveConsolePanel
                      messages={engine.consoleMessages}
                      simStatus={engine.status}
                      speedMsgPerSec={engine.config.speedMsgPerSec}
                      onClearView={engine.clearConsoleView}
                      heightClass="h-[600px]"
                    />
                  </div>
                  <div className="xl:col-span-4">
                    <VirtualPhonePreview
                      messages={engine.consoleMessages}
                      targetPhone={engine.config.targetPhone}
                    />
                  </div>
                </div>
              )}

              {activeTab === 'templates' && (
                <TemplatesView onUseTemplate={handleUseTemplate} />
              )}

              {activeTab === 'analytics' && <AnalyticsView />}

              {activeTab === 'admin' && (
                <AdminView
                  onSettingsSaved={(newSettings) => {
                    setAppConfig((prev) => ({ ...prev, ...newSettings }));
                    engine.setConfig((prev) => ({
                      ...prev,
                      speedMsgPerSec: Math.min(
                        prev.speedMsgPerSec,
                        newSettings.maxSpeedMsgPerSec || prev.speedMsgPerSec
                      ),
                      quantity: Math.min(
                        prev.quantity,
                        newSettings.maxBatchQuantity || prev.quantity
                      ),
                    }));
                  }}
                  onHistoryCleared={() => {
                    engine.clearConsoleView();
                    refreshTelemetry();
                  }}
                />
              )}
          </motion.div>
        </main>

        <footer className="border-t border-slate-200/80 bg-white/50 px-6 py-3 text-center font-mono text-[11px] text-slate-500 backdrop-blur dark:border-cyan-500/10 dark:bg-[#050a18]/60 dark:text-slate-400">
          SMS STORM 2026 • CONTROLLED LOCAL SANDBOX • DEMO MODE ONLY — ZERO REAL TELECOM OR SMS
          TRANSMISSIONS
        </footer>
      </div>

      <AuthModal />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <AppShell />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
