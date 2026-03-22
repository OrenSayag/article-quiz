export const en = {
  // Nav
  'nav.dashboard': 'Dashboard',
  'nav.navigation': 'Navigation',

  // Login
  'login.title': 'My App',
  'login.description': 'Sign in to your account',
  'login.email': 'Email',
  'login.emailPlaceholder': 'you@example.com',
  'login.password': 'Password',
  'login.passwordPlaceholder': 'Enter your password',
  'login.loggingIn': 'Signing in...',
  'login.submit': 'Sign In',
  'login.failed': 'Failed to sign in',
  'login.or': 'or',
  'login.continueAsGuest': 'Continue as Guest',
  'login.noAccount': "Don't have an account?",
  'login.signUp': 'Sign up',

  // Register
  'register.title': 'Create Account',
  'register.description': 'Sign up for a new account',
  'register.firstName': 'First Name',
  'register.firstNamePlaceholder': 'John',
  'register.lastName': 'Last Name',
  'register.lastNamePlaceholder': 'Doe',
  'register.email': 'Email',
  'register.emailPlaceholder': 'you@example.com',
  'register.password': 'Password',
  'register.passwordPlaceholder': 'At least 6 characters',
  'register.submitting': 'Creating account...',
  'register.submit': 'Create Account',
  'register.success': 'Account created! Please sign in.',
  'register.failed': 'Failed to create account',
  'register.hasAccount': 'Already have an account?',
  'register.signIn': 'Sign in',

  // Dashboard
  'dashboard.welcome': 'Welcome',
  'dashboard.welcomeName': 'Welcome, {{name}}',
  'dashboard.welcomeGuest': 'Welcome, Guest',
  'dashboard.subtitle': 'Your dashboard',

  // Settings
  'settings.title': 'Settings',
  'settings.theme': 'Theme',
  'settings.language': 'Language',
  'settings.hebrew': 'עברית',
  'settings.english': 'English',

  // Sidebar
  'sidebar.guest': 'Guest',

  // Error page
  'error.defaultTitle': 'Something went wrong',
  'error.defaultMessage': 'An unexpected error occurred. Please try again.',
  'error.tryAgain': 'Try Again',
  'error.failedToLoad': 'Failed to load',
  'error.failedToLoadUser': 'Failed to load user data',
  'error.notFoundTitle': 'Page not found',
  'error.notFoundMessage': "The page you're looking for doesn't exist.",
  'error.goHome': 'Go Home',

  // Theme
  'theme.toggle': 'Toggle theme',
} as const;

export type TranslationKey = keyof typeof en;
