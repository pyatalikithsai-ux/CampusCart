// src/components/Icons.js
// Shared stroke-based SVG icon set — no emojis, single accent color per icon.
import React from 'react';
import Svg, { Path, Circle, Rect, Line } from 'react-native-svg';

const base = (size, color, children, viewBox = '0 0 24 24') => (
  <Svg width={size} height={size} viewBox={viewBox} fill="none">
    {children}
  </Svg>
);

export function HomeIcon({ size = 22, color = '#1C1C1C' }) {
  return base(size, color, (
    <>
      <Path d="M4 11.5L12 4l8 7.5" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M6 10v9a1 1 0 001 1h4v-6h2v6h4a1 1 0 001-1v-9" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </>
  ));
}

export function OrdersIcon({ size = 22, color = '#1C1C1C' }) {
  return base(size, color, (
    <>
      <Rect x="5" y="3" width="14" height="18" rx="2" stroke={color} strokeWidth={2} />
      <Path d="M8 8h8M8 12h8M8 16h5" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </>
  ));
}

export function ProfileIcon({ size = 22, color = '#1C1C1C' }) {
  return base(size, color, (
    <>
      <Circle cx="12" cy="8" r="3.5" stroke={color} strokeWidth={2} />
      <Path d="M4.5 20c1.4-3.4 4.4-5 7.5-5s6.1 1.6 7.5 5" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </>
  ));
}

export function SearchIcon({ size = 18, color = '#1C1C1C' }) {
  return base(size, color, (
    <>
      <Circle cx="11" cy="11" r="6.5" stroke={color} strokeWidth={2} />
      <Line x1="20" y1="20" x2="15.8" y2="15.8" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </>
  ));
}

export function WalletIcon({ size = 22, color = '#1C1C1C' }) {
  return base(size, color, (
    <>
      <Rect x="3" y="6" width="18" height="13" rx="2" stroke={color} strokeWidth={2} />
      <Path d="M3 10h18" stroke={color} strokeWidth={2} />
      <Circle cx="16.5" cy="14" r="1.2" fill={color} />
    </>
  ));
}

export function LocationIcon({ size = 16, color = '#FF5200' }) {
  return base(size, color, (
    <>
      <Path d="M12 21s7-6.2 7-11.5A7 7 0 105 9.5C5 14.8 12 21 12 21z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
      <Circle cx="12" cy="9.5" r="2.3" stroke={color} strokeWidth={2} />
    </>
  ));
}

export function StarIcon({ size = 14, color = '#FFB800' }) {
  return base(size, color, (
    <Path
      d="M12 2.5l2.9 6 6.6.6-5 4.4 1.5 6.5L12 16.9l-5.9 3.1L7.6 13.5l-5-4.4 6.6-.6z"
      fill={color}
      stroke={color}
      strokeWidth={1}
      strokeLinejoin="round"
    />
  ));
}

export function CartIcon({ size = 22, color = '#1C1C1C' }) {
  return base(size, color, (
    <>
      <Path d="M3 4h2l2.4 12.2a2 2 0 002 1.8h7.4a2 2 0 002-1.7L20 8H6" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx="9.5" cy="21" r="1.4" fill={color} />
      <Circle cx="17.5" cy="21" r="1.4" fill={color} />
    </>
  ));
}

export function ClockIcon({ size = 14, color = '#e65100' }) {
  return base(size, color, (
    <>
      <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth={2} />
      <Path d="M12 7v5l3.5 2" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </>
  ));
}

export function CheckIcon({ size = 14, color = '#2e7d32' }) {
  return base(size, color, (
    <>
      <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth={2} />
      <Path d="M8 12.5l2.5 2.5L16 9.5" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </>
  ));
}

export function TruckIcon({ size = 14, color = '#1565c0' }) {
  return base(size, color, (
    <>
      <Rect x="2" y="7" width="11" height="9" rx="1" stroke={color} strokeWidth={2} />
      <Path d="M13 10h4l3 3v3h-7z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
      <Circle cx="6" cy="18" r="1.6" stroke={color} strokeWidth={2} />
      <Circle cx="16.5" cy="18" r="1.6" stroke={color} strokeWidth={2} />
    </>
  ));
}

export function XIcon({ size = 14, color = '#c62828' }) {
  return base(size, color, (
    <>
      <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth={2} />
      <Path d="M9 9l6 6M15 9l-6 6" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </>
  ));
}

