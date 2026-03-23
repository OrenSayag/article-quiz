import type { TranslationKey } from './en';

export const he: Record<TranslationKey, string> = {
  // Nav
  'nav.dashboard': 'לוח בקרה',
  'nav.navigation': 'ניווט',
  'nav.home': 'בית',
  'nav.history': 'היסטוריה',
  'nav.chat': 'צ׳אט',
  'nav.settings': 'הגדרות',
  'nav.you': 'פרופיל',

  // Login
  'login.title': 'חידון מאמרים',
  'login.description': 'התחברו לחשבון שלכם',
  'login.email': 'אימייל',
  'login.emailPlaceholder': 'you@example.com',
  'login.password': 'סיסמה',
  'login.passwordPlaceholder': 'הזינו את הסיסמה',
  'login.loggingIn': 'מתחבר...',
  'login.submit': 'התחברות',
  'login.failed': 'ההתחברות נכשלה',
  'login.or': 'או',
  'login.continueAsGuest': 'המשך כאורח',
  'login.noAccount': 'אין לכם חשבון?',
  'login.signUp': 'הרשמה',

  // Register
  'register.title': 'יצירת חשבון',
  'register.description': 'הרשמו לחשבון חדש',
  'register.firstName': 'שם פרטי',
  'register.firstNamePlaceholder': 'ישראל',
  'register.lastName': 'שם משפחה',
  'register.lastNamePlaceholder': 'ישראלי',
  'register.email': 'אימייל',
  'register.emailPlaceholder': 'you@example.com',
  'register.password': 'סיסמה',
  'register.passwordPlaceholder': 'לפחות 6 תווים',
  'register.submitting': 'יוצר חשבון...',
  'register.submit': 'יצירת חשבון',
  'register.success': 'החשבון נוצר! אנא התחברו.',
  'register.failed': 'יצירת החשבון נכשלה',
  'register.hasAccount': 'כבר יש לכם חשבון?',
  'register.signIn': 'התחברות',

  // Dashboard
  'dashboard.welcome': 'ברוכים הבאים',
  'dashboard.welcomeName': 'ברוכים הבאים, {{name}}',
  'dashboard.welcomeGuest': 'ברוכים הבאים, אורח',
  'dashboard.subtitle': 'לוח חידון המאמרים שלכם',
  'dashboard.getStarted': 'התחילו לבנות את אוספי החידונים שלכם.',

  // Settings
  'settings.title': 'הגדרות',
  'settings.theme': 'ערכת נושא',
  'settings.language': 'שפה',
  'settings.hebrew': 'עברית',
  'settings.english': 'English',

  // Sidebar
  'sidebar.guest': 'אורח',
  'sidebar.emptyCollections': 'אין אוספים עדיין',

  // Error page
  'error.defaultTitle': 'משהו השתבש',
  'error.defaultMessage': 'אירעה שגיאה בלתי צפויה. אנא נסו שוב.',
  'error.tryAgain': 'נסו שוב',
  'error.failedToLoad': 'טעינה נכשלה',
  'error.failedToLoadUser': 'טעינת נתוני המשתמש נכשלה',
  'error.notFoundTitle': 'העמוד לא נמצא',
  'error.notFoundMessage': 'העמוד שחיפשתם לא קיים.',
  'error.goHome': 'חזרה לדף הבית',

  // Theme
  'theme.toggle': 'החלפת ערכת נושא',

  // Project
  'project.select': 'בחירת פרויקט',
  'project.new': 'פרויקט חדש',
  'project.defaultName': 'פרויקט חדש',
  'project.created': 'הפרויקט נוצר',
  'project.createFailed': 'יצירת הפרויקט נכשלה',
  'project.settings': 'הגדרות פרויקט',
  'project.rename': 'שינוי שם',
  'project.renamePlaceholder': 'שם הפרויקט',
  'project.renamed': 'שם הפרויקט שונה',
  'project.renameFailed': 'שינוי שם הפרויקט נכשל',
  'project.delete': 'מחיקת פרויקט',
  'project.deleteConfirm': 'בטוחים? כל האוספים בפרויקט זה יימחקו לצמיתות.',
  'project.deleted': 'הפרויקט נמחק',
  'project.deleteFailed': 'מחיקת הפרויקט נכשלה',
  'project.cancel': 'ביטול',
  'project.save': 'שמירה',
  'project.namePlaceholder': 'הזינו שם פרויקט',
  'project.createTitle': 'יצירת פרויקט',
  'project.guestTooltip': 'הירשמו כדי לנהל מספר פרויקטים',

  // Placeholder pages
  'collection.title': 'אוסף',
  'collection.placeholder': 'אוסף {{id}} — בקרוב',
  'history.title': 'היסטוריית חידונים',
  'history.placeholder': 'בקרוב',
  'onboarding.title': 'ברוכים הבאים',
  'onboarding.placeholder': 'הדרכה — בקרוב',
  'quiz.title': 'חידון',
  'quiz.placeholder': 'חידון לאוסף {{id}} — בקרוב',
  'review.title': 'סקירת תשובות',
  'review.placeholder': 'סקירת ניסיון {{attemptId}} — בקרוב',

  // Auth actions
  'auth.logout': 'התנתקות',
  'auth.logoutFailed': 'ההתנתקות נכשלה',
} as const;
