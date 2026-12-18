import React from 'react';

interface NexusLogoProps {
  variant?: 'dark' | 'amber' | 'mono';
  showSlogan?: boolean;
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
}

export function NexusMark({
  className,
  stroke = '#F9A818',
  dots = '#FFFFFF',
  size,
  animated = false,
}: {
  className?: string;
  stroke?: string;
  dots?: string;
  size?: number;
  animated?: boolean;
}) {
  return (
    <svg
      className={[className, animated ? 'nx-mark-animated' : ''].filter(Boolean).join(' ')}
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      <circle
        className={animated ? 'nx-mark-ring' : undefined}
        cx="32"
        cy="32"
        r="24"
        fill="none"
        stroke={stroke}
        strokeWidth="4"
      />
      <path
        className={animated ? 'nx-mark-path' : undefined}
        d="M22.5 11.5 L22.5 19.5 L41.5 44.5 L41.5 52.5"
        fill="none"
        stroke={stroke}
        strokeWidth="4.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        className={animated ? 'nx-mark-path nx-mark-path-b' : undefined}
        d="M41.5 11.5 L41.5 19.5 L22.5 44.5 L22.5 52.5"
        fill="none"
        stroke={stroke}
        strokeWidth="4.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle className={animated ? 'nx-mark-node' : undefined} cx="32" cy="8" r="4.2" fill={dots} />
      <circle className={animated ? 'nx-mark-node' : undefined} cx="32" cy="56" r="4.2" fill={dots} />
      <circle className={animated ? 'nx-mark-node' : undefined} cx="8" cy="32" r="4.2" fill={dots} />
      <circle className={animated ? 'nx-mark-node' : undefined} cx="56" cy="32" r="4.2" fill={dots} />
    </svg>
  );
}

export function NexusLogo({
  variant = 'dark',
  showSlogan = false,
  size = 'md',
  animated = false,
}: NexusLogoProps) {
  const iconSize = size === 'sm' ? 38 : size === 'lg' ? 68 : 48;
  const ringColor = variant === 'amber' ? '#0F1C36' : variant === 'mono' ? '#FFFFFF' : '#F9A818';
  const nexusColor = variant === 'amber' ? '#0F1C36' : variant === 'mono' ? '#FFFFFF' : '#F9A818';
  const agencyColor = '#FFFFFF';
  const dotColor = '#FFFFFF';
  const sloganColor = variant === 'amber' ? '#0F1C36' : variant === 'mono' ? '#FFFFFF' : '#F9A818';

  const titleSize = size === 'sm' ? '1.35rem' : size === 'lg' ? '2.35rem' : '1.65rem';
  const subSize = size === 'sm' ? '0.9rem' : size === 'lg' ? '1.5rem' : '1.05rem';

  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', gap: '0.35rem' }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: size === 'sm' ? '0.6rem' : '0.85rem' }}>
        <NexusMark stroke={ringColor} dots={dotColor} size={iconSize} animated={animated} />

        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 0.9 }}>
          <span
            style={{
              color: nexusColor,
              fontFamily: "'Barlow Condensed', system-ui, sans-serif",
              fontWeight: 900,
              fontSize: titleSize,
              letterSpacing: '0.03em',
            }}
          >
            NEXUS
          </span>
          <span
            style={{
              color: agencyColor,
              fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
              fontWeight: 600,
              fontSize: subSize,
              letterSpacing: '0.1em',
            }}
          >
            agency
          </span>
        </div>
      </div>

      {showSlogan && (
        <div
          style={{
            fontSize: size === 'lg' ? '1rem' : '0.8rem',
            color: sloganColor,
            fontWeight: 400,
            letterSpacing: '0.02em',
          }}
        >
          We create and connect <span style={{ color: '#FFFFFF' }}>•</span>
        </div>
      )}
    </div>
  );
}
