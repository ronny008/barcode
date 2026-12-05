"use client";

import React, { useMemo } from "react";

interface Ean13BarcodeProps {
  code: string;
  fluid?: boolean;
}

const L_PATTERNS: Record<string, string> = {
  "0": "0001101",
  "1": "0011001",
  "2": "0010011",
  "3": "0111101",
  "4": "0100011",
  "5": "0110001",
  "6": "0101111",
  "7": "0111011",
  "8": "0110111",
  "9": "0001011",
};

const G_PATTERNS: Record<string, string> = {
  "0": "0100111",
  "1": "0110011",
  "2": "0011011",
  "3": "0100001",
  "4": "0011101",
  "5": "0111001",
  "6": "0000101",
  "7": "0010001",
  "8": "0001001",
  "9": "0010111",
};

const R_PATTERNS: Record<string, string> = {
  "0": "1110010",
  "1": "1100110",
  "2": "1101100",
  "3": "1000010",
  "4": "1011100",
  "5": "1001110",
  "6": "1010000",
  "7": "1000100",
  "8": "1001000",
  "9": "1110100",
};

const FIRST_DIGIT_PARITY: Record<string, string> = {
  "0": "LLLLLL",
  "1": "LLGLGG",
  "2": "LLGGLG",
  "3": "LLGGGL",
  "4": "LGLLGG",
  "5": "LGGLLG",
  "6": "LGGGLL",
  "7": "LGLGLG",
  "8": "LGLGGL",
  "9": "LGGLGL",
};

function encodeEan13(rawCode: string): string {
  const digits = rawCode.replace(/\D/g, "").padEnd(13, "0").slice(0, 13);
  const first = digits[0];
  const parity = FIRST_DIGIT_PARITY[first] || "LLLLLL";

  let bits = "101"; // Start guard
  for (let i = 1; i <= 6; i++) {
    const d = digits[i];
    bits += parity[i - 1] === "L" ? L_PATTERNS[d] : G_PATTERNS[d];
  }
  bits += "01010"; // Center guard
  for (let i = 7; i <= 12; i++) {
    const d = digits[i];
    bits += R_PATTERNS[d];
  }
  bits += "101"; // End guard
  return bits;
}

export const Ean13Barcode = React.memo(function Ean13Barcode({
  code,
  fluid = false,
}: Ean13BarcodeProps) {
  const bits = useMemo(() => encodeEan13(code), [code]);

  // Group consecutive 1s into rect runs for crisp SVG rendering
  const bars = useMemo(() => {
    const result: { x: number; width: number; isGuard: boolean }[] = [];
    let i = 0;
    while (i < bits.length) {
      if (bits[i] === "1") {
        const start = i;
        while (i < bits.length && bits[i] === "1") {
          i++;
        }
        const isGuard =
          start < 3 ||
          (start >= 45 && start < 50) ||
          start >= bits.length - 3;
        result.push({ x: start, width: i - start, isGuard });
      } else {
        i++;
      }
    }
    return result;
  }, [bits]);

  return (
    <div
      className={
        fluid
          ? "flex w-full flex-col items-center select-none"
          : "flex flex-col items-center select-none"
      }
    >
      <svg
        viewBox={`0 0 ${bits.length} 36`}
        className={fluid ? "h-auto w-full" : "h-9 w-[124px]"}
        shapeRendering="crispEdges"
        aria-label={`EAN-13 barcode ${code}`}
      >
        {bars.map((bar, idx) => (
          <rect
            key={idx}
            x={bar.x}
            y={0}
            width={bar.width}
            height={bar.isGuard ? 36 : 32}
            fill="#111827"
          />
        ))}
      </svg>
      <span className="mt-0.5 font-mono text-[10px] tracking-[0.14em] text-slate-700">
        {code}
      </span>
    </div>
  );
});
