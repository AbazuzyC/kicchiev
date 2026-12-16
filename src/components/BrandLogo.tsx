import React from "react";

export function BrandLogo({
  className = "w-7 h-7 text-[#6B5850]",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 1.5L13.99 7.2L19.42 4.58L16.8 10.01L22.5 12L16.8 13.99L19.42 19.42L13.99 16.8L12 22.5L10.01 16.8L4.58 19.42L7.2 13.99L1.5 12L7.2 10.01L4.58 4.58L10.01 7.2Z" />
    </svg>
  );
}
