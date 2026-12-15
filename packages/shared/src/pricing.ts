import type { PackageType } from "./schemas/index.js";

export interface PriceEstimateInput {
  packageType: PackageType;
  screenCount: number;
  hasLogin: boolean;
  hasReport: boolean;
}

export interface PriceBreakdownLine {
  label: string;
  amount: number;
}

export interface PriceEstimateResult {
  subtotal: number;
  multiplier: number;
  estimatedPrice: number;
  includedRounds: number;
  extraRoundPrice: number;
  breakdown: PriceBreakdownLine[];
}

const BASE_PRICE = 1_000_000;
const PER_SCREEN_PRICE = 400_000;
const LOGIN_PRICE = 800_000;
const REPORT_PRICE = 500_000;
const MIN_EXTRA_ROUND_PRICE = 200_000;

export function includedRoundsForPackage(packageType: PackageType): number {
  switch (packageType) {
    case "SKETCH":
      return 1;
    case "SMALL_TOOL":
      return 2;
    case "MINI_APP":
      return 3;
  }
}

export function calculateExtraRoundPrice(packagePrice: number): number {
  if (packagePrice <= 0) {
    return MIN_EXTRA_ROUND_PRICE;
  }
  const twentyPercent = Math.round(packagePrice * 0.2);
  return Math.max(MIN_EXTRA_ROUND_PRICE, twentyPercent);
}

/**
 * Công thức ước giá đã chốt (Q3, Q4, Q16):
 * Nền 1.000.000 + 400.000 × số màn hình + 800.000 (nếu có đăng nhập) + 500.000 (nếu có báo cáo).
 * - Gói SKETCH (Phác thảo): miễn phí (0 đ).
 * - Gói SMALL_TOOL (Công cụ nhỏ): lấy 50% kết quả công thức (Q16).
 * - Gói MINI_APP: 100% kết quả công thức.
 */
export function estimatePrice(input: PriceEstimateInput): PriceEstimateResult {
  const safeScreens = Math.max(1, Math.min(20, Math.floor(input.screenCount)));
  const includedRounds = includedRoundsForPackage(input.packageType);

  if (input.packageType === "SKETCH") {
    return {
      subtotal: 0,
      multiplier: 0,
      estimatedPrice: 0,
      includedRounds,
      extraRoundPrice: MIN_EXTRA_ROUND_PRICE,
      breakdown: [{ label: "Gói Phác thảo (miễn phí)", amount: 0 }],
    };
  }

  const screensCost = safeScreens * PER_SCREEN_PRICE;
  const loginCost = input.hasLogin ? LOGIN_PRICE : 0;
  const reportCost = input.hasReport ? REPORT_PRICE : 0;
  const subtotal = BASE_PRICE + screensCost + loginCost + reportCost;
  const multiplier = input.packageType === "SMALL_TOOL" ? 0.5 : 1;
  const estimatedPrice = Math.round(subtotal * multiplier);

  const breakdown: PriceBreakdownLine[] = [
    { label: "Nền dự án", amount: BASE_PRICE },
    { label: `${safeScreens} màn hình × 400.000 đ`, amount: screensCost },
    { label: "Đăng nhập người dùng", amount: loginCost },
    { label: "Báo cáo / tổng hợp", amount: reportCost },
  ];

  if (multiplier !== 1) {
    breakdown.push({
      label: "Hệ số gói Công cụ nhỏ (50%)",
      amount: estimatedPrice - subtotal,
    });
  }

  return {
    subtotal,
    multiplier,
    estimatedPrice,
    includedRounds,
    extraRoundPrice: calculateExtraRoundPrice(estimatedPrice),
    breakdown,
  };
}

export function formatVnd(amount: number): string {
  return `${amount.toLocaleString("vi-VN")} đ`;
}
