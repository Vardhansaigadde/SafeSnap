/**
 * Multilingual UI strings for SafeSnap (EN / TE / HI).
 * Aligned strictly with docs/CLAIMS.md.
 */

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'EN', nativeName: 'English' },
  { code: 'te', label: 'TE', nativeName: 'తెలుగు' },
  { code: 'hi', label: 'HI', nativeName: 'हिन्दी' },
];

export const TRANSLATIONS = {
  en: {
    brandName: 'SafeSnap',
    brandTag: 'Photo provenance and scam check',
    skipToMain: 'Skip to main content',
    languageLabel: 'Select language',
    privacyButtonLabel: 'Privacy and data handling',
    homeAriaLabel: 'SafeSnap home',
    tabs: {
      photo: 'Photo Protection',
      scam: 'Scam Check',
    },
    demoBanner: {
      badge: 'Demo mode',
      text: 'Previewing local sample data. Connect your FastAPI server to run live analysis.',
      apiLabel: 'API',
      localFallback: 'local /api proxy',
    },
    home: {
      eyebrow: 'Personal safety toolkit',
      title: 'Protect your photos. Check scam pressure.',
      subtitle:
        'Remove GPS tags before sharing and screen suspicious texts without storing victim data.',
      openTool: 'Open tool',
      photoCard: {
        badge: 'Photo module',
        title: 'Photo Protection',
        description:
          'Strip EXIF location, test open-source edit resistance, and export an Evidence Pack.',
        highlights: ['Strip EXIF GPS', 'Before and after view', 'Evidence PDF'],
      },
      scamCard: {
        badge: 'Fraud guard',
        title: 'Scam Check',
        description:
          'Inspect texts, screenshots, or call audio for coercion tactics and get 1930 reporting steps.',
        highlights: ['Pressure gauge', 'Action playbook', '1930 and Chakshu'],
      },
    },
    moduleShell: {
      backHome: 'Back to Home',
      mockNotice: 'Task 1 App Shell — interactive mock preview only.',
      photoPlaceholderTitle: 'Photo Protection Workspace',
      photoPlaceholderBody:
        'Upload, camera capture, before/after comparison, measured report, Source Finder, and Evidence PDF controls will live here.',
      scamPlaceholderTitle: 'Scam Check Workspace',
      scamPlaceholderBody:
        'Message paste, screenshot OCR, call recording upload, pressure meter, playbook card, and family card will live here.',
    },
    privacySheet: {
      title: 'Privacy & Data Handling',
      subtitle: 'Built to minimize data exposure during demos and real use.',
      closeLabel: 'Close privacy sheet',
      points: [
        'Only consenting test photos and harmless edit prompts are used.',
        'Uploaded files are deleted on the server after processing; image content is never logged.',
        'No real victim data is stored in the browser or committed to the repository.',
        'Photo Protection and Scam Check stay cleanly separated.',
      ],
    },
    footer: {
      heading: 'Known Limits & Honest Scope',
      summary:
        'SafeSnap makes AI edits harder on tested open-source editors and shows measured results, including where protection fails.',
      limits: [
        'Protection is model-specific and weakened by JPEG compression, resizing, screenshots, and denoisers.',
        'Closed models (ChatGPT, etc.) are not targeted and are not expected to be affected.',
        'Provenance and Source Finder provide supporting evidence and confidence, not legal proof.',
      ],
      helplineLabel: 'Victim support & reporting:',
      helplineNumber: '1930',
      cybercrimeLabel: 'cybercrime.gov.in',
      chakshuLabel: 'Chakshu (sancharsaathi.gov.in/sfc)',
    },
    // Backward-compatible keys used by photo/scam sub-modules
    photoNav: {
      upload: 'Upload',
      camera: 'Camera',
      report: 'Report',
      finder: 'Source Finder',
      evidence: 'Evidence',
    },
    scamNav: {
      check: 'Check',
      result: 'Result',
    },
    photo: {
      uploadTitle: 'Protect a photo before sharing',
      protectBtn: 'Protect Photo',
      cameraBtn: 'Use Camera',
      sampleBtn: 'View Sample Report',
      evidenceBtn: 'Download Evidence PDF',
    },
    scam: {
      checkTitle: 'Check a suspicious message, screenshot, or call',
      alreadyPaidLabel: 'Have I already paid or shared an OTP?',
      alreadyPaidHint:
        'Turn this on if money was sent, a QR/PIN was used, or OTP/remote access was shared.',
      analyzeBtn: 'Analyze Risk',
      showFamilyBtn: 'Show Family Card',
      hideFamilyBtn: 'Hide Family Card',
    },
  },
  te: {
    brandName: 'SafeSnap',
    brandTag: 'ఫోటో రుజువు మరియు స్కామ్ తనిఖీ',
    skipToMain: 'ప్రధాన కంటెంట్‌కు వెళ్ళండి',
    languageLabel: 'భాషను ఎంచుకోండి',
    privacyButtonLabel: 'గోప్యత మరియు డేటా వివరాలు',
    homeAriaLabel: 'SafeSnap హోమ్',
    tabs: {
      photo: 'ఫోటో రక్షణ',
      scam: 'స్కామ్ తనిఖీ',
    },
    demoBanner: {
      badge: 'డెమో మోడ్',
      text: 'ప్రస్తుతం మాక్ డేటా మాత్రమే చూపబడుతోంది. లైవ్ బ్యాకెండ్ సర్వర్ ఇంకా కనెక్ట్ కాలేదు.',
      apiLabel: 'API చిరునామా',
      localFallback: 'స్థానిక /api ప్రాక్సీ',
    },
    home: {
      eyebrow: 'డిజిటల్ భద్రతా సాధనం',
      title: 'మీ ఫోటోలను రక్షించండి, అనుమానాస్పద సందేశాలను తనిఖీ చేయండి',
      subtitle:
        'SafeSnap పరీక్షించిన ఓపెన్-సోర్స్ ఎడిటర్లలో AI మార్పులను కష్టతరం చేస్తుంది, మూల హాష్‌లను నమోదు చేస్తుంది మరియు స్కామ్ సంకేతాలను చూపుతుంది.',
      openTool: 'సాధనం తెరవండి',
      photoCard: {
        badge: 'ఫోటో మాడ్యూల్',
        title: 'ఫోటో రక్షణ',
        description:
          'EXIF లొకేషన్ డేటాను తొలగించండి, ప్రయోగాత్మక రక్షణను వర్తింపజేయండి, ఎక్కడ రక్షణ బలహీనపడుతుందో నివేదికలో చూడండి.',
        highlights: ['EXIF & GPS తొలగింపు', 'SHA-256 + టైమ్‌స్టాంప్', 'నిజాయితీ JPEG రిపోర్ట్'],
      },
      scamCard: {
        badge: 'స్కామ్ మాడ్యూల్',
        title: 'స్కామ్ తనిఖీ',
        description:
          'డిజిటల్ అరెస్ట్, నకిలీ ఉద్యోగ ఫీజులు, ఫోటో బ్లాక్‌మెయిల్, KYC బెదిరింపులు మరియు UPI/QR మోసాల కోసం సందేశాలను తనిఖీ చేయండి.',
        highlights: ['ఒత్తిడి సంకేతాల తనిఖీ', 'దశలవారీ సూచనలు', '1930 & చక్షు మార్గదర్శకం'],
      },
    },
    moduleShell: {
      backHome: 'హోమ్‌కు తిరిగి వెళ్ళండి',
      mockNotice: 'Task 1 యాప్ షెల్ — మాక్ ప్రివ్యూ మాత్రమే.',
      photoPlaceholderTitle: 'ఫోటో రక్షణ వర్క్‌స్పేస్',
      photoPlaceholderBody:
        'ఫోటో అప్‌లోడ్, కెమెరా, ముందు/తర్వాత స్లైడర్, రిపోర్ట్, సోర్స్ ఫైండర్ మరియు ఎవిడెన్స్ PDF ఇక్కడ ఉంటాయి.',
      scamPlaceholderTitle: 'స్కామ్ తనిఖీ వర్క్‌స్పేస్',
      scamPlaceholderBody:
        'మెసేజ్ పేస్ట్, స్క్రీన్‌షాట్ OCR, కాల్ రికార్డింగ్ అప్‌లోడ్, ప్రెజర్ మీటర్ మరియు ఫ్యామిలీ కార్డ్ ఇక్కడ ఉంటాయి.',
    },
    privacySheet: {
      title: 'గోప్యత & డేటా విధానం',
      subtitle: 'డేటా సేకరణను కనిష్టంగా ఉంచేలా రూపొందించబడింది.',
      closeLabel: 'గోప్యతా విండో మూసివేయండి',
      points: [
        'సమ్మతి ఉన్న పరీక్షా ఫోటోలు మాత్రమే ఉపయోగించబడతాయి.',
        'ప్రాసెసింగ్ తర్వాత అప్‌లోడ్ చేసిన ఫైళ్లు తొలగించబడతాయి; ఫోటో కంటెంట్ లాగ్ చేయబడదు.',
        'నిజమైన బాధితుల డేటా బ్రౌజర్‌లో లేదా కోడ్‌లో సేవ్ చేయబడదు.',
        'ఫోటో రక్షణ మరియు స్కామ్ తనిఖీ వేర్వేరుగా ఉంటాయి.',
      ],
    },
    footer: {
      heading: 'తెలిసిన పరిమితులు & నిజాయితీ వివరాలు',
      summary:
        'SafeSnap పరీక్షించిన ఓపెన్-సోర్స్ ఎడిటర్లలో AI మార్పులను కష్టతరం చేస్తుంది మరియు రక్షణ ఎక్కడ విఫలమవుతుందో చూపుతుంది.',
      limits: [
        'JPEG కంప్రెషన్, రీసైజింగ్, స్క్రీన్‌షాట్లు మరియు డీనోయిజర్ల వల్ల రక్షణ బలహీనపడుతుంది.',
        'ChatGPT వంటి క్లోజ్డ్ మోడల్స్‌పై ఇది పనిచేయదు.',
        'సాక్ష్యం మరియు సోర్స్ ఫైండర్ సహాయక ఆధారాలు మాత్రమే, చట్టపరమైన రుజువు కాదు.',
      ],
      helplineLabel: 'సహాయం & ఫిర్యాదు:',
      helplineNumber: '1930',
      cybercrimeLabel: 'cybercrime.gov.in',
      chakshuLabel: 'చక్షు (sancharsaathi.gov.in/sfc)',
    },
    photoNav: {
      upload: 'అప్‌లోడ్',
      camera: 'కెమెరా',
      report: 'రిపోర్ట్',
      finder: 'సోర్స్ ఫైండర్',
      evidence: 'సాక్ష్యం PDF',
    },
    scamNav: {
      check: 'తనిఖీ',
      result: 'ఫలితం',
    },
    photo: {
      uploadTitle: 'షేర్ చేసే ముందు ఫోటోను రక్షించండి',
      protectBtn: 'ఫోటో రక్షించండి',
      cameraBtn: 'కెమెరా ఉపయోగించండి',
      sampleBtn: 'నమూనా రిపోర్ట్ చూడండి',
      evidenceBtn: 'సాక్ష్యం PDF డౌన్‌లోడ్ చేయండి',
    },
    scam: {
      checkTitle: 'అనుమానాస్పద మెసేజ్, స్క్రీన్‌షాట్ లేదా కాల్ తనిఖీ చేయండి',
      alreadyPaidLabel: 'నేను ఇప్పటికే డబ్బు పంపించానా లేదా OTP షేర్ చేశానా?',
      alreadyPaidHint:
        'డబ్బు పంపి ఉంటే, QR/PIN వాడి ఉంటే, లేదా OTP షేర్ చేసి ఉంటే దీన్ని ఆన్ చేయండి.',
      analyzeBtn: 'రిస్క్ తనిఖీ చేయండి',
      showFamilyBtn: 'కుటుంబ కార్డ్ చూపించు',
      hideFamilyBtn: 'కుటుంబ కార్డ్ దాచు',
    },
  },
  hi: {
    brandName: 'SafeSnap',
    brandTag: 'फोटो प्रमाण और स्कैम जांच',
    skipToMain: 'मुख्य सामग्री पर जाएं',
    languageLabel: 'भाषा चुनें',
    privacyButtonLabel: 'गोपनीयता और डेटा नीति',
    homeAriaLabel: 'SafeSnap होम',
    tabs: {
      photo: 'फोटो सुरक्षा',
      scam: 'स्कैम जांच',
    },
    demoBanner: {
      badge: 'डेमो मोड',
      text: 'अभी केवल मॉक डेटा दिखाया जा रहा है। लाइव बैकएंड सेवा अभी कनेक्ट नहीं है।',
      apiLabel: 'कॉन्फ़िगर किया गया API',
      localFallback: 'लोकल /api प्रॉक्सी',
    },
    home: {
      eyebrow: 'ईमानदार डिजिटल सुरक्षा टूलकिट',
      title: 'अपनी फोटो सुरक्षित करें और संदिग्ध संदेश जांचें',
      subtitle:
        'SafeSnap जांचे गए ओपन-सोर्स एडिटर पर AI बदलाव को कठिन बनाता है, मूल हैश दर्ज करता है, और ज्ञात स्कैम संकेतों की पहचान करता है।',
      openTool: 'टूल खोलें',
      photoCard: {
        badge: 'फोटो मॉड्यूल',
        title: 'फोटो सुरक्षा',
        description:
          'EXIF लोकेशन हटाएं, प्रयोगात्मक सुरक्षा लागू करें, जहाँ सुरक्षा कमजोर पड़ती है वह स्पष्ट रिपोर्ट में देखें और साक्ष्य पैक बनाएं।',
        highlights: ['EXIF और GPS हटाना', 'SHA-256 + टाइमस्टैम्प', 'ईमानदार JPEG रिपोर्ट'],
      },
      scamCard: {
        badge: 'स्कैम मॉड्यूल',
        title: 'स्कैम जांच',
        description:
          'डिजिटल अरेस्ट, नकली नौकरी शुल्क, फोटो ब्लैकमेल, KYC धमकी और UPI/QR जाल के लिए संदेश जांचें।',
        highlights: ['दबाव संकेत जांच', 'तुरंत कदम प्लेबुक', '1930 और चक्षु मार्गदर्शन'],
      },
    },
    moduleShell: {
      backHome: 'होम पर वापस जाएं',
      mockNotice: 'Task 1 ऐप शेल — केवल मॉक प्रीव्यू।',
      photoPlaceholderTitle: 'फोटो सुरक्षा कार्यक्षेत्र',
      photoPlaceholderBody:
        'अपलोड, कैमरा, पहले/बाद स्लाइडर, रिपोर्ट, सोर्स फाइंडर और साक्ष्य PDF विकल्प यहाँ जुड़ेंगे।',
      scamPlaceholderTitle: 'स्कैम जांच कार्यक्षेत्र',
      scamPlaceholderBody:
        'संदेश पेस्ट, स्क्रीनशॉट OCR, कॉल रिकॉर्डिंग अपलोड, प्रेशर मीटर और परिवार कार्ड यहाँ जुड़ेंगे।',
    },
    privacySheet: {
      title: 'गोपनीयता और डेटा सुरक्षा',
      subtitle: 'डेटा संग्रह को न्यूनतम रखने के लिए डिज़ाइन किया गया।',
      closeLabel: 'गोपनीयता शीट बंद करें',
      points: [
        'केवल सहमति वाली परीक्षण फोटो उपयोग की जाती हैं।',
        'प्रोसेसिंग के बाद अपलोड फ़ाइलें हटा दी जाती हैं; छवि सामग्री लॉग नहीं की जाती।',
        'कोई वास्तविक पीड़ित डेटा ब्राउज़र या रिपॉज़िटरी में सहेजा नहीं जाता।',
        'फोटो सुरक्षा और स्कैम जांच पूरी तरह अलग रखे गए हैं।',
      ],
    },
    footer: {
      heading: 'ज्ञात सीमाएं और ईमानदार दायरा',
      summary:
        'SafeSnap जांचे गए ओपन-सोर्स एडिटर पर AI बदलाव को कठिन बनाता है और जहाँ सुरक्षा विफल होती है वह दिखाता है।',
      limits: [
        'JPEG कम्प्रेशन, रीसाइज़, स्क्रीनशॉट और डीनॉइज़र से सुरक्षा कमजोर पड़ती है।',
        'ChatGPT जैसे क्लोज़्ड मॉडल लक्षित नहीं हैं और प्रभावित होने की उम्मीद नहीं है।',
        'साक्ष्य और सोर्स फाइंडर सहायक प्रमाण देते हैं, कानूनी प्रमाण नहीं।',
      ],
      helplineLabel: 'पीड़ित सहायता और रिपोर्टिंग:',
      helplineNumber: '1930',
      cybercrimeLabel: 'cybercrime.gov.in',
      chakshuLabel: 'चक्षु (sancharsaathi.gov.in/sfc)',
    },
    photoNav: {
      upload: 'अपलोड',
      camera: 'कैमरा',
      report: 'रिपोर्ट',
      finder: 'सोर्स फाइंडर',
      evidence: 'साक्ष्य PDF',
    },
    scamNav: {
      check: 'जांच',
      result: 'परिणाम',
    },
    photo: {
      uploadTitle: 'साझा करने से पहले फोटो सुरक्षित करें',
      protectBtn: 'फोटो सुरक्षित करें',
      cameraBtn: 'कैमरा उपयोग करें',
      sampleBtn: 'सैंपल रिपोर्ट देखें',
      evidenceBtn: 'साक्ष्य PDF डाउनलोड करें',
    },
    scam: {
      checkTitle: 'संदिग्ध संदेश, स्क्रीनशॉट या कॉल जांचें',
      alreadyPaidLabel: 'क्या मैंने पहले ही पैसे भेज दिए हैं या OTP साझा किया है?',
      alreadyPaidHint:
        'यदि पैसे भेज दिए गए हैं, QR/PIN उपयोग हुआ है, या OTP साझा हुआ है तो इसे चालू करें।',
      analyzeBtn: 'जोखिम जांचें',
      showFamilyBtn: 'परिवार कार्ड दिखाएं',
      hideFamilyBtn: 'परिवार कार्ड छुपाएं',
    },
  },
};

export function getMessages(lang = 'en') {
  return TRANSLATIONS[lang] || TRANSLATIONS.en;
}
