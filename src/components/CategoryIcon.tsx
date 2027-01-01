import React from 'react';
import {
  ArrowLeftRight,
  Baby,
  Banknote,
  Bike,
  Book,
  BookOpen,
  Briefcase,
  Building2,
  Bus,
  Camera,
  Car,
  Clapperboard,
  Coffee,
  CreditCard,
  Dog,
  Droplet,
  Dumbbell,
  FileText,
  Film,
  Fuel,
  Gamepad2,
  Gift,
  GraduationCap,
  HandCoins,
  Heart,
  HeartPulse,
  Home,
  Landmark,
  Laptop,
  LucideIcon,
  Music,
  Palette,
  PartyPopper,
  PawPrint,
  PiggyBank,
  Pill,
  Plane,
  PlusCircle,
  Popcorn,
  Receipt,
  Repeat,
  Scissors,
  Shirt,
  ShoppingBag,
  ShoppingBasket,
  Smartphone,
  Sparkles,
  Stethoscope,
  Tag,
  Train,
  TrendingUp,
  Users,
  Utensils,
  UtensilsCrossed,
  Wallet,
  Wifi,
  Wrench,
  Zap,
} from 'lucide-react-native';
import { AccountType } from '../types/finance';

const CATEGORY_ICON_COMPONENTS: Record<string, LucideIcon> = {
  Utensils,
  ShoppingBasket,
  Bus,
  Home,
  HeartPulse,
  Repeat,
  BookOpen,
  Coffee,
  ShoppingBag,
  FileText,
  Briefcase,
  Laptop,
  Tag,
  Gift,
  PlusCircle,
  UtensilsCrossed,
  Car,
  Fuel,
  Plane,
  Train,
  Bike,
  Smartphone,
  Wifi,
  Zap,
  Droplet,
  Shirt,
  Scissors,
  Dumbbell,
  Gamepad2,
  Music,
  Film,
  Camera,
  Palette,
  Wrench,
  Stethoscope,
  Pill,
  Baby,
  PawPrint,
  Dog,
  GraduationCap,
  Receipt,
  Banknote,
  PiggyBank,
  TrendingUp,
  Wallet,
  CreditCard,
  HandCoins,
  Landmark,
  Building2,
  Sparkles,
  PartyPopper,
  Book,
  Heart,
  Users,
  Popcorn,
  Clapperboard,
  // Alias histórico usado por transferencias
  Transfer: ArrowLeftRight,
};

export function CategoryGlyph({
  name,
  color,
  size = 16,
}: {
  name: string;
  color: string;
  size?: number;
}) {
  const Icon = CATEGORY_ICON_COMPONENTS[name] ?? FileText;
  return <Icon size={size} color={color} />;
}

export function AccountGlyph({
  type,
  color,
  size = 17,
}: {
  type: AccountType;
  color: string;
  size?: number;
}) {
  switch (type) {
    case 'bank':
      return <Landmark size={size} color={color} />;
    case 'debit':
    case 'credit':
      return <CreditCard size={size} color={color} />;
    case 'wallet':
      return <Smartphone size={size} color={color} />;
    default:
      return <Banknote size={size} color={color} />;
  }
}
