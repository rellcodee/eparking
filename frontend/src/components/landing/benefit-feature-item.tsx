'use client';

import React from 'react';

interface BenefitFeatureItemProps {
  icon: React.ReactNode;
  title: string;
  description: string;
}

export function BenefitFeatureItem({
  icon,
  title,
  description,
}: BenefitFeatureItemProps) {
  return (
    <div className="flex items-start gap-3.5">
      <div className="w-11 h-11 rounded-full bg-[#E6F7E8] border border-[#00AA13]/20 text-[#00AA13] flex items-center justify-center shrink-0 mt-0.5">
        {icon}
      </div>
      <div className="space-y-0.5">
        <h3 className="text-sm sm:text-base font-extrabold text-[#101828]">
          {title}
        </h3>
        <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
          {description}
        </p>
      </div>
    </div>
  );
}

