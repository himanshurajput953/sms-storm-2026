import crypto from 'node:crypto';
import { hashPassword } from '../auth/password.js';
import { recordActivity } from './database.js';
import { buildSimulatedMessage } from '../utils/messageGenerator.js';

const DEFAULT_TEMPLATES = [
  {
    id: 'tpl-welcome-01',
    title: 'CyberShield Lab Onboarding',
    category: 'welcome',
    senderName: 'CYBER-LAB',
    content: 'Welcome to CyberShield Sandbox! Virtual node #{{SEQ}} is online. Demo Mode active — zero live telecom transmission.',
  },
  {
    id: 'tpl-welcome-02',
    title: 'OrbitSync Workspace Ready',
    category: 'welcome',
    senderName: 'ORBIT-SYNC',
    content: 'OrbitSync Demo: Your simulated cloud workspace provisioned at {{TIME}}. Sequence #{{SEQ}}.',
  },
  {
    id: 'tpl-shop-01',
    title: 'NovaMart Dispatch Notice',
    category: 'shopping',
    senderName: 'NOVAMART',
    content: 'NovaMart Demo: Fictional order #NM-{{SEQ}} cleared quality check and entered simulated dispatch.',
  },
  {
    id: 'tpl-shop-02',
    title: 'VoltGear Flash Receipt',
    category: 'shopping',
    senderName: 'VOLT-GEAR',
    content: 'VoltGear Sandbox: Receipt #VG-{{SEQ}} generated for $0.00 (Demo Transaction). Thank you for testing.',
  },
  {
    id: 'tpl-bank-01',
    title: 'Aegis Demo Balance Alert',
    category: 'banking',
    senderName: 'AEGIS-DEMO',
    content: 'Aegis Virtual Bank: Simulated ledger event #TX-{{SEQ}} at {{TIME}}. Fictional demo alert — no real funds involved.',
  },
  {
    id: 'tpl-bank-02',
    title: 'Nexus Card Sandbox Shield',
    category: 'banking',
    senderName: 'NEXUS-BANK',
    content: 'Nexus Demo Alert: Virtual test card ending 0000 passed simulated security check #{{SEQ}}.',
  },
  {
    id: 'tpl-deliv-01',
    title: 'HyperCourier Locker Ready',
    category: 'delivery',
    senderName: 'HYPER-DELIV',
    content: 'HyperCourier Sim: Fictional parcel #HD-{{SEQ}} placed in Virtual Locker Sector-4 at {{TIME}}.',
  },
  {
    id: 'tpl-deliv-02',
    title: 'AeroDrop Drone ETA',
    category: 'delivery',
    senderName: 'AERODROP',
    content: 'AeroDrop Demo: Simulated route waypoint #{{SEQ}} completed. Virtual arrival in 04 mins.',
  },
  {
    id: 'tpl-edu-01',
    title: 'TechAcademy Exam Reminder',
    category: 'education',
    senderName: 'TECH-ACAD',
    content: 'TechAcademy Demo: Cybersecurity Telemetry Lab #{{SEQ}} opens at {{TIME}}. Simulated student alert.',
  },
  {
    id: 'tpl-edu-02',
    title: 'CampusGrid Lab Slot',
    category: 'education',
    senderName: 'CAMPUS-GRID',
    content: 'CampusGrid Sandbox: Seat #{{SEQ}} reserved in Virtual Network Range. Demo notification only.',
  },
  {
    id: 'tpl-otp-01',
    title: 'Fictional Sandbox OTP Token',
    category: 'otp',
    senderName: 'SIM-AUTH',
    content: 'SMS STORM Demo Verification: {{DEMO_OTP}} (Strictly fictional & unusable outside local simulator).',
  },
  {
    id: 'tpl-otp-02',
    title: 'Void Demo 2FA Challenge',
    category: 'otp',
    senderName: 'VOID-2FA',
    content: 'Fictional Demo Code {{DEMO_OTP}} for session #{{SEQ}}. Never share real OTPs; demo simulation only.',
  },
];

/**
 * Seed initial demo users, fictional templates, application settings,
 * and baseline telemetry sessions when the database is freshly created.
 */
