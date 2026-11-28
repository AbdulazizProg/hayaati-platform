"use client";

import { useState, useEffect } from "react";
import { AuthGate } from "@/components/auth-gate";
import { AppShell } from "@/components/app-shell";

export default function Home() {
  const [authed, setAuthed] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  // Restore session from sessionStorage after hydration
  useEffect(() => {
    setHydrated(true);
    if (typeof window !== "undefined" && sessionStorage.getItem("hayaati_authed") === "1") {
      setAuthed(true);
    }
     
  }, []);

  if (!hydrated) {
    return <div className="min-h-screen bg-background" />;
  }

  if (!authed) {
    return <AuthGate onAuthed={() => {
      sessionStorage.setItem("hayaati_authed", "1");
      setAuthed(true);
    }} />;
  }

  return <AppShell onLogout={() => {
    sessionStorage.removeItem("hayaati_authed");
    setAuthed(false);
  }} />;
}
