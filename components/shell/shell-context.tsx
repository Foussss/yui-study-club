"use client";

import { createContext, useContext } from "react";

type ShellValue = {
  openNav: () => void;
};

export const ShellContext = createContext<ShellValue>({ openNav: () => {} });

export function useShell(): ShellValue {
  return useContext(ShellContext);
}
