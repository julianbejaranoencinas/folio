import React from 'react';
import {
  ArrowLeftRight,
  Banknote,
  BookOpen,
  Briefcase,
  Bus,
  Coffee,
  CreditCard,
  FileText,
  Gift,
  HeartPulse,
  Home,
  Landmark,
  Laptop,
  PlusCircle,
  Repeat,
  ShoppingBag,
  ShoppingBasket,
  Smartphone,
  Tag,
  Utensils,
} from 'lucide-react-native';
import { AccountType } from '../types/finance';

export function CategoryGlyph({
  name,
  color,
  size = 16,
}: {
  name: string;
  color: string;
  size?: number;
}) {
  switch (name) {
    case 'Utensils':
      return <Utensils size={size} color={color} />;
    case 'ShoppingBasket':
      return <ShoppingBasket size={size} color={color} />;
    case 'Bus':
      return <Bus size={size} color={color} />;
    case 'Home':
      return <Home size={size} color={color} />;
    case 'HeartPulse':
      return <HeartPulse size={size} color={color} />;
    case 'Repeat':
      return <Repeat size={size} color={color} />;
    case 'BookOpen':
      return <BookOpen size={size} color={color} />;
    case 'Coffee':
      return <Coffee size={size} color={color} />;
    case 'ShoppingBag':
      return <ShoppingBag size={size} color={color} />;
    case 'Briefcase':
      return <Briefcase size={size} color={color} />;
    case 'Laptop':
      return <Laptop size={size} color={color} />;
    case 'Tag':
      return <Tag size={size} color={color} />;
    case 'Gift':
      return <Gift size={size} color={color} />;
    case 'PlusCircle':
      return <PlusCircle size={size} color={color} />;
    case 'Transfer':
      return <ArrowLeftRight size={size} color={color} />;
    default:
      return <FileText size={size} color={color} />;
  }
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
