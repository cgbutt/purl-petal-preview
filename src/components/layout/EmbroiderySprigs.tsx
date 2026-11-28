import React from "react";

/**
 * Handcrafted Crescent Embroidery Sprigs (Vector SVGs)
 * Shaped like ( on the left and ) on the right,
 * gracefully following the pill capsule's rounded ends with 8-12px of clear space.
 * Sage-green stitched needles and cranberry French-knot berries.
 */

interface SprigProps {
  className?: string;
}

export function PineSprigLeft({ className = "" }: SprigProps) {
  return (
    <svg
      viewBox="0 0 28 54"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none pointer-events-none shrink-0 ${className}`}
      aria-hidden="true"
    >
      {/* Crescent Stem curved like ( */}
      <path
        d="M 23 5 C 12 13 7 19 7 27 C 7 35 12 41 23 49"
        stroke="#4F644E"
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {/* Sage Green Needles Radiating Outward */}
      {/* Top Arc Needles */}
      <line x1="23" y1="5" x2="27" y2="2" stroke="#5E745D" strokeWidth="1.3" strokeLinecap="round" />
      <line x1="20" y1="7" x2="22" y2="1" stroke="#7A9178" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="16" y1="10" x2="16" y2="3" stroke="#4F644E" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="12" y1="14" x2="9" y2="7" stroke="#6C846B" strokeWidth="1.3" strokeLinecap="round" />
      <line x1="9" y1="19" x2="4" y2="14" stroke="#5E745D" strokeWidth="1.3" strokeLinecap="round" />

      {/* Mid Arc Needles (Apex pointing outward to the left) */}
      <line x1="7" y1="23" x2="1" y2="20" stroke="#7A9178" strokeWidth="1.3" strokeLinecap="round" />
      <line x1="7" y1="27" x2="0" y2="27" stroke="#4F644E" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="7" y1="31" x2="1" y2="34" stroke="#6C846B" strokeWidth="1.3" strokeLinecap="round" />

      {/* Bottom Arc Needles */}
      <line x1="9" y1="35" x2="4" y2="40" stroke="#5E745D" strokeWidth="1.3" strokeLinecap="round" />
      <line x1="12" y1="40" x2="9" y2="47" stroke="#7A9178" strokeWidth="1.3" strokeLinecap="round" />
      <line x1="16" y1="44" x2="16" y2="51" stroke="#4F644E" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="20" y1="47" x2="22" y2="53" stroke="#6C846B" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="23" y1="49" x2="27" y2="52" stroke="#5E745D" strokeWidth="1.3" strokeLinecap="round" />

      {/* Inward Soft Accent Needle Tufts */}
      <line x1="15" y1="12" x2="18" y2="16" stroke="#7A9178" strokeWidth="1.1" strokeLinecap="round" />
      <line x1="9" y1="25" x2="13" y2="27" stroke="#8CA38A" strokeWidth="1.1" strokeLinecap="round" />
      <line x1="15" y1="42" x2="18" y2="38" stroke="#7A9178" strokeWidth="1.1" strokeLinecap="round" />

      {/* Cranberry French-Knot Berries */}
      {/* Top Knot */}
      <g>
        <circle cx="16" cy="11" r="2.8" fill="#8B1E36" />
        <circle cx="16.7" cy="10.3" r="1.1" fill="#B32B4A" />
        <circle cx="15.3" cy="11.7" r="0.8" fill="#581120" />
      </g>
      {/* Mid Apex Knot */}
      <g>
        <circle cx="7" cy="27" r="3.2" fill="#8B1E36" />
        <circle cx="7.8" cy="26.2" r="1.2" fill="#B32B4A" />
        <circle cx="6.4" cy="27.8" r="0.9" fill="#581120" />
      </g>
      {/* Bottom Knot */}
      <g>
        <circle cx="16" cy="43" r="2.8" fill="#8B1E36" />
        <circle cx="16.7" cy="42.3" r="1.1" fill="#B32B4A" />
        <circle cx="15.3" cy="43.7" r="0.8" fill="#581120" />
      </g>
    </svg>
  );
}

export function PineSprigRight({ className = "" }: SprigProps) {
  return (
    <svg
      viewBox="0 0 28 54"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none pointer-events-none shrink-0 ${className}`}
      aria-hidden="true"
    >
      {/* Crescent Stem curved like ) */}
      <path
        d="M 5 5 C 16 13 21 19 21 27 C 21 35 16 41 5 49"
        stroke="#4F644E"
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {/* Sage Green Needles Radiating Outward */}
      {/* Top Arc Needles */}
      <line x1="5" y1="5" x2="1" y2="2" stroke="#5E745D" strokeWidth="1.3" strokeLinecap="round" />
      <line x1="8" y1="7" x2="6" y2="1" stroke="#7A9178" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="12" y1="10" x2="12" y2="3" stroke="#4F644E" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="16" y1="14" x2="19" y2="7" stroke="#6C846B" strokeWidth="1.3" strokeLinecap="round" />
      <line x1="19" y1="19" x2="24" y2="14" stroke="#5E745D" strokeWidth="1.3" strokeLinecap="round" />

      {/* Mid Arc Needles (Apex pointing outward to the right) */}
      <line x1="21" y1="23" x2="27" y2="20" stroke="#7A9178" strokeWidth="1.3" strokeLinecap="round" />
      <line x1="21" y1="27" x2="28" y2="27" stroke="#4F644E" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="21" y1="31" x2="27" y2="34" stroke="#6C846B" strokeWidth="1.3" strokeLinecap="round" />

      {/* Bottom Arc Needles */}
      <line x1="19" y1="35" x2="24" y2="40" stroke="#5E745D" strokeWidth="1.3" strokeLinecap="round" />
      <line x1="16" y1="40" x2="19" y2="47" stroke="#7A9178" strokeWidth="1.3" strokeLinecap="round" />
      <line x1="12" y1="44" x2="12" y2="51" stroke="#4F644E" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="8" y1="47" x2="6" y2="53" stroke="#6C846B" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="5" y1="49" x2="1" y2="52" stroke="#5E745D" strokeWidth="1.3" strokeLinecap="round" />

      {/* Inward Soft Accent Needle Tufts */}
      <line x1="13" y1="12" x2="10" y2="16" stroke="#7A9178" strokeWidth="1.1" strokeLinecap="round" />
      <line x1="19" y1="25" x2="15" y2="27" stroke="#8CA38A" strokeWidth="1.1" strokeLinecap="round" />
      <line x1="13" y1="42" x2="10" y2="38" stroke="#7A9178" strokeWidth="1.1" strokeLinecap="round" />

      {/* Cranberry French-Knot Berries */}
      {/* Top Knot */}
      <g>
        <circle cx="12" cy="11" r="2.8" fill="#8B1E36" />
        <circle cx="11.3" cy="10.3" r="1.1" fill="#B32B4A" />
        <circle cx="12.7" cy="11.7" r="0.8" fill="#581120" />
      </g>
      {/* Mid Apex Knot */}
      <g>
        <circle cx="21" cy="27" r="3.2" fill="#8B1E36" />
        <circle cx="20.2" cy="26.2" r="1.2" fill="#B32B4A" />
        <circle cx="21.6" cy="27.8" r="0.9" fill="#581120" />
      </g>
      {/* Bottom Knot */}
      <g>
        <circle cx="12" cy="43" r="2.8" fill="#8B1E36" />
        <circle cx="11.3" cy="42.3" r="1.1" fill="#B32B4A" />
        <circle cx="12.7" cy="43.7" r="0.8" fill="#581120" />
      </g>
    </svg>
  );
}
