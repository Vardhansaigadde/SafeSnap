export const REPORT_ROUTES = [
  {
    id: 'chakshu',
    label: 'Report on Chakshu',
    sublabel: 'Suspicious calls, SMS, or WhatsApp before money loss',
    href: 'https://sancharsaathi.gov.in/sfc',
    external: true,
    urgentWhenPaid: false,
  },
  {
    id: 'helpline_1930',
    label: 'Call 1930 Helpline',
    sublabel: 'Immediate cyber fraud response & transaction freeze',
    href: 'tel:1930',
    external: false,
    urgentWhenPaid: true,
  },
  {
    id: 'cybercrime_portal',
    label: 'File at cybercrime.gov.in',
    sublabel: 'National Cyber Crime Reporting Portal',
    href: 'https://cybercrime.gov.in',
    external: true,
    urgentWhenPaid: true,
  },
];

export const TACTIC_META = {
  urgency: {
    id: 'urgency',
    label: 'Artificial Urgency',
    bg: 'var(--color-warn-soft)',
    border: 'var(--color-warn-border)',
    text: 'var(--color-warn)',
    explanation:
      'Scammers create fake countdowns or same-day threats so you act before verifying with family or your bank.',
  },
  authority: {
    id: 'authority',
    label: 'Fake Authority',
    bg: 'var(--color-brand-indigo-soft)',
    border: 'var(--color-brand-indigo-border)',
    text: 'var(--color-brand-indigo)',
    explanation:
      'Impersonating CBI, Police, Customs, or RBI is a classic pressure tactic. Real officials never conduct "digital arrests" on video calls.',
  },
  payment_trap: {
    id: 'payment_trap',
    label: 'Payment / PIN Trap',
    bg: 'var(--color-scam-violet-soft)',
    border: 'var(--color-scam-violet-border)',
    text: 'var(--color-scam-violet)',
    explanation:
      'Legitimate jobs never charge fees, and entering a UPI PIN or scanning a QR code ALWAYS sends money—never receives it.',
  },
  extortion: {
    id: 'extortion',
    label: 'Extortion Threat',
    bg: 'var(--color-risk-soft)',
    border: 'var(--color-risk-border)',
    text: 'var(--color-risk)',
    explanation:
      'Threatening to leak photos or ruin your reputation unless you pay is extortion. Paying usually triggers repeat demands.',
  },
  remote_access: {
    id: 'remote_access',
    label: 'Remote Access / Link Trap',
    bg: 'var(--color-info-soft)',
    border: 'var(--color-info-border)',
    text: 'var(--color-info)',
    explanation:
      'Unknown APK links or screen-sharing apps (AnyDesk, TeamViewer) let attackers read OTPs and drain bank accounts.',
  },
};

