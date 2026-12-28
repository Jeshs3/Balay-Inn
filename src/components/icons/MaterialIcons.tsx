import React from 'react';

export interface IconProps extends React.HTMLAttributes<HTMLSpanElement> {
  size?: number | string;
  className?: string;
  fill?: string | boolean;
  strokeWidth?: number | string;
  color?: string;
}

export interface MaterialIconProps extends IconProps {
  name: string;
}

/**
 * MaterialIcon renders an authentic Google Material Symbols Outlined icon.
 * Supports size overrides, fill states (e.g. for favorites/stars/hearts), and Tailwind classes.
 */
export const MaterialIcon: React.FC<MaterialIconProps> = ({
  name,
  size,
  className = '',
  fill,
  style,
  color,
  ...props
}) => {
  // Infer font-size and box bounds from Tailwind classes if size prop not explicitly passed
  let computedSize: number | string | undefined = size;
  if (!computedSize && className) {
    if (/\bw-2(?:\.5)?\b|\bh-2(?:\.5)?\b|\bsize-2(?:\.5)?\b/.test(className)) computedSize = 10;
    else if (/\bw-3\b|\bh-3\b|\bsize-3\b/.test(className)) computedSize = 12;
    else if (/\bw-3\.5\b|\bh-3\.5\b|\bsize-3\.5\b/.test(className)) computedSize = 14;
    else if (/\bw-4\b|\bh-4\b|\bsize-4\b/.test(className)) computedSize = 16;
    else if (/\bw-5\b|\bh-5\b|\bsize-5\b/.test(className)) computedSize = 20;
    else if (/\bw-6\b|\bh-6\b|\bsize-6\b/.test(className)) computedSize = 24;
    else if (/\bw-7\b|\bh-7\b|\bsize-7\b/.test(className)) computedSize = 28;
    else if (/\bw-8\b|\bh-8\b|\bsize-8\b/.test(className)) computedSize = 32;
    else if (/\bw-9\b|\bh-9\b|\bsize-9\b/.test(className)) computedSize = 36;
    else if (/\bw-10\b|\bh-10\b|\bsize-10\b/.test(className)) computedSize = 40;
    else if (/\bw-12\b|\bh-12\b|\bsize-12\b/.test(className)) computedSize = 48;
    else if (/\bw-16\b|\bh-16\b|\bsize-16\b/.test(className)) computedSize = 64;
  }

  const isFilled =
    Boolean(fill && fill !== 'none') ||
    className.includes('fill-current') ||
    className.includes('fill-') ||
    className.includes('fill_icon');

  const combinedStyle: React.CSSProperties = {
    fontSize: computedSize ? (typeof computedSize === 'number' ? `${computedSize}px` : computedSize) : undefined,
    width: computedSize ? (typeof computedSize === 'number' ? `${computedSize}px` : computedSize) : undefined,
    height: computedSize ? (typeof computedSize === 'number' ? `${computedSize}px` : computedSize) : undefined,
    fontVariationSettings: isFilled
      ? "'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24"
      : "'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24",
    color: color,
    ...style,
  };

  return (
    <span
      className={`material-symbols-outlined select-none shrink-0 inline-flex items-center justify-center leading-none ${className}`}
      style={combinedStyle}
      aria-hidden="true"
      {...props}
    >
      {name}
    </span>
  );
};

const createMaterialIcon = (materialSymbolName: string) => {
  const IconComponent: React.FC<IconProps> = (props) => (
    <MaterialIcon name={materialSymbolName} {...props} />
  );
  IconComponent.displayName = `MaterialIcon(${materialSymbolName})`;
  return IconComponent;
};

