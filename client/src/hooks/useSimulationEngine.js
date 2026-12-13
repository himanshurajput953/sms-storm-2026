import { useCallback, useEffect, useRef, useState } from 'react';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { RANDOM_FICTIONAL_POOL, renderSimulatedPayload } from '../utils/demoGenerator';

const MAX_CONSOLE_MESSAGES = 260;

const DEFAULT_CONFIG = {
  targetPhone: '+1 (555) 010-0042',
  senderName: 'CYBER-LAB',
  messageTemplate:
    'SMS STORM Demo #{{SEQ}}: Controlled sandbox telemetry @ {{TIME}}. Fictional OTP: {{DEMO_OTP}}',
  quantity: 100,
  speedMsgPerSec: 150,
  randomize: false,
  category: 'custom',
};

export function useSimulationEngine({ onTelemetryChange } = {}) {
  const { addToast } = useToast();
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [status, setStatus] = useState('idle'); // idle | running | paused | stopped | completed
  const [session, setSession] = useState(null);
  const [generatedCount, setGeneratedCount] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [actualSpeed, setActualSpeed] = useState(0);
  const [consoleMessages, setConsoleMessages] = useState([]);
  const [starting, setStarting] = useState(false);

  const statusRef = useRef('idle');
  const sessionRef = useRef(null);
  const configRef = useRef(DEFAULT_CONFIG);
  const seqRef = useRef(0);
  const elapsedRef = useRef(0);
  const quotaRef = useRef(0);
  const lastTickRef = useRef(0);
  const pendingBatchRef = useRef([]);
  const flushingRef = useRef(false);
  const tickTimerRef = useRef(null);
  const flushTimerRef = useRef(null);

  useEffect(() => {
    configRef.current = config;
  }, [config]);

  // Hydrate recent messages from backend on startup
  useEffect(() => {
    let mounted = true;
    api
      .recentMessages(40)
      .then((res) => {
        if (mounted && Array.isArray(res.messages) && res.messages.length > 0) {
          setConsoleMessages(res.messages);
        }
      })
      .catch(() => {
        // Silent fallback if backend boots slightly after client
      });
    return () => {
      mounted = false;
    };
  }, []);

  const stopTimers = useCallback(() => {
    if (tickTimerRef.current) {
      clearInterval(tickTimerRef.current);
      tickTimerRef.current = null;
    }
    if (flushTimerRef.current) {
      clearInterval(flushTimerRef.current);
      flushTimerRef.current = null;
    }
  }, []);

  const flushPendingBatch = useCallback(async (forceStatus = null) => {
    const activeSession = sessionRef.current;
    if (!activeSession) return;
    if (flushingRef.current && !forceStatus) return;

    const batch = pendingBatchRef.current.splice(0, 500);
    if (batch.length === 0 && !forceStatus) return;

    flushingRef.current = true;
    try {
      if (batch.length > 0) {
        const res = await api.sendBatch(activeSession.id, {
          messages: batch,
          elapsedMs: Math.round(elapsedRef.current),
          status: forceStatus || undefined,
        });
        sessionRef.current = res.session;
        setSession(res.session);
      } else if (forceStatus) {
        const res = await api.updateSimulationState(activeSession.id, {
          status: forceStatus,
          elapsedMs: Math.round(elapsedRef.current),
        });
        sessionRef.current = res.session;
        setSession(res.session);
      }
    } catch (err) {
      if (err.status === 429) {
        // Re-queue unsent batch briefly if rate limited
        pendingBatchRef.current.unshift(...batch);
        addToast({
          type: 'warning',
          title: 'Rate Limiter Active',
          message: err.message,
        });
      }
    } finally {
      flushingRef.current = false;
    }
  }, [addToast]);

  const finishSimulation = useCallback(
    async (finalStatus) => {
      stopTimers();
      statusRef.current = finalStatus;
      setStatus(finalStatus);
      setActualSpeed(0);

      // Flush remaining batches cleanly
      while (pendingBatchRef.current.length > 0) {
        await flushPendingBatch(
          pendingBatchRef.current.length <= 500 ? finalStatus : null
        );
      }
      if (pendingBatchRef.current.length === 0) {
        await flushPendingBatch(finalStatus);
      }

      onTelemetryChange?.();
    },
    [flushPendingBatch, onTelemetryChange, stopTimers]
  );

  const runLoop = useCallback(() => {
    stopTimers();
    lastTickRef.current = performance.now();

    tickTimerRef.current = setInterval(() => {
      if (statusRef.current !== 'running') return;
      const now = performance.now();
      const dt = Math.min(100, Math.max(1, now - lastTickRef.current));
      lastTickRef.current = now;

      elapsedRef.current += dt;
      const cfg = configRef.current;
      const targetQty = Number(cfg.quantity) || 1;
      const speed = Math.max(1, Number(cfg.speedMsgPerSec) || 1);

      quotaRef.current += (dt / 1000) * speed;
      const wholeToEmit = Math.floor(quotaRef.current);

      if (wholeToEmit > 0) {
        quotaRef.current -= wholeToEmit;
        const remaining = targetQty - seqRef.current;
        const emitCount = Math.min(wholeToEmit, remaining);

        if (emitCount > 0) {
          const freshItems = [];
          for (let i = 0; i < emitCount; i++) {
            seqRef.current += 1;
            const payload = renderSimulatedPayload({
              template: cfg.messageTemplate,
              senderName: cfg.senderName,
              sequenceNo: seqRef.current,
              randomize: cfg.randomize,
              category: cfg.category,
            });
            freshItems.push({
              ...payload,
              id: `${sessionRef.current?.id || 'local'}-${seqRef.current}`,
              sessionId: sessionRef.current?.id,
              targetSink: sessionRef.current?.targetSink || cfg.targetPhone,
            });
          }

          pendingBatchRef.current.push(...freshItems);
          setGeneratedCount(seqRef.current);
          setElapsedMs(Math.round(elapsedRef.current));
          const instantSpeed =
            elapsedRef.current > 0
              ? Math.min(speed, Math.round((seqRef.current / elapsedRef.current) * 1000))
              : speed;
          setActualSpeed(instantSpeed);

          setConsoleMessages((prev) => {
            const combined = [...prev, ...freshItems];
            return combined.length > MAX_CONSOLE_MESSAGES
              ? combined.slice(combined.length - MAX_CONSOLE_MESSAGES)
              : combined;
          });
        }

        if (seqRef.current >= targetQty) {
          finishSimulation('completed');
          addToast({
            type: 'success',
            title: 'Simulation Complete',
            message: `Generated ${targetQty} local demo messages in ${(elapsedRef.current / 1000).toFixed(2)}s.`,
          });
        }
      } else {
        setElapsedMs(Math.round(elapsedRef.current));
      }
    }, 16);

    flushTimerRef.current = setInterval(() => {
      if (statusRef.current === 'running') {
        flushPendingBatch();
      }
    }, 250);
  }, [addToast, finishSimulation, flushPendingBatch, stopTimers]);

  useEffect(() => {
    return () => {
      stopTimers();
    };
  }, [stopTimers]);

  const startSimulation = useCallback(
    async (overrideCfg = null) => {
      if (starting) return;
      if (statusRef.current === 'running' || statusRef.current === 'paused') {
        await finishSimulation('stopped');
      }
      const mergedCfg = overrideCfg ? { ...configRef.current, ...overrideCfg } : configRef.current;
      if (overrideCfg) {
        setConfig(mergedCfg);
        configRef.current = mergedCfg;
      }

      setStarting(true);
      try {
        const res = await api.createSimulation({
          targetPhone: mergedCfg.targetPhone,
          senderName: mergedCfg.senderName,
          messageTemplate: mergedCfg.messageTemplate,
          quantity: Number(mergedCfg.quantity),
          speedMsgPerSec: Number(mergedCfg.speedMsgPerSec),
          randomize: Boolean(mergedCfg.randomize),
          category: mergedCfg.category || 'custom',
        });

        sessionRef.current = res.session;
        setSession(res.session);
        seqRef.current = 0;
        elapsedRef.current = 0;
        quotaRef.current = 0;
        pendingBatchRef.current = [];

        setGeneratedCount(0);
        setElapsedMs(0);
        setActualSpeed(mergedCfg.speedMsgPerSec);
        statusRef.current = 'running';
        setStatus('running');
        runLoop();

        addToast({
          type: 'info',
          title: 'Simulation Started (DEMO MODE)',
          message: `Streaming ${mergedCfg.quantity} local messages at ${mergedCfg.speedMsgPerSec} msg/s.`,
        });
      } catch (err) {
        addToast({
          type: 'error',
          title: 'Cannot Start Simulation',
          message: err.message,
        });
      } finally {
        setStarting(false);
      }
    },
    [addToast, runLoop, starting]
  );

  const pauseSimulation = useCallback(async () => {
    if (statusRef.current !== 'running') return;
    stopTimers();
    statusRef.current = 'paused';
    setStatus('paused');
    setActualSpeed(0);
    await flushPendingBatch('paused');
    onTelemetryChange?.();
    addToast({
      type: 'info',
      title: 'Simulation Paused',
      message: `Paused at ${seqRef.current} / ${configRef.current.quantity} messages.`,
    });
  }, [addToast, flushPendingBatch, onTelemetryChange, stopTimers]);

  const resumeSimulation = useCallback(async () => {
    if (statusRef.current !== 'paused') return;
    statusRef.current = 'running';
    setStatus('running');
    runLoop();
    addToast({
      type: 'info',
      title: 'Simulation Resumed',
      message: 'Continuing high-speed local demo stream.',
    });
    if (sessionRef.current) {
      api
        .updateSimulationState(sessionRef.current.id, {
          status: 'running',
          elapsedMs: Math.round(elapsedRef.current),
        })
        .catch(() => {
          // Non-blocking telemetry sync
        });
    }
  }, [addToast, runLoop]);

  const stopSimulation = useCallback(async () => {
    if (statusRef.current !== 'running' && statusRef.current !== 'paused') return;
    await finishSimulation('stopped');
    addToast({
      type: 'warning',
      title: 'Simulation Stopped',
      message: `Stopped after ${seqRef.current} simulated messages.`,
    });
  }, [addToast, finishSimulation]);

  const resetSimulation = useCallback(async () => {
    if (statusRef.current === 'running' || statusRef.current === 'paused') {
      await finishSimulation('stopped');
    } else {
      stopTimers();
    }
    sessionRef.current = null;
    pendingBatchRef.current = [];
    seqRef.current = 0;
    elapsedRef.current = 0;
    quotaRef.current = 0;
    statusRef.current = 'idle';
    setSession(null);
    setStatus('idle');
    setGeneratedCount(0);
    setElapsedMs(0);
    setActualSpeed(0);
    setConsoleMessages([]);
    addToast({
      type: 'info',
      title: 'Simulator Reset',
      message: 'Console buffer and counters cleared.',
    });
  }, [addToast, finishSimulation, stopTimers]);

  const generateRandomMessage = useCallback(async () => {
    const pick = RANDOM_FICTIONAL_POOL[Math.floor(Math.random() * RANDOM_FICTIONAL_POOL.length)];
    setConfig((prev) => ({
      ...prev,
      senderName: pick.senderName,
      messageTemplate: pick.template,
      category: pick.category,
    }));
    addToast({
      type: 'info',
      title: 'Random Template Loaded',
      message: `Loaded fictional ${pick.category.toUpperCase()} message payload.`,
    });
  }, [addToast]);

  const loadTemplateIntoSimulator = useCallback(
    (tpl) => {
      setConfig((prev) => ({
        ...prev,
        senderName: tpl.senderName,
        messageTemplate: tpl.content,
        category: tpl.category,
        randomize: false,
      }));
      addToast({
        type: 'success',
        title: 'Template Applied',
        message: `"${tpl.title}" loaded into SMS Simulator.`,
      });
    },
    [addToast]
  );

  const clearConsoleView = useCallback(() => {
    setConsoleMessages([]);
  }, []);

  return {
    config,
    setConfig,
    status,
    session,
    generatedCount,
    elapsedMs,
    actualSpeed,
    consoleMessages,
    starting,
    startSimulation,
    pauseSimulation,
    resumeSimulation,
    stopSimulation,
    resetSimulation,
    generateRandomMessage,
    loadTemplateIntoSimulator,
    clearConsoleView,
  };
}