export const SCAM_PLAYBOOKS = [
  {
    id: 'job',
    title: 'Fake Job & Task Scam',
    severity: 'high',
    summary:
      'Unsolicited remote job or prepaid task offers that ask for a registration fee, training fee, or refundable deposit.',
    signals: [
      {
        id: 'upfront_fee',
        tactic: 'payment_trap',
        label: 'Asks for registration, training, or refundable deposit before hiring',
        patterns: [
          'registration fee',
          'security deposit',
          'refundable deposit',
          'processing fee',
          'pay to unlock',
          'prepaid task',
        ],
      },
      {
        id: 'messaging_only_hr',
        tactic: 'payment_trap',
        label: 'Unsolicited work-from-home offer via WhatsApp or Telegram with high daily pay',
        patterns: [
          'part-time job',
          'work from home',
          'earn daily',
          'daily income',
          'telegram task',
          'like and subscribe',
          'rate products',
        ],
      },
      {
        id: 'urgency_offer',
        tactic: 'urgency',
        label: 'Pressures immediate payment to confirm an interview or slot',
        patterns: ['limited slots', 'confirm your slot', 'urgent hiring'],
      },
    ],
    actionsBeforePaid: [
      'Stop replying and do not pay any registration, task, or verification fee.',
      'Save screenshots of the message, sender phone number, Telegram handle, and UPI ID.',
      'Report the suspicious sender number or link on Chakshu (sancharsaathi.gov.in/sfc).',
    ],
    actionsAfterPaid: [
      'Call 1930 immediately with your UPI/bank transaction ID to request a freeze on the recipient account.',
      'Do NOT pay "one more fee" to withdraw stuck task earnings—that is a second trap.',
      'File a financial fraud complaint at cybercrime.gov.in with screenshots and payment receipts.',
      'Notify your bank branch or UPI app support right away and report the number on Chakshu.',
    ],
    dontDo: [
      'Do not send Aadhaar, PAN, selfie, or bank passbook photos to unverified recruiters.',
      'Do not install unknown APK files from job chats.',
    ],
  },
  {
    id: 'blackmail',
    title: 'Image Blackmail & Sextortion',
    severity: 'critical',
    summary:
      'Threatens to share real, edited, or morphed images with your contacts unless you pay ("pay to delete").',
    signals: [
      {
        id: 'pay_to_delete',
        tactic: 'extortion',
        label: 'Demands money to delete or withhold photos/videos',
        patterns: [
          'pay to delete',
          'send money or i will share',
          'send money or i share',
          'leak your photo',
          'leak your photos',
          'viral your',
          'send to your family',
          'send to your contacts',
        ],
      },
      {
        id: 'extortion_deadline',
        tactic: 'urgency',
        label: 'Short countdown or threat of immediate exposure',
        patterns: [
          'within 10 minutes',
          'within 30 minutes',
          'last warning',
          'pay immediately',
          'ruin your reputation',
          'morphed photo',
        ],
      },
    ],
    // Strict text-only guidance: no links to photo pages.
    actionsBeforePaid: [
      'Do NOT pay. Paying almost never leads to deletion and usually brings repeated demands.',
      'Stop replying, keep the chat intact, and save screenshots of the threat, profile URL, and payment ID.',
      'Lock down social media privacy settings and hide your friend/contact list.',
      'Call 1930 or submit a report at cybercrime.gov.in (you can also report the sender on Chakshu).',
    ],
    actionsAfterPaid: [
      'Stop sending any further money immediately—block further demands after saving evidence.',
      'Call 1930 right away with the payment transaction reference to try to hold the transferred funds.',
      'Preserve screenshots of every threat, bank/UPI receipt, and profile link without deleting the chat.',
      'File a formal report at cybercrime.gov.in and tell a trusted family member so you are not isolated.',
    ],
    dontDo: [
      'Do not transfer money, crypto, or gift cards hoping they will stop.',
      'Do not delete chat threads before saving screenshots and profile links.',
    ],
  },
  {
    id: 'digital_arrest',
    title: 'Fake "Digital Arrest" Call',
    severity: 'critical',
    summary:
      'Impersonates police, CBI, Customs, or RBI on video calls and demands isolation and money for "verification".',
    signals: [
      {
        id: 'fake_law_enforcement',
        tactic: 'authority',
        label: 'Claims police, CBI, Customs, RBI, or court placed you under digital arrest',
        patterns: [
          'digital arrest',
          'under arrest',
          'cbi officer',
          'cyber police',
          'narcotics bureau',
          'customs parcel',
          'illegal parcel',
          'arrest warrant',
        ],
      },
      {
        id: 'forced_isolation_payment',
        tactic: 'urgency',
        label: 'Demands staying on video call or transferring funds for verification',
        patterns: [
          'stay on video call',
          'do not disconnect',
          'rbi verification',
          'transfer to safe account',
          'money laundering case',
          'aadhaar linked to',
        ],
      },
    ],
    actionsBeforePaid: [
      'Hang up immediately. Indian law enforcement never conducts "digital arrests" over WhatsApp or Skype.',
      'Never transfer money for "verification", "bail", or a "safe RBI account".',
      'Tell a trusted family member right away—scammers rely on keeping you isolated.',
      'Report the caller number on Chakshu (sancharsaathi.gov.in/sfc) and save caller screenshots.',
    ],
    actionsAfterPaid: [
      'Disconnect the call immediately and call 1930 to report the fraudulent transfer.',
      'Contact your bank immediately to freeze outgoing transfers and secure your account.',
      'Save the caller number, fake warrant screenshots, and bank/UPI transfer receipts.',
      'File an urgent complaint at cybercrime.gov.in and inform a family member.',
    ],
    dontDo: [
      'Do not stay on the video call out of fear or share screen/OTPs.',
      'Do not move savings into any "verification account".',
    ],
  },
  {
    id: 'kyc',
    title: 'Fake KYC / Account Block Threat',
    severity: 'high',
    summary:
      'Warns your bank account, SIM, or electricity will be blocked today unless you click a link or install screen-sharing.',
    signals: [
      {
        id: 'account_suspension_threat',
        tactic: 'urgency',
        label: 'Threatens immediate bank, PAN, SIM, or utility disconnection',
        patterns: [
          'kyc expired',
          'update your kyc',
          'kyc pending',
          'account will be blocked',
          'sim will be blocked',
          'pan card update',
          'electricity will be disconnected',
        ],
      },
      {
        id: 'suspicious_link_or_app',
        tactic: 'remote_access',
        label: 'Pushes an unknown link, APK, or remote-access app',
        patterns: ['click the link', 'anydesk', 'teamviewer', 'quicksupport', 'download apk'],
      },
    ],
    actionsBeforePaid: [
      'Do not click links in unsolicited SMS/WhatsApp messages or install screen-sharing apps.',
      'Verify account status only inside your official bank or telecom app.',
      'Report the scam SMS/number on Chakshu (sancharsaathi.gov.in/sfc).',
    ],
    actionsAfterPaid: [
      'Uninstall any remote-access app (AnyDesk/TeamViewer/QuickSupport) or unknown APK immediately.',
      'Call 1930 and your bank helpline immediately to block cards, netbanking, and UPI.',
      'Change banking passwords from a clean device and file a complaint at cybercrime.gov.in.',
    ],
    dontDo: ['Do not share OTPs, ATM PIN, CVV, or screen-sharing codes.'],
  },
  {
    id: 'upi_qr',
    title: 'UPI Collect / QR "Receive Money" Scam',
    severity: 'high',
    summary:
      'Claims you must scan a QR code or enter your UPI PIN to receive a refund, cashback, or buyer payment.',
    signals: [
      {
        id: 'pin_to_receive',
        tactic: 'payment_trap',
        label: 'Claims scanning a QR code or entering UPI PIN is needed to receive money',
        patterns: [
          'scan qr to receive',
          'scan this qr',
          'enter upi pin to receive',
          'enter pin to get',
          'approve collect request',
          'accept payment request',
          'cashback claim',
          'olx buyer',
        ],
      },
    ],
    actionsBeforePaid: [
      'Cancel the request immediately. Entering a UPI PIN ALWAYS sends money out—never receives it.',
      'Block the sender and save screenshots of the QR code, UPI ID, and chat.',
      'Report the scammer number on Chakshu (sancharsaathi.gov.in/sfc).',
    ],
    actionsAfterPaid: [
      'Call 1930 immediately with the UPI transaction ID (UTR) to flag the fraud trail.',
      'Report the unauthorized/fraudulent collect inside your UPI app and at your bank.',
      'Submit screenshots of the QR/collect request and UTR at cybercrime.gov.in.',
    ],
    dontDo: [
      'Never enter your UPI PIN or approve a collect request to "receive" money.',
    ],
  },
];

