import { AccountType, Category } from '../types/finance';

export const DEFAULT_CATEGORIES: Category[] = [
  // Gastos
  { id: 'cat-food', name: 'Alimentación', type: 'expense', icon: 'Utensils', colorKey: 'expense', isDefault: true },
  { id: 'cat-groceries', name: 'Supermercado', type: 'expense', icon: 'ShoppingBasket', colorKey: 'expense', isDefault: true },
  { id: 'cat-transport', name: 'Transporte', type: 'expense', icon: 'Bus', colorKey: 'expense', isDefault: true },
  { id: 'cat-home', name: 'Vivienda y servicios', type: 'expense', icon: 'Home', colorKey: 'expense', isDefault: true },
  { id: 'cat-health', name: 'Salud', type: 'expense', icon: 'HeartPulse', colorKey: 'expense', isDefault: true },
  { id: 'cat-subs', name: 'Suscripciones', type: 'expense', icon: 'Repeat', colorKey: 'expense', isDefault: true },
  { id: 'cat-education', name: 'Educación', type: 'expense', icon: 'BookOpen', colorKey: 'expense', isDefault: true },
  { id: 'cat-leisure', name: 'Ocio y salidas', type: 'expense', icon: 'Coffee', colorKey: 'expense', isDefault: true },
  { id: 'cat-shopping', name: 'Compras', type: 'expense', icon: 'ShoppingBag', colorKey: 'expense', isDefault: true },
  { id: 'cat-other-exp', name: 'Otros gastos', type: 'expense', icon: 'FileText', colorKey: 'muted', isDefault: true },

  // Ingresos
  { id: 'cat-salary', name: 'Salario', type: 'income', icon: 'Briefcase', colorKey: 'income', isDefault: true },
  { id: 'cat-freelance', name: 'Trabajo extra', type: 'income', icon: 'Laptop', colorKey: 'income', isDefault: true },
  { id: 'cat-sales', name: 'Ventas', type: 'income', icon: 'Tag', colorKey: 'income', isDefault: true },
  { id: 'cat-gift', name: 'Reembolso / Regalo', type: 'income', icon: 'Gift', colorKey: 'income', isDefault: true },
  { id: 'cat-other-inc', name: 'Otros ingresos', type: 'income', icon: 'PlusCircle', colorKey: 'income', isDefault: true },
];

/** Iconos disponibles para categorías (deben existir en CategoryGlyph). */
export const CATEGORY_ICON_NAMES: string[] = [
  // Predeterminados
  'Utensils',
  'ShoppingBasket',
  'Bus',
  'Home',
  'HeartPulse',
  'Repeat',
  'BookOpen',
  'Coffee',
  'ShoppingBag',
  'FileText',
  'Briefcase',
  'Laptop',
  'Tag',
  'Gift',
  'PlusCircle',
  // Catálogo ampliado
  'UtensilsCrossed',
  'Car',
  'Fuel',
  'Plane',
  'Train',
  'Bike',
  'Smartphone',
  'Wifi',
  'Zap',
  'Droplet',
  'Shirt',
  'Scissors',
  'Dumbbell',
  'Gamepad2',
  'Music',
  'Film',
  'Camera',
  'Palette',
  'Wrench',
  'Stethoscope',
  'Pill',
  'Baby',
  'PawPrint',
  'Dog',
  'GraduationCap',
  'Receipt',
  'Banknote',
  'PiggyBank',
  'TrendingUp',
  'Wallet',
  'CreditCard',
  'HandCoins',
  'Landmark',
  'Building2',
  'Sparkles',
  'PartyPopper',
  'Book',
  'Heart',
  'Users',
  'Popcorn',
  'Clapperboard',
];

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  cash: 'Efectivo',
  bank: 'Banco',
  debit: 'Débito',
  credit: 'Crédito',
  wallet: 'Billetera',
};

export const ACCOUNT_TYPES: AccountType[] = ['cash', 'bank', 'debit', 'credit', 'wallet'];