export function ChatIcon({ size = 18, color = '#1C1C1C' }) {
  return base(size, color, (
    <Path
      d="M4 5h16v10H8l-4 4V5z"
      stroke={color}
      strokeWidth={2}
      strokeLinejoin="round"
    />
  ));
}

export function PinIcon({ size = 16, color = '#1C1C1C' }) {
  return base(size, color, (
    <>
      <Path d="M12 21s7-6.2 7-11.5A7 7 0 105 9.5C5 14.8 12 21 12 21z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
      <Circle cx="12" cy="9.5" r="2.3" stroke={color} strokeWidth={2} />
    </>
  ));
}

export function BellIcon({ size = 16, color = '#1C1C1C' }) {
  return base(size, color, (
    <>
      <Path d="M6 10a6 6 0 1112 0c0 4 1.5 5.5 1.5 5.5H4.5S6 14 6 10z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
      <Path d="M10 19a2 2 0 004 0" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </>
  ));
}

export function CardIcon({ size = 16, color = '#1C1C1C' }) {
  return base(size, color, (
    <>
      <Rect x="3" y="6" width="18" height="13" rx="2" stroke={color} strokeWidth={2} />
      <Path d="M3 10h18" stroke={color} strokeWidth={2} />
    </>
  ));
}

export function HelpIcon({ size = 16, color = '#1C1C1C' }) {
  return base(size, color, (
    <>
      <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth={2} />
      <Path d="M9.5 9.5a2.5 2.5 0 114 2.1c-.9.6-1.5 1.1-1.5 2.2" stroke={color} strokeWidth={2} strokeLinecap="round" />
      <Circle cx="12" cy="17" r="1" fill={color} />
    </>
  ));
}

export function DocIcon({ size = 16, color = '#1C1C1C' }) {
  return base(size, color, (
    <>
      <Rect x="5" y="3" width="14" height="18" rx="2" stroke={color} strokeWidth={2} />
      <Path d="M8 8h8M8 12h8M8 16h5" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </>
  ));
}

export function LogoutIcon({ size = 16, color = '#e53935' }) {
  return base(size, color, (
    <>
      <Path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M16 17l5-5-5-5M21 12H9" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </>
  ));
}

export function TrophyIcon({ size = 24, color = '#FFB800' }) {
  return base(size, color, (
    <>
      <Path d="M7 4h10v4a5 5 0 01-10 0V4z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
      <Path d="M7 5H4a3 3 0 003 3M17 5h3a3 3 0 01-3 3" stroke={color} strokeWidth={2} strokeLinecap="round" />
      <Path d="M12 13v3m-3 4h6M9.5 20h5" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </>
  ));
}

export function BackIcon({ size = 20, color = '#1C1C1C' }) {
  return base(size, color, (
    <Path d="M15 19l-7-7 7-7" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
  ));
}

export function SendIcon({ size = 18, color = '#fff' }) {
  return base(size, color, (
    <Path d="M4 20l17-8L4 4l0 6.5L15 12l-11 1.5L4 20z" fill={color} stroke={color} strokeWidth={1} strokeLinejoin="round" />
  ));
}

export function XIconOutline({ size = 20, color = '#1C1C1C' }) {
  return base(size, color, (
    <Path d="M6 6l12 12M18 6L6 18" stroke={color} strokeWidth={2} strokeLinecap="round" />
  ));
}

export function EyeIcon({ size = 18, color = '#999' }) {
  return base(size, color, (
    <>
      <Path d="M1.5 12S5 5 12 5s10.5 7 10.5 7-3.5 7-10.5 7S1.5 12 1.5 12z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
      <Circle cx="12" cy="12" r="3" stroke={color} strokeWidth={2} />
    </>
  ));
}

export function EyeOffIcon({ size = 18, color = '#999' }) {
  return base(size, color, (
    <>
      <Path d="M3 3l18 18" stroke={color} strokeWidth={2} strokeLinecap="round" />
      <Path d="M9.9 5.1A10.4 10.4 0 0112 5c7 0 10.5 7 10.5 7a13.6 13.6 0 01-3.1 4.1M6.2 6.7C3.4 8.5 1.5 12 1.5 12s3.5 7 10.5 7a10.6 10.6 0 004.2-.85" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M9.9 9.9a3 3 0 004.2 4.2" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </>
  ));
}