export const SAMPLE_CHIPS = [
  {
    id: 'job_chip',
    label: 'Fake Job Fee',
    text: 'Urgent hiring! Part-time job work from home, earn daily income ₹3,500. Pay a refundable registration fee to confirm your slot on Telegram.',
  },
  {
    id: 'blackmail_chip',
    label: '"Pay to Delete" Blackmail',
    text: 'Pay to delete your photo within 30 minutes or I will leak your photos and send to your family and contacts. Last warning!',
  },
  {
    id: 'digital_arrest_chip',
    label: 'Digital Arrest Call',
    text: 'This is CBI officer. Your Aadhaar linked to an illegal parcel in a money laundering case. You are under digital arrest—stay on video call for RBI verification.',
  },
  {
    id: 'kyc_chip',
    label: 'KYC Block Threat',
    text: 'Your KYC expired and account will be blocked today. Click the link and install AnyDesk to update your KYC.',
  },
  {
    id: 'upi_chip',
    label: 'UPI / QR Trap',
    text: 'OLX buyer sent payment: scan QR to receive ₹4,000 and enter UPI PIN to receive refund immediately.',
  },
  {
    id: 'benign_chip',
    label: 'Normal Message (No Red Flags)',
    text: 'Hi, our team meeting is moved to 4:30 PM tomorrow in Room 204. Please bring your project notes.',
  },
];

export const MOCK_OCR_SAMPLE =
  'URGENT: Your KYC expired and account will be blocked tonight. Click the link or install AnyDesk to verify immediately.';

export const MOCK_TRANSCRIPT_SAMPLE =
  'This is CBI officer calling about an illegal parcel. Your Aadhaar linked to a money laundering case. You are under digital arrest, stay on video call for RBI verification.';

export const FAMILY_CARD_RULES = [
  'Pause for 2 minutes before paying, scanning a QR code, or clicking any urgent link.',
  'There is NO such thing as a "digital arrest" on WhatsApp, Skype, or phone/video calls.',
  'You NEVER enter a UPI PIN or scan a QR code to receive money.',
  'Never pay blackmailers ("pay to delete" photos)—stop replying and save screenshots.',
  'Legitimate employers never ask for a registration or task deposit before hiring.',
];

