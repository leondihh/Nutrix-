interface WhoopRingProps {
  label: string;
  value: number | null;
  target: number;
  unit: string;
  color: string;
  size?: number;
  hasMissing?: boolean;
}

export function WhoopRing({ label, value, target, unit, color, size = 110, hasMissing }: WhoopRingProps) {
  const stroke = 9;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = value !== null && target > 0 ? Math.min(value / target, 1) : 0;
  const offset = circumference * (1 - pct);

  return (
    <div className="ring-card">
      <div className="ring-wrap" style={{ width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={size / 2} cy={size / 2} r={radius} stroke="#1f2937" strokeWidth={stroke} fill="none" />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{
              transition: 'stroke-dashoffset 0.8s cubic-bezier(0.22, 1, 0.36, 1)',
              filter: `drop-shadow(0 0 6px ${color}88)`,
            }}
          />
        </svg>
        <div className="ring-center">
          <span className="ring-val" style={{ color }}>{value === null ? '–' : Math.round(value)}</span>
          <span className="ring-unit">{unit}{hasMissing ? ' *' : ''}</span>
        </div>
      </div>
      <span className="ring-label">{label}</span>
      <span className="ring-target">Ziel: {target} {unit}</span>
    </div>
  );
}
