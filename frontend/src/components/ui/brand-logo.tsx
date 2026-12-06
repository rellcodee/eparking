interface BrandLogoProps {
  size?: 'sm' | 'md';
  suffix?: string;
}

const SIZE_MAP = {
  sm: {
    img: 'w-9 h-9',
    text: 'text-lg',
  },
  md: {
    img: 'w-11 h-11',
    text: 'text-xl',
  },
} as const;

export function BrandLogo({ size = 'sm', suffix }: BrandLogoProps) {
  const styles = SIZE_MAP[size];

  return (
    <div className="inline-flex items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo-eparking.png"
        alt="Logo eParking"
        className={`${styles.img} rounded-full object-contain shrink-0`}
      />
      <span
        className={`${styles.text} font-extrabold tracking-tight text-[#101828]`}
      >
        e<span className="text-[#00AA13]">Parking</span>
        {suffix ? ` ${suffix}` : ''}
      </span>
    </div>
  );
}

