import { one, q } from "./db";

export type Plan = {
  code: "monthly" | "yearly";
  name: string;
  price_dirham: number;
  interval_days: number;
  max_streams: number;
  max_quality: string;
};

export const listPlans = () =>
  q<Plan>("SELECT code,name,price_dirham,interval_days,max_streams,max_quality FROM plans WHERE active ORDER BY price_dirham");
export const getPlan = (code: string) =>
  one<Plan>("SELECT code,name,price_dirham,interval_days,max_streams,max_quality FROM plans WHERE code=$1 AND active", [code]);

/** 25000 -> "25 د.ل" ; 20833 -> "20.833 د.ل" */
export function lyd(dirham: number) {
  const v = dirham / 1000;
  return `${Number.isInteger(v) ? v : v.toFixed(3).replace(/0+$/, "")} د.ل`;
}
