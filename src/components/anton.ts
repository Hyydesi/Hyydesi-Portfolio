import { Anton } from "next/font/google";

/**
 * Anton, the condensed display face the services' names (Figma 363:79021)
 * and the "I was created to create" drum are set in. Loaded once here and
 * shared, so the pages that use it fetch it once.
 */
export const anton = Anton({ subsets: ["latin"], weight: "400", display: "swap" });
