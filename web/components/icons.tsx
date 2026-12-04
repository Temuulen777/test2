// Line icons used across the site (24×24, stroke = text color).
type P = { size?: number };
const line = (size: number, sw = 1.8) => ({
  width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
  strokeWidth: sw, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true,
});

export const BagIcon = ({ size = 20 }: P) => (
  <svg {...line(size)}><path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
);
export const PersonIcon = ({ size = 20 }: P) => (
  <svg {...line(size)}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></svg>
);
export const GearIcon = ({ size = 18 }: P) => (
  <svg {...line(size)}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>
);
export const BackIcon = ({ size = 18 }: P) => <svg {...line(size, 2)}><path d="M15 18l-6-6 6-6" /></svg>;
export const ArrowIcon = ({ size = 18 }: P) => <svg {...line(size, 2)}><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
export const CartIcon = ({ size = 20 }: P) => (
  <svg {...line(size)}><path d="M3 4h2l2.4 11h11.2L21 7H6.2" /><circle cx="9" cy="19.5" r="1.3" /><circle cx="17" cy="19.5" r="1.3" /></svg>
);
export const ShareIcon = ({ size = 18 }: P) => <svg {...line(size, 2)}><path d="M15 5l6 6-6 6" /><path d="M21 11H11a7 7 0 0 0-7 7v1" /></svg>;
export const FlameIcon = ({ size = 14 }: P) => (
  <svg {...line(size, 2)}><path d="M12 22c4 0 7-2.7 7-6.8 0-3.4-2.2-5.6-3.6-7.2-.4 2-1.4 3.2-2.6 3.7C13.5 8 12.5 4.6 9.5 2c.3 3.4-1.6 5.6-3.1 7.4C5 11.1 5 12.8 5 15.2 5 19.3 8 22 12 22z" /></svg>
);
export const MapIcon = ({ size = 16 }: P) => <svg {...line(size, 2)}><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z" /><path d="M9 4v14M15 6v14" /></svg>;
export const TrashIcon = ({ size = 20 }: P) => <svg {...line(size, 1.6)}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>;

// Small images from /public/assets with their exact sizes
export const Pin = () => <img src="/assets/pin.svg" alt="" width={9.75} height={12.981} />;
export const Calendar = () => <img src="/assets/calendar.svg" alt="" width={11.375} height={13} />;
export const Clock = () => <img src="/assets/clock.svg" alt="" width={13} height={13} />;