export function buildFamilyCardText() {
  return [
    'SAFESNAP FAMILY CYBER SAFETY CARD',
    '1. Pause 2 minutes before paying or clicking urgent links.',
    '2. Digital Arrest on WhatsApp/video call is ALWAYS a scam.',
    '3. Never enter a UPI PIN or scan a QR code to receive money.',
    '4. Never pay blackmailers — save screenshots and call 1930.',
    '5. Legitimate jobs never charge registration or task fees.',
    'Help: Call 1930 | https://cybercrime.gov.in | Chakshu: https://sancharsaathi.gov.in/sfc',
  ].join('\n');
}

const SEVERITY_RANK = { critical: 3, high: 2, medium: 1, low: 0 };

export function buildMockScamAnalysis(text, { alreadyPaid = false } = {}) {
  if (typeof text !== 'string' || !text.trim()) {
    throw new Error('Please paste text, upload a screenshot/recording, or pick a sample chip.');
  }

  const normalized = text.trim().toLowerCase().replace(/\s+/g, ' ');
  const matchedPlaybooks = [];
  const tacticMatches = [];
  const seenPhrases = new Set();

  for (const playbook of SCAM_PLAYBOOKS) {
    const matchedSignals = [];
    for (const signal of playbook.signals) {
      const hits = signal.patterns.filter((p) => normalized.includes(p.toLowerCase()));
      if (hits.length > 0) {
        for (const phrase of hits) {
          if (!seenPhrases.has(phrase.toLowerCase())) {
            seenPhrases.add(phrase.toLowerCase());
            const meta = TACTIC_META[signal.tactic] || TACTIC_META.urgency;
            tacticMatches.push({
              phrase,
              tactic: meta.id,
              tacticLabel: meta.label,
              explanation: meta.explanation,
            });
          }
        }
        matchedSignals.push({
          id: signal.id,
          tactic: signal.tactic,
          label: signal.label,
          matched_terms: hits,
        });
      }
    }

    if (matchedSignals.length > 0) {
      const totalTerms = matchedSignals.reduce(
        (sum, s) => sum + s.matched_terms.length,
        0
      );
      matchedPlaybooks.push({
        id: playbook.id,
        title: playbook.title,
        severity: playbook.severity,
        summary: playbook.summary,
        score: matchedSignals.length * 10 + totalTerms,
        matched_signals: matchedSignals,
        actions: alreadyPaid
          ? playbook.actionsAfterPaid
          : playbook.actionsBeforePaid,
        dont_do: playbook.dontDo,
      });
    }
  }

  matchedPlaybooks.sort(
    (a, b) =>
      (SEVERITY_RANK[b.severity] || 0) - (SEVERITY_RANK[a.severity] || 0) ||
      b.score - a.score
  );

  const top = matchedPlaybooks[0];
  let pressureScore = 8;
  if (top) {
    const base = top.severity === 'critical' ? 68 : 48;
    pressureScore = Math.min(100, base + tacticMatches.length * 7);
  }
  if (alreadyPaid) {
    pressureScore = Math.max(pressureScore, 88);
  }

  let riskLevel = 'none';
  if (alreadyPaid || top?.severity === 'critical') {
    riskLevel = 'critical';
  } else if (matchedPlaybooks.length > 0) {
    riskLevel = top.matched_signals.length >= 2 ? 'high' : 'medium';
  }

  const flagged = matchedPlaybooks.length > 0 || Boolean(alreadyPaid);
  const defaultActions = alreadyPaid
    ? [
        'Call 1930 immediately and ask your bank/UPI app to freeze the transaction trail.',
        'Save all payment receipts, UTR numbers, screenshots, and sender details.',
        'File a complaint at cybercrime.gov.in and report the sender on Chakshu.',
      ]
    : [
        'No known scam pattern matched, but this does NOT prove the message is safe.',
        'Verify any request independently using an official app or known phone number.',
        'If anything still feels suspicious, report the sender on Chakshu (sancharsaathi.gov.in/sfc).',
      ];

  return {
    is_mock: true,
    flagged,
    already_paid: Boolean(alreadyPaid),
    pressure_score: pressureScore,
    risk_level: riskLevel,
    input_text: text,
    tactics: tacticMatches,
    matched_playbooks: matchedPlaybooks,
    actions: top ? top.actions : defaultActions,
    report_routes: REPORT_ROUTES,
    no_red_flags_note:
      'No known red flags were detected in this text. This does NOT prove the message is safe—scammers change wording often, so always verify independently.',
  };
}
