import type { TranslationKey } from './en';

export const he: Record<TranslationKey, string> = {
  // Nav
  'nav.dashboard': 'לוח בקרה',
  'nav.navigation': 'ניווט',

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

  // Settings
  'settings.title': 'הגדרות',
  'settings.theme': 'ערכת נושא',
  'settings.language': 'שפה',
  'settings.hebrew': 'עברית',
  'settings.english': 'English',

  // Sidebar
  'sidebar.guest': 'אורח',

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
} as const;
