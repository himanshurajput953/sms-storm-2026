import crypto from 'node:crypto';

/**
 * Generates an explicitly fictional, non-routable, unusable demo OTP string.
 */
export function generateFictionalOtp() {
  const num = crypto.randomInt(1000, 9999);
  return `DEMO-${num}-VOID`;
}

export const FICTIONAL_SENDERS = [
  'CYBER-LAB',
  'AEGIS-DEMO',
  'NOVAMART',
  'HYPER-DELIV',
  'TECH-ACAD',
  'ORBIT-SYNC',
  'PULSE-SIM',
];

export const FICTIONAL_MESSAGES = [
  {
    category: 'welcome',
    sender: 'ORBIT-SYNC',
    text: 'Welcome to OrbitSync Sandbox! Your simulated workspace node #{{SEQ}} is provisioned. (DEMO MODE)',
  },
  {
    category: 'shopping',
    sender: 'NOVAMART',
    text: 'NovaMart Demo: Fictional order #NM-{{SEQ}} packed at Sector-7 warehouse. Zero charge processed.',
  },
  {
    category: 'banking',
    sender: 'AEGIS-DEMO',
    text: 'Aegis Virtual Bank: Simulated balance check alert at {{TIME}}. Reference TX-{{SEQ}} [SANDBOX].',
  },
  {
    category: 'delivery',
    sender: 'HYPER-DELIV',
    text: 'HyperCourier Sim: Demo parcel #HD-{{SEQ}} arrived at Virtual Locker B4. Fictional tracking only.',
  },
  {
    category: 'education',
    sender: 'TECH-ACAD',
    text: 'TechAcademy Lab: Cybersecurity module #{{SEQ}} lab environment unlocked. Demo notification only.',
  },
  {
    category: 'otp',
    sender: 'CYBER-LAB',
    text: 'SMS STORM Demo Code: {{DEMO_OTP}} — Strictly fictional & unusable outside local simulator.',
  },
];

/**
 * Expand template placeholders safely for local simulation display.
 */
export function buildSimulatedMessage({ template, senderName, sequenceNo, randomize = false, category = 'custom' }) {
  const now = new Date();
  const timeStr = now.toISOString().substring(11, 19);

  let chosenSender = senderName || 'CYBER-DEMO';
  let chosenCategory = category || 'custom';
  let bodyText = template;

  if (randomize || !bodyText) {
    const pick = FICTIONAL_MESSAGES[(sequenceNo + crypto.randomInt(0, FICTIONAL_MESSAGES.length)) % FICTIONAL_MESSAGES.length];
    chosenSender = pick.sender;
    chosenCategory = pick.category;
    bodyText = pick.text;
  }

  const demoOtp = generateFictionalOtp();
  const rendered = bodyText
    .replaceAll('{{SEQ}}', String(sequenceNo).padStart(4, '0'))
    .replaceAll('{{DEMO_OTP}}', demoOtp)
    .replaceAll('{{TIME}}', timeStr);

  return {
    senderName: chosenSender,
    category: chosenCategory,
    body: rendered.slice(0, 360),
    deliveryStatus: 'SIM_DELIVERED',
    simLatencyMs: crypto.randomInt(1, 5),
  };
}
