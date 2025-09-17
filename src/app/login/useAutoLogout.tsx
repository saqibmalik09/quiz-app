"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function useAutoLogout() {
  const router = useRouter();

  useEffect(() => {
    const checkTokenExpiry = () => {
      const token = localStorage.getItem("authToken");
      if (token==null || token=="null") {
        return};

      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const currentTime = Date.now() / 1000;

        if (payload.exp < currentTime) {

          localStorage.removeItem("authToken");
          localStorage.removeItem("user");
           window.location.href = '/login'
        }
      } catch (error) {
        // localStorage.removeItem("authToken");
        // localStorage.removeItem("user");
        //  window.location.href = '/login'
      }
    };

    // Check immediately
    checkTokenExpiry();
    
    // Check every minute
    const interval = setInterval(checkTokenExpiry, 60000);

    return () => clearInterval(interval);
  }, [router]);
}