// Material Symbols mapping for all icons across the platform
export const AlertCircle = createMaterialIcon('error');
export const AlertOctagon = createMaterialIcon('report');
export const AlertTriangle = createMaterialIcon('warning');
export const Android = createMaterialIcon('android');
export const ArrowLeft = createMaterialIcon('arrow_back');
export const ArrowRight = createMaterialIcon('arrow_forward');
export const ArrowUpDown = createMaterialIcon('swap_vert');
export const Ban = createMaterialIcon('block');
export const Bed = createMaterialIcon('bed');
export const Bell = createMaterialIcon('notifications');
export const Bookmark = createMaterialIcon('bookmark');
export const Building = createMaterialIcon('apartment');
export const Building2 = createMaterialIcon('domain');
export const Calendar = createMaterialIcon('calendar_today');
export const Camera = createMaterialIcon('photo_camera');
export const Check = createMaterialIcon('check');
export const CheckCircle = createMaterialIcon('check_circle');
export const CheckCircle2 = createMaterialIcon('check_circle');
export const CheckSquare = createMaterialIcon('check_box');
export const ChevronDown = createMaterialIcon('expand_more');
export const ChevronLeft = createMaterialIcon('chevron_left');
export const ChevronRight = createMaterialIcon('chevron_right');
export const ChevronUp = createMaterialIcon('expand_less');
export const ClipboardCheck = createMaterialIcon('fact_check');
export const Clock = createMaterialIcon('schedule');
export const Coins = createMaterialIcon('payments');
export const Columns2 = createMaterialIcon('splitscreen');
export const Compass = createMaterialIcon('explore');
export const Copy = createMaterialIcon('content_copy');
export const Download = createMaterialIcon('download');
export const Droplets = createMaterialIcon('water_drop');
export const Edit3 = createMaterialIcon('edit');
export const ExternalLink = createMaterialIcon('open_in_new');
export const Eye = createMaterialIcon('visibility');
export const EyeOff = createMaterialIcon('visibility_off');
export const FileCheck = createMaterialIcon('assignment_turned_in');
export const FileText = createMaterialIcon('description');
export const Filter = createMaterialIcon('filter_list');
export const Flag = createMaterialIcon('flag');
export const Heart = createMaterialIcon('favorite');
export const HeartHandshake = createMaterialIcon('handshake');
export const History = createMaterialIcon('history');
export const Home = createMaterialIcon('home');
export const Image = createMaterialIcon('image');
export const Info = createMaterialIcon('info');
export const Key = createMaterialIcon('key');
export const Layers = createMaterialIcon('layers');
export const Layout = createMaterialIcon('dashboard');
export const LayoutGrid = createMaterialIcon('grid_view');
export const LayoutList = createMaterialIcon('view_list');
export const List = createMaterialIcon('format_list_bulleted');
export const Loader2: React.FC<IconProps> = (props) => (
  <MaterialIcon
    name="progress_activity"
    {...props}
    className={`animate-spin ${props.className || ''}`}
  />
);
export const Lock = createMaterialIcon('lock');
export const LogIn = createMaterialIcon('login');
export const LogOut = createMaterialIcon('logout');
export const Mail = createMaterialIcon('mail');
export const Map = createMaterialIcon('map');
export const MapPin = createMaterialIcon('location_on');
export const MessageSquare = createMaterialIcon('chat_bubble');
export const Navigation = createMaterialIcon('near_me');
export const Pencil = createMaterialIcon('edit');
export const Phone = createMaterialIcon('phone');
export const Plus = createMaterialIcon('add');
export const RefreshCw = createMaterialIcon('refresh');
export const Scale = createMaterialIcon('balance');
export const Search = createMaterialIcon('search');
export const Send = createMaterialIcon('send');
export const Shield = createMaterialIcon('shield');
export const ShieldAlert = createMaterialIcon('gpp_bad');
export const ShieldCheck = createMaterialIcon('verified_user');
export const SlidersHorizontal = createMaterialIcon('tune');
export const Smartphone = createMaterialIcon('smartphone');
export const Sparkles = createMaterialIcon('auto_awesome');
export const Square = createMaterialIcon('check_box_outline_blank');
export const Star = createMaterialIcon('star');
export const Trash2 = createMaterialIcon('delete');
export const Upload = createMaterialIcon('upload');
export const User = createMaterialIcon('person');
export const UserCheck = createMaterialIcon('how_to_reg');
export const UserPlus = createMaterialIcon('person_add');
export const Users = createMaterialIcon('groups');
export const Wifi = createMaterialIcon('wifi');
export const X = createMaterialIcon('close');
export const XCircle = createMaterialIcon('cancel');
export const Zap = createMaterialIcon('bolt');

export default MaterialIcon;
