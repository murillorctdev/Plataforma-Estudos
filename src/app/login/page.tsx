"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthContext";
import WelcomePage from "@/components/pages/WelcomePage";

export default function LoginPage() {
  const router = useRouter();
  const { isInitialized, isLoggedIn } = useAuth();

  useEffect(() => {
    if (isInitialized && isLoggedIn) router.replace("/");
  }, [isInitialized, isLoggedIn, router]);

  if (!isInitialized || isLoggedIn) return null;

  return (
    <WelcomePage onContinue={() => {
      localStorage.setItem("cursinho_entered", "true");
      router.push("/");
    }} />
  );
}
