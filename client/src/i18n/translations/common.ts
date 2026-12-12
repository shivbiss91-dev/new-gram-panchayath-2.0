import type { TranslationTable } from '../languages';

/** Shared strings: navigation, statuses, priorities, categories and app chrome. */
export const common: TranslationTable = {
  // ---- Language switcher ----
  'lang.label': { en: 'Language', hi: 'भाषा', mr: 'भाषा', kn: 'ಭಾಷೆ', ta: 'மொழி', te: 'భాష', ml: 'ഭാഷ' },

  // ---- Branding / chrome ----
  'app.gramPanchayat': { en: 'GRAM PANCHAYAT', hi: 'ग्राम पंचायत', mr: 'ग्रामपंचायत', kn: 'ಗ್ರಾಮ ಪಂಚಾಯತ್', ta: 'கிராம ஊராட்சி', te: 'గ్రామ పంచాయతీ', ml: 'ഗ്രാമപഞ്ചായത്ത്' },
  'app.citizenPortal': { en: 'CITIZEN PORTAL', hi: 'नागरिक पोर्टल', mr: 'नागरिक पोर्टल', kn: 'ನಾಗರಿಕ ಪೋರ್ಟಲ್', ta: 'குடிமக்கள் இணையதளம்', te: 'పౌర పోర్టల్', ml: 'പൗര പോർട്ടൽ' },
  'app.fieldInspector': { en: 'FIELD INSPECTOR', hi: 'क्षेत्र निरीक्षक', mr: 'क्षेत्र निरीक्षक', kn: 'ಕ್ಷೇತ್ರ ನಿರೀಕ್ಷಕ', ta: 'கள ஆய்வாளர்', te: 'క్షేత్ర తనిఖీ అధికారి', ml: 'ഫീൽഡ് ഇൻസ്പെക്ടർ' },
  'app.adminConsole': { en: 'ADMIN CONSOLE', hi: 'प्रशासन कंसोल', mr: 'प्रशासन कन्सोल', kn: 'ಆಡಳಿತ ಕನ್ಸೋಲ್', ta: 'நிர்வாக கன்சோல்', te: 'పరిపాలన కన్సోల్', ml: 'അഡ്മിൻ കൺസോൾ' },
  'app.loading': { en: 'Loading Gram Panchayat Portal...', hi: 'ग्राम पंचायत पोर्टल लोड हो रहा है...', mr: 'ग्रामपंचायत पोर्टल लोड होत आहे...', kn: 'ಗ್ರಾಮ ಪಂಚಾಯತ್ ಪೋರ್ಟಲ್ ಲೋಡ್ ಆಗುತ್ತಿದೆ...', ta: 'கிராம ஊராட்சி இணையதளம் ஏற்றப்படுகிறது...', te: 'గ్రామ పంచాయతీ పోర్టల్ లోడ్ అవుతోంది...', ml: 'ഗ്രാമപഞ്ചായത്ത് പോർട്ടൽ ലോഡ് ചെയ്യുന്നു...' },
  'app.openSidebar': { en: 'Open sidebar', hi: 'साइडबार खोलें', mr: 'साइडबार उघडा', kn: 'ಸೈಡ್‌ಬಾರ್ ತೆರೆಯಿರಿ', ta: 'பக்கப்பட்டியைத் திற', te: 'సైడ్‌బార్ తెరవండి', ml: 'സൈഡ്ബാർ തുറക്കുക' },

  // ---- Sidebar section headings ----
  'nav.section.services': { en: 'Services', hi: 'सेवाएँ', mr: 'सेवा', kn: 'ಸೇವೆಗಳು', ta: 'சேவைகள்', te: 'సేవలు', ml: 'സേവനങ്ങൾ' },
  'nav.section.fieldOps': { en: 'Field Operations', hi: 'क्षेत्रीय कार्य', mr: 'क्षेत्रीय कामकाज', kn: 'ಕ್ಷೇತ್ರ ಕಾರ್ಯಾಚರಣೆ', ta: 'களப் பணிகள்', te: 'క్షేత్ర కార్యకలాపాలు', ml: 'ഫീൽഡ് പ്രവർത്തനങ്ങൾ' },
  'nav.section.admin': { en: 'Administration', hi: 'प्रशासन', mr: 'प्रशासन', kn: 'ಆಡಳಿತ', ta: 'நிர்வாகம்', te: 'పరిపాలన', ml: 'ഭരണം' },

  // ---- Citizen / staff navigation ----
  'nav.dashboard': { en: 'Dashboard', hi: 'डैशबोर्ड', mr: 'डॅशबोर्ड', kn: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್', ta: 'முகப்பு பலகை', te: 'డాష్‌బోర్డ్', ml: 'ഡാഷ്ബോർഡ്' },
  'nav.submitComplaint': { en: 'Submit Complaint', hi: 'शिकायत दर्ज करें', mr: 'तक्रार नोंदवा', kn: 'ದೂರು ಸಲ್ಲಿಸಿ', ta: 'புகார் அளிக்கவும்', te: 'ఫిర్యాదు చేయండి', ml: 'പരാതി നൽകുക' },
  'nav.myComplaints': { en: 'My Complaints', hi: 'मेरी शिकायतें', mr: 'माझ्या तक्रारी', kn: 'ನನ್ನ ದೂರುಗಳು', ta: 'எனது புகார்கள்', te: 'నా ఫిర్యాదులు', ml: 'എന്റെ പരാതികൾ' },
  'nav.gramSureIssues': { en: 'GramSure Issues', hi: 'GramSure समस्याएँ', mr: 'GramSure समस्या', kn: 'GramSure ಸಮಸ್ಯೆಗಳು', ta: 'GramSure பிரச்சினைகள்', te: 'GramSure సమస్యలు', ml: 'GramSure പ്രശ്നങ്ങൾ' },
  'nav.trackComplaint': { en: 'Track Complaint', hi: 'शिकायत ट्रैक करें', mr: 'तक्रारीचा मागोवा घ्या', kn: 'ದೂರು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ', ta: 'புகாரைக் கண்காணிக்கவும்', te: 'ఫిర్యాదును ట్రాక్ చేయండి', ml: 'പരാതി ട്രാക്ക് ചെയ്യുക' },
  'nav.notifications': { en: 'Notifications', hi: 'सूचनाएँ', mr: 'सूचना', kn: 'ಅಧಿಸೂಚನೆಗಳು', ta: 'அறிவிப்புகள்', te: 'నోటిఫికేషన్లు', ml: 'അറിയിപ്പുകൾ' },
  'nav.profileSettings': { en: 'Profile Settings', hi: 'प्रोफ़ाइल सेटिंग्स', mr: 'प्रोफाइल सेटिंग्ज', kn: 'ಪ್ರೊಫೈಲ್ ಸೆಟ್ಟಿಂಗ್‌ಗಳು', ta: 'சுயவிவர அமைப்புகள்', te: 'ప్రొఫైల్ సెట్టింగ్‌లు', ml: 'പ്രൊഫൈൽ ക്രമീകരണങ്ങൾ' },
  'nav.fieldInspections': { en: 'Field Inspections', hi: 'क्षेत्र निरीक्षण', mr: 'क्षेत्र तपासणी', kn: 'ಸ್ಥಳ ಪರಿಶೀಲನೆಗಳು', ta: 'கள ஆய்வுகள்', te: 'క్షేత్ర తనిఖీలు', ml: 'ഫീൽഡ് പരിശോധനകൾ' },
  'nav.communityPortal': { en: 'Community Portal', hi: 'सामुदायिक पोर्टल', mr: 'सामुदायिक पोर्टल', kn: 'ಸಮುದಾಯ ಪೋರ್ಟಲ್', ta: 'சமூக இணையதளம்', te: 'కమ్యూనిటీ పోర్టల్', ml: 'കമ്മ്യൂണിറ്റി പോർട്ടൽ' },
  'nav.signOut': { en: 'Sign Out', hi: 'साइन आउट', mr: 'बाहेर पडा', kn: 'ಸೈನ್ ಔಟ್', ta: 'வெளியேறு', te: 'సైన్ అవుట్', ml: 'സൈൻ ഔട്ട്' },

  // ---- Admin navigation ----
  'nav.allComplaints': { en: 'All Complaints', hi: 'सभी शिकायतें', mr: 'सर्व तक्रारी', kn: 'ಎಲ್ಲಾ ದೂರುಗಳು', ta: 'அனைத்து புகார்கள்', te: 'అన్ని ఫిర్యాదులు', ml: 'എല്ലാ പരാതികളും' },
  'nav.assignWork': { en: 'Assign Work', hi: 'कार्य सौंपें', mr: 'काम सोपवा', kn: 'ಕೆಲಸ ನಿಯೋಜಿಸಿ', ta: 'பணி ஒதுக்கீடு', te: 'పని కేటాయించండి', ml: 'ജോലി ഏൽപ്പിക്കുക' },
  'nav.reportsExport': { en: 'Reports & Export', hi: 'रिपोर्ट और निर्यात', mr: 'अहवाल व निर्यात', kn: 'ವರದಿಗಳು ಮತ್ತು ರಫ್ತು', ta: 'அறிக்கைகள் & ஏற்றுமதி', te: 'నివేదికలు & ఎగుమతి', ml: 'റിപ്പോർട്ടുകളും എക്സ്പോർട്ടും' },
  'nav.analytics': { en: 'Analytics', hi: 'विश्लेषण', mr: 'विश्लेषण', kn: 'ವಿಶ್ಲೇಷಣೆ', ta: 'பகுப்பாய்வு', te: 'విశ్లేషణ', ml: 'വിശകലനം' },
  'nav.citizensDirectory': { en: 'Citizens Directory', hi: 'नागरिक निर्देशिका', mr: 'नागरिक निर्देशिका', kn: 'ನಾಗರಿಕರ ಪಟ್ಟಿ', ta: 'குடிமக்கள் பட்டியல்', te: 'పౌరుల జాబితా', ml: 'പൗര ഡയറക്ടറി' },
  'nav.adminProfile': { en: 'Admin Profile', hi: 'प्रशासक प्रोफ़ाइल', mr: 'प्रशासक प्रोफाइल', kn: 'ಆಡಳಿತಗಾರರ ಪ್ರೊಫೈಲ್', ta: 'நிர்வாகி சுயவிவரம்', te: 'అడ్మిన్ ప్రొఫైల్', ml: 'അഡ്മിൻ പ്രൊഫൈൽ' },

  // ---- Mobile bottom navigation ----
  'mnav.home': { en: 'Home', hi: 'मुख्य पृष्ठ', mr: 'मुख्यपृष्ठ', kn: 'ಮುಖಪುಟ', ta: 'முகப்பு', te: 'హోమ్', ml: 'ഹോം' },
  'mnav.complaints': { en: 'Complaints', hi: 'शिकायतें', mr: 'तक्रारी', kn: 'ದೂರುಗಳು', ta: 'புகார்கள்', te: 'ఫిర్యాదులు', ml: 'പരാതികൾ' },
  'mnav.report': { en: 'Report', hi: 'दर्ज करें', mr: 'नोंदवा', kn: 'ಸಲ್ಲಿಸಿ', ta: 'புகார்', te: 'ఫిర్యాదు', ml: 'പരാതി' },
  'mnav.track': { en: 'Track', hi: 'ट्रैक', mr: 'मागोवा', kn: 'ಟ್ರ್ಯಾಕ್', ta: 'கண்காணி', te: 'ట్రాక్', ml: 'ട്രാക്ക്' },
  'mnav.profile': { en: 'Profile', hi: 'प्रोफ़ाइल', mr: 'प्रोफाइल', kn: 'ಪ್ರೊಫೈಲ್', ta: 'சுயவிவரம்', te: 'ప్రొఫైల్', ml: 'പ്രൊഫൈൽ' },
  'mnav.overview': { en: 'Overview', hi: 'अवलोकन', mr: 'आढावा', kn: 'ಅವಲೋಕನ', ta: 'கண்ணோட்டம்', te: 'అవలోకనం', ml: 'അവലോകനം' },
  'mnav.reports': { en: 'Reports', hi: 'रिपोर्ट', mr: 'अहवाल', kn: 'ವರದಿಗಳು', ta: 'அறிக்கைகள்', te: 'నివేదికలు', ml: 'റിപ്പോർട്ടുകൾ' },
  'mnav.inspections': { en: 'Inspections', hi: 'निरीक्षण', mr: 'तपासणी', kn: 'ಪರಿಶೀಲನೆಗಳು', ta: 'ஆய்வுகள்', te: 'తనిఖీలు', ml: 'പരിശോധനകൾ' },

  // ---- Complaint statuses (keys match API values) ----
  'status.SUBMITTED': { en: 'Submitted', hi: 'दर्ज की गई', mr: 'नोंदवली', kn: 'ಸಲ್ಲಿಸಲಾಗಿದೆ', ta: 'சமர்ப்பிக்கப்பட்டது', te: 'సమర్పించబడింది', ml: 'സമർപ്പിച്ചു' },
  'status.UNDER_REVIEW': { en: 'Under Review', hi: 'समीक्षाधीन', mr: 'पुनरावलोकनाधीन', kn: 'ಪರಿಶೀಲನೆಯಲ್ಲಿದೆ', ta: 'பரிசீலனையில்', te: 'సమీక్షలో ఉంది', ml: 'പരിശോധനയിൽ' },
  'status.ASSIGNED': { en: 'Assigned', hi: 'सौंपी गई', mr: 'सोपवली', kn: 'ನಿಯೋಜಿಸಲಾಗಿದೆ', ta: 'ஒதுக்கப்பட்டது', te: 'కేటాయించబడింది', ml: 'ഏൽപ്പിച്ചു' },
  'status.IN_PROGRESS': { en: 'In Progress', hi: 'कार्य प्रगति पर', mr: 'काम सुरू', kn: 'ಪ್ರಗತಿಯಲ್ಲಿದೆ', ta: 'நடைபெறுகிறது', te: 'పురోగతిలో ఉంది', ml: 'പുരോഗമിക്കുന്നു' },
  'status.RESOLVED': { en: 'Resolved', hi: 'हल हो गई', mr: 'निकाली निघाली', kn: 'ಪರಿಹರಿಸಲಾಗಿದೆ', ta: 'தீர்க்கப்பட்டது', te: 'పరిష్కరించబడింది', ml: 'പരിഹരിച്ചു' },
  'status.REJECTED': { en: 'Rejected', hi: 'अस्वीकृत', mr: 'नाकारली', kn: 'ತಿರಸ್ಕರಿಸಲಾಗಿದೆ', ta: 'நிராகரிக்கப்பட்டது', te: 'తిరస్కరించబడింది', ml: 'നിരസിച്ചു' },

  // ---- Priorities ----
  'priority.HIGH': { en: 'High', hi: 'उच्च', mr: 'उच्च', kn: 'ಹೆಚ್ಚು', ta: 'உயர்', te: 'అధిక', ml: 'ഉയർന്ന' },
  'priority.MEDIUM': { en: 'Medium', hi: 'मध्यम', mr: 'मध्यम', kn: 'ಮಧ್ಯಮ', ta: 'நடுத்தர', te: 'మధ్యస్థ', ml: 'ഇടത്തരം' },
  'priority.LOW': { en: 'Low', hi: 'निम्न', mr: 'कमी', kn: 'ಕಡಿಮೆ', ta: 'குறைந்த', te: 'తక్కువ', ml: 'കുറഞ്ഞ' },
  'priority.HIGH_full': { en: 'High Priority', hi: 'उच्च प्राथमिकता', mr: 'उच्च प्राधान्य', kn: 'ಹೆಚ್ಚಿನ ಆದ್ಯತೆ', ta: 'உயர் முன்னுரிமை', te: 'అధిక ప్రాధాన్యత', ml: 'ഉയർന്ന മുൻഗണന' },
  'priority.MEDIUM_full': { en: 'Medium Priority', hi: 'मध्यम प्राथमिकता', mr: 'मध्यम प्राधान्य', kn: 'ಮಧ್ಯಮ ಆದ್ಯತೆ', ta: 'நடுத்தர முன்னுரிமை', te: 'మధ్యస్థ ప్రాధాన్యత', ml: 'ഇടത്തരം മുൻഗണന' },
  'priority.LOW_full': { en: 'Low Priority', hi: 'निम्न प्राथमिकता', mr: 'कमी प्राधान्य', kn: 'ಕಡಿಮೆ ಆದ್ಯತೆ', ta: 'குறைந்த முன்னுரிமை', te: 'తక్కువ ప్రాధాన్యత', ml: 'കുറഞ്ഞ മുൻഗണന' },

  // ---- Categories (keys match stored English values) ----
  'category.Road Issues': { en: 'Road Issues', hi: 'सड़क समस्याएँ', mr: 'रस्त्याच्या समस्या', kn: 'ರಸ್ತೆ ಸಮಸ್ಯೆಗಳು', ta: 'சாலைப் பிரச்சினைகள்', te: 'రోడ్డు సమస్యలు', ml: 'റോഡ് പ്രശ്നങ്ങൾ' },
  'category.Street Light Problems': { en: 'Street Light Problems', hi: 'स्ट्रीट लाइट समस्याएँ', mr: 'पथदिव्यांच्या समस्या', kn: 'ಬೀದಿ ದೀಪ ಸಮಸ್ಯೆಗಳು', ta: 'தெருவிளக்குப் பிரச்சினைகள்', te: 'వీధి దీపాల సమస్యలు', ml: 'തെരുവുവിളക്ക് പ്രശ്നങ്ങൾ' },
  'category.Water Supply Issues': { en: 'Water Supply Issues', hi: 'जल आपूर्ति समस्याएँ', mr: 'पाणीपुरवठा समस्या', kn: 'ನೀರು ಸರಬರಾಜು ಸಮಸ್ಯೆಗಳು', ta: 'குடிநீர் விநியோகப் பிரச்சினைகள்', te: 'నీటి సరఫరా సమస్యలు', ml: 'ജലവിതരണ പ്രശ്നങ്ങൾ' },
  'category.Drainage & Sanitation': { en: 'Drainage & Sanitation', hi: 'नाली और स्वच्छता', mr: 'गटार व स्वच्छता', kn: 'ಚರಂಡಿ ಮತ್ತು ನೈರ್ಮಲ್ಯ', ta: 'வடிகால் மற்றும் சுகாதாரம்', te: 'డ్రైనేజీ & పారిశుధ్యం', ml: 'ഓടയും ശുചിത്വവും' },
  'category.Waste Management': { en: 'Waste Management', hi: 'कचरा प्रबंधन', mr: 'कचरा व्यवस्थापन', kn: 'ತ್ಯಾಜ್ಯ ನಿರ್ವಹಣೆ', ta: 'கழிவு மேலாண்மை', te: 'వ్యర్థాల నిర్వహణ', ml: 'മാലിന്യ സംസ്കരണം' },
  'category.Public Facilities': { en: 'Public Facilities', hi: 'सार्वजनिक सुविधाएँ', mr: 'सार्वजनिक सुविधा', kn: 'ಸಾರ್ವಜನಿಕ ಸೌಲಭ್ಯಗಳು', ta: 'பொது வசதிகள்', te: 'ప్రజా సౌకర్యాలు', ml: 'പൊതു സൗകര്യങ്ങൾ' },
  'category.Other': { en: 'Other', hi: 'अन्य', mr: 'इतर', kn: 'ಇತರೆ', ta: 'மற்றவை', te: 'ఇతరాలు', ml: 'മറ്റുള്ളവ' },

  // ---- Departments (keys match stored English values) ----
  'dept.Road Maintenance': { en: 'Road Maintenance', hi: 'सड़क रखरखाव', mr: 'रस्ते देखभाल', kn: 'ರಸ್ತೆ ನಿರ್ವಹಣೆ', ta: 'சாலைப் பராமரிப்பு', te: 'రోడ్ల నిర్వహణ', ml: 'റോഡ് പരിപാലനം' },
  'dept.Water Supply': { en: 'Water Supply', hi: 'जल आपूर्ति', mr: 'पाणीपुरवठा', kn: 'ನೀರು ಸರಬರಾಜು', ta: 'குடிநீர் விநியோகம்', te: 'నీటి సరఫరా', ml: 'ജലവിതരണം' },
  'dept.Sanitation': { en: 'Sanitation', hi: 'स्वच्छता', mr: 'स्वच्छता', kn: 'ನೈರ್ಮಲ್ಯ', ta: 'சுகாதாரம்', te: 'పారిశుధ్యం', ml: 'ശുചിത്വം' },
  'dept.Street Lighting': { en: 'Street Lighting', hi: 'स्ट्रीट लाइट', mr: 'पथदिवे', kn: 'ಬೀದಿ ದೀಪ', ta: 'தெருவிளக்கு', te: 'వీధి దీపాలు', ml: 'തെരുവുവിളക്ക്' },
  'dept.Waste Management': { en: 'Waste Management', hi: 'कचरा प्रबंधन', mr: 'कचरा व्यवस्थापन', kn: 'ತ್ಯಾಜ್ಯ ನಿರ್ವಹಣೆ', ta: 'கழிவு மேலாண்மை', te: 'వ్యర్థాల నిర్వహణ', ml: 'മാലിന്യ സംസ്കരണം' },
  'dept.Public Facilities': { en: 'Public Facilities', hi: 'सार्वजनिक सुविधाएँ', mr: 'सार्वजनिक सुविधा', kn: 'ಸಾರ್ವಜನಿಕ ಸೌಲಭ್ಯಗಳು', ta: 'பொது வசதிகள்', te: 'ప్రజా సౌకర్యాలు', ml: 'പൊതു സൗകര്യങ്ങൾ' },
  'dept.Administration': { en: 'Administration', hi: 'प्रशासन', mr: 'प्रशासन', kn: 'ಆಡಳಿತ', ta: 'நிர்வாகம்', te: 'పరిపాలన', ml: 'ഭരണം' },

  // ---- Generic actions ----
  'action.cancel': { en: 'Cancel', hi: 'रद्द करें', mr: 'रद्द करा', kn: 'ರದ್ದುಮಾಡಿ', ta: 'ரத்து செய்', te: 'రద్దు చేయండి', ml: 'റദ്ദാക്കുക' },
  'action.confirm': { en: 'Confirm', hi: 'पुष्टि करें', mr: 'पुष्टी करा', kn: 'ದೃಢೀಕರಿಸಿ', ta: 'உறுதிப்படுத்து', te: 'నిర్ధారించండి', ml: 'സ്ഥിരീകരിക്കുക' },
  'action.back': { en: 'Back', hi: 'वापस', mr: 'मागे', kn: 'ಹಿಂದೆ', ta: 'பின்செல்', te: 'వెనుకకు', ml: 'തിരികെ' },
  'action.search': { en: 'Search', hi: 'खोजें', mr: 'शोधा', kn: 'ಹುಡುಕಿ', ta: 'தேடு', te: 'వెతకండి', ml: 'തിരയുക' },
  'action.close': { en: 'Close', hi: 'बंद करें', mr: 'बंद करा', kn: 'ಮುಚ್ಚಿ', ta: 'மூடு', te: 'మూసివేయండి', ml: 'അടയ്ക്കുക' },
};
