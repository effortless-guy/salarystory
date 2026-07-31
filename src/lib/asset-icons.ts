import {
  Landmark,
  Wallet,
  PiggyBank,
  Shield,
  TrendingUp,
  LineChart,
  Globe,
  Coins,
  Lock,
  Repeat,
  Bitcoin,
  Home,
  Car,
  Briefcase,
  type LucideIcon,
} from "lucide-react";

const MAP: Record<string, LucideIcon> = {
  "Savings Account": Landmark,
  Cash: Wallet,
  PPF: PiggyBank,
  EPF: Shield,
  EPS: Shield,
  NPS: Shield,
  Stocks: TrendingUp,
  "Mutual Funds": LineChart,
  "Foreign Stocks": Globe,
  Gold: Coins,
  FD: Lock,
  RD: Repeat,
  Crypto: Bitcoin,
  Property: Home,
  Vehicle: Car,
  Other: Briefcase,
};

export function getAssetIcon(type: string): LucideIcon {
  return MAP[type] ?? Briefcase;
}