import type { ReactNode } from "react";
import { AppShell } from "@/app/components/layout/app-shell";

export default function InventoryLayout({ children }: { children: ReactNode }) {
  return <AppShell activePath="/admin/inventario">{children}</AppShell>;
}
