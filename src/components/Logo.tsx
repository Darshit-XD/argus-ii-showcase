export function ArgusMark({ size = 28, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="20" cy="20" r="16.5" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.1" />
      <path
        d="M5.5 20C8.4 13.9 13.7 10.2 20 10.2C26.3 10.2 31.6 13.9 34.5 20C31.6 26.1 26.3 29.8 20 29.8C13.7 29.8 8.4 26.1 5.5 20Z"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <circle cx="20" cy="20" r="5.6" stroke="currentColor" strokeOpacity="0.65" strokeWidth="1.2" />
      <circle cx="20" cy="20" r="2.5" fill="#2563EB" />
      <path d="M20 3.5V6.8M20 33.2V36.5" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}
