"use client";

import useAutoLogout from "./login/useAutoLogout";

export default function GlobalProviders({ children }: { children: React.ReactNode }) {
  useAutoLogout(); // hook runs everywhere
  return <>{children}</>;
}
