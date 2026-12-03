import {
  Archive as ArchiveDefault,
  ArrowLeft as ArrowLeftDefault,
  Award as AwardDefault,
  BadgeCheck as BadgeCheckDefault,
  BarChart3 as BarChart3Default,
  Bell as BellDefault,
  CalendarClock as CalendarClockDefault,
  Camera as CameraDefault,
  Check as CheckDefault,
  ChevronLeft as ChevronLeftDefault,
  ChevronRight as ChevronRightDefault,
  Clapperboard as ClapperboardDefault,
  Clock as ClockDefault,
  Coins as CoinsDefault,
  Eye as EyeDefault,
  EyeOff as EyeOffDefault,
  FileClock as FileClockDefault,
  FlaskConical as FlaskConicalDefault,
  Gift as GiftDefault,
  HandCoins as HandCoinsDefault,
  Home as HomeDefault,
  ImagePlus as ImagePlusDefault,
  Info as InfoDefault,
  KeyRound as KeyRoundDefault,
  LayoutDashboard as LayoutDashboardDefault,
  Lock as LockDefault,
  LogOut as LogOutDefault,
  Mail as MailDefault,
  MonitorSmartphone as MonitorSmartphoneDefault,
  Palette as PaletteDefault,
  Pencil as PencilDefault,
  Plus as PlusDefault,
  ReceiptText as ReceiptTextDefault,
  Repeat as RepeatDefault,
  RotateCcw as RotateCcwDefault,
  Save as SaveDefault,
  Scale as ScaleDefault,
  Search as SearchDefault,
  Send as SendDefault,
  Settings as SettingsDefault,
  Shield as ShieldDefault,
  ShieldBan as ShieldBanDefault,
  ShieldCheck as ShieldCheckDefault,
  ShoppingBag as ShoppingBagDefault,
  Ticket as TicketDefault,
  Trash2 as Trash2Default,
  TrendingUp as TrendingUpDefault,
  Trophy as TrophyDefault,
  Tv as TvDefault,
  Undo2 as Undo2Default,
  User as UserDefault,
  Users as UsersDefault,
  Wallet as WalletDefault,
  X as XDefault,
} from 'lucide-react';
import { replaceable } from './replaceable';

/**
 * Icone vettoriali del sito. Si importano da qui e non da 'lucide-react': così il Superadmin può
 * sostituire ognuna con un'altra icona indicandone il nome (es. Wallet → PiggyBank).
 * Per usare una nuova icona nel sito: aggiungila qui e in ICON_NAMES.
 */
export const Archive = replaceable('Archive', ArchiveDefault);
export const ArrowLeft = replaceable('ArrowLeft', ArrowLeftDefault);
export const Award = replaceable('Award', AwardDefault);
export const BadgeCheck = replaceable('BadgeCheck', BadgeCheckDefault);
export const BarChart3 = replaceable('BarChart3', BarChart3Default);
export const Bell = replaceable('Bell', BellDefault);
export const CalendarClock = replaceable('CalendarClock', CalendarClockDefault);
export const Camera = replaceable('Camera', CameraDefault);
export const Check = replaceable('Check', CheckDefault);
export const ChevronLeft = replaceable('ChevronLeft', ChevronLeftDefault);
export const ChevronRight = replaceable('ChevronRight', ChevronRightDefault);
export const Clapperboard = replaceable('Clapperboard', ClapperboardDefault);
export const Clock = replaceable('Clock', ClockDefault);
export const Coins = replaceable('Coins', CoinsDefault);
export const Eye = replaceable('Eye', EyeDefault);
export const EyeOff = replaceable('EyeOff', EyeOffDefault);
export const FileClock = replaceable('FileClock', FileClockDefault);
export const FlaskConical = replaceable('FlaskConical', FlaskConicalDefault);
export const Gift = replaceable('Gift', GiftDefault);
export const HandCoins = replaceable('HandCoins', HandCoinsDefault);
export const Home = replaceable('Home', HomeDefault);
export const ImagePlus = replaceable('ImagePlus', ImagePlusDefault);
export const Info = replaceable('Info', InfoDefault);
export const KeyRound = replaceable('KeyRound', KeyRoundDefault);
export const LayoutDashboard = replaceable('LayoutDashboard', LayoutDashboardDefault);
export const Lock = replaceable('Lock', LockDefault);
export const LogOut = replaceable('LogOut', LogOutDefault);
export const Mail = replaceable('Mail', MailDefault);
export const MonitorSmartphone = replaceable('MonitorSmartphone', MonitorSmartphoneDefault);
export const Palette = replaceable('Palette', PaletteDefault);
export const Pencil = replaceable('Pencil', PencilDefault);
export const Plus = replaceable('Plus', PlusDefault);
export const ReceiptText = replaceable('ReceiptText', ReceiptTextDefault);
export const Repeat = replaceable('Repeat', RepeatDefault);
export const RotateCcw = replaceable('RotateCcw', RotateCcwDefault);
export const Save = replaceable('Save', SaveDefault);
export const Scale = replaceable('Scale', ScaleDefault);
export const Search = replaceable('Search', SearchDefault);
export const Send = replaceable('Send', SendDefault);
export const Settings = replaceable('Settings', SettingsDefault);
export const Shield = replaceable('Shield', ShieldDefault);
export const ShieldBan = replaceable('ShieldBan', ShieldBanDefault);
export const ShieldCheck = replaceable('ShieldCheck', ShieldCheckDefault);
export const ShoppingBag = replaceable('ShoppingBag', ShoppingBagDefault);
export const Ticket = replaceable('Ticket', TicketDefault);
export const Trash2 = replaceable('Trash2', Trash2Default);
export const TrendingUp = replaceable('TrendingUp', TrendingUpDefault);
export const Trophy = replaceable('Trophy', TrophyDefault);
export const Tv = replaceable('Tv', TvDefault);
export const Undo2 = replaceable('Undo2', Undo2Default);
export const User = replaceable('User', UserDefault);
export const Users = replaceable('Users', UsersDefault);
export const Wallet = replaceable('Wallet', WalletDefault);
export const X = replaceable('X', XDefault);

/** Tutte le icone del sito per nome (quello di default, come nel codice). */
const ALL = { Archive, ArrowLeft, Award, BadgeCheck, BarChart3, Bell, CalendarClock, Camera, Check, ChevronLeft, ChevronRight, Clapperboard, Clock, Coins, Eye, EyeOff, FileClock, FlaskConical, Gift, HandCoins, Home, ImagePlus, Info, KeyRound, LayoutDashboard, Lock, LogOut, Mail, MonitorSmartphone, Palette, Pencil, Plus, ReceiptText, Repeat, RotateCcw, Save, Scale, Search, Send, Settings, Shield, ShieldBan, ShieldCheck, ShoppingBag, Ticket, Trash2, TrendingUp, Trophy, Tv, Undo2, User, Users, Wallet, X };
export type IconName = keyof typeof ALL;
export const ICON_NAMES = Object.keys(ALL) as IconName[];

export type { LucideIcon, LucideProps } from 'lucide-react';