export function seedDatabase(db) {
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get().count;
  const now = new Date().toISOString();

  if (userCount === 0) {
    const insertUser = db.prepare(`
      INSERT INTO users (id, name, email, password_hash, role, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    insertUser.run(
      'usr-admin-demo',
      'Apex Admin (Demo)',
      'admin@smsstorm.demo',
      hashPassword('AdminDemo!2026'),
      'admin',
      'active',
      now
    );
    insertUser.run(
      'usr-op-demo',
      'Cyber Operator (Demo)',
      'operator@smsstorm.demo',
      hashPassword('OperatorDemo!2026'),
      'operator',
      'active',
      now
    );
  }

  const tplCount = db.prepare('SELECT COUNT(*) as count FROM templates').get().count;
  if (tplCount === 0) {
    const insertTpl = db.prepare(`
      INSERT INTO templates (id, title, category, sender_name, content, is_default, created_at)
      VALUES (?, ?, ?, ?, ?, 1, ?)
    `);
    for (const tpl of DEFAULT_TEMPLATES) {
      insertTpl.run(tpl.id, tpl.title, tpl.category, tpl.senderName, tpl.content, now);
    }
  }

  const settingsCount = db.prepare('SELECT COUNT(*) as count FROM app_settings').get().count;
  if (settingsCount === 0) {
    const defaults = [
      ['maxSpeedMsgPerSec', '500'],
      ['maxBatchQuantity', '5000'],
      ['rateLimitMaxRequests', '360'],
      ['enablePublicSimulator', 'true'],
      ['strictDemoPrefixOnly', 'false'],
      ['demoWatermarkLabel', 'DEMO MODE • LOCAL SANDBOX SIMULATION ONLY'],
    ];
    const insertSetting = db.prepare(
      'INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)'
    );
    for (const [key, val] of defaults) {
      insertSetting.run(key, val, now);
    }
  }

  // Seed sample baseline simulation sessions for rich initial dashboard & analytics
  const sessionCount = db.prepare('SELECT COUNT(*) as count FROM simulation_sessions').get().count;
  if (sessionCount === 0) {
    const baselineSessions = [
      {
        id: 'sim-seed-001',
        actor: 'Cyber Operator (Demo)',
        sink: '+1 (555) 010-0042',
        sender: 'CYBER-LAB',
        category: 'welcome',
        qty: 24,
        speed: 40,
        elapsedMs: 650,
        offsetMins: 42,
      },
      {
        id: 'sim-seed-002',
        actor: 'Apex Admin (Demo)',
        sink: '+1 (555) 014-0088',
        sender: 'AEGIS-DEMO',
        category: 'banking',
        qty: 45,
        speed: 120,
        elapsedMs: 420,
        offsetMins: 25,
      },
      {
        id: 'sim-seed-003',
        actor: 'Cyber Operator (Demo)',
        sink: '+1 (555) 019-0011',
        sender: 'SIM-AUTH',
        category: 'otp',
        qty: 60,
        speed: 180,
        elapsedMs: 380,
        offsetMins: 9,
      },
    ];

    const insertSession = db.prepare(`
      INSERT INTO simulation_sessions (
        id, user_id, actor_label, target_sink, sender_name, category,
        target_quantity, generated_count, speed_msg_per_sec, status,
        elapsed_ms, randomize, started_at, updated_at, ended_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'completed', ?, 1, ?, ?, ?)
    `);

    const insertMessage = db.prepare(`
      INSERT INTO simulated_messages (
        session_id, sequence_no, sender_name, target_sink, body,
        category, delivery_status, sim_latency_ms, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    db.exec('BEGIN');
    try {
      for (const s of baselineSessions) {
        const startedAt = new Date(Date.now() - s.offsetMins * 60_000).toISOString();
        const endedAt = new Date(Date.now() - s.offsetMins * 60_000 + s.elapsedMs).toISOString();
        insertSession.run(
          s.id,
          'usr-op-demo',
          s.actor,
          s.sink,
          s.sender,
          s.category,
          s.qty,
          s.qty,
          s.speed,
          s.elapsedMs,
          startedAt,
          endedAt,
          endedAt
        );

        for (let i = 1; i <= s.qty; i++) {
          const msg = buildSimulatedMessage({
            senderName: s.sender,
            sequenceNo: i,
            randomize: true,
            category: s.category,
          });
          const msgTime = new Date(Date.now() - s.offsetMins * 60_000 + i * 8).toISOString();
          insertMessage.run(
            s.id,
            i,
            msg.senderName,
            s.sink,
            msg.body,
            msg.category,
            msg.deliveryStatus,
            msg.simLatencyMs,
            msgTime
          );
        }
      }

      recordActivity(db, {
        eventType: 'SYSTEM_BOOT',
        severity: 'success',
        actor: 'System Kernel',
        message: 'SMS STORM 2026 Sandbox Engine initialized in DEMO MODE (Zero external network TX).',
      });
      recordActivity(db, {
        eventType: 'SIM_COMPLETED',
        severity: 'info',
        actor: 'Cyber Operator (Demo)',
        message: 'Baseline burst simulation sim-seed-003 completed (60 msgs @ 180 msg/s).',
      });

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }
}
