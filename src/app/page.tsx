"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { BrandedLoader } from "@/components/layout/branded-loader";
import { useAuth } from "@/context/auth-context";

export default function HomePage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading) {
      router.replace(user ? "/dashboard" : "/login");
    }
  }, [isLoading, user, router]);

  return <BrandedLoader />;
}
