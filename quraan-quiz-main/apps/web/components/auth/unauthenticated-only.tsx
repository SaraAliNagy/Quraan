"use client";

import * as React from "react";
import { useAuth } from "@/lib/auth/auth-context";

type Props = {
  children: React.ReactNode;
};

export function UnauthenticatedOnly({ children }: Props) {
  const { status } = useAuth();
  if (status === "authenticated") {
    return null;
  }
  return <>{children}</>;
}
