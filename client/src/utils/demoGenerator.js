export const DEMO_PHONE_PRESETS = [
  { label: 'Sandbox Node Alpha', value: '+1 (555) 010-0042' },
  { label: 'Virtual Sink Beta', value: '+1 (555) 014-0088' },
  { label: 'Cyber Range Echo', value: '+1 (555) 019-0011' },
  { label: 'QA Loopback ID', value: 'DEMO-NODE-2026' },
];

export const RANDOM_FICTIONAL_POOL = [
  {
    category: 'welcome',
    senderName: 'ORBIT-SYNC',
    template: 'Welcome to OrbitSync Sandbox! Virtual workspace node #{{SEQ}} provisioned at {{TIME}}. (DEMO MODE)',
  },
  {
    category: 'shopping',
    senderName: 'NOVAMART',
    template: 'NovaMart Demo: Fictional order #NM-{{SEQ}} cleared simulated dispatch. Zero real charge made.',
  },
  {
    category: 'banking',
    senderName: 'AEGIS-DEMO',
    template: 'Aegis Virtual Bank: Simulated ledger check TX-{{SEQ}} completed at {{TIME}} [SANDBOX].',
  },
  {
    category: 'delivery',
    senderName: 'HYPER-DELIV',
    template: 'HyperCourier Sim: Demo parcel #HD-{{SEQ}} arrived at Virtual Locker Sector-4.',
  },
  {
    category: 'education',
    senderName: 'TECH-ACAD',
    template: 'TechAcademy Lab: Cybersecurity range module #{{SEQ}} is open in Demo Sandbox.',
  },
  {
    category: 'otp',
    senderName: 'SIM-AUTH',
    template: 'SMS STORM Demo Code: {{DEMO_OTP}} — Strictly fictional & unusable outside local simulator.',
  },
];

export function generateFictionalDemoOtp() {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `DEMO-${num}-VOID`;
}

export function renderSimulatedPayload({ template, senderName, sequenceNo, randomize, category }) {
  const now = new Date();
  const timeStr = now.toTimeString().slice(0, 8);
  let chosenSender = senderName || 'CYBER-LAB';
  let chosenCategory = category || 'custom';
  let bodySource = template;

  if (randomize || !bodySource) {
    const pick = RANDOM_FICTIONAL_POOL[Math.floor(Math.random() * RANDOM_FICTIONAL_POOL.length)];
    chosenSender = pick.senderName;
    chosenCategory = pick.category;
    bodySource = pick.template;
  }

  const body = bodySource
    .replaceAll('{{SEQ}}', String(sequenceNo).padStart(4, '0'))
    .replaceAll('{{DEMO_OTP}}', generateFictionalDemoOtp())
    .replaceAll('{{TIME}}', timeStr)
    .slice(0, 360);

  return {
    sequenceNo,
    senderName: chosenSender,
    category: chosenCategory,
    body,
    deliveryStatus: 'SIM_DELIVERED',
    simLatencyMs: 1 + Math.floor(Math.random() * 3),
    createdAt: now.toISOString(),
  };
}
