"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import Link from "next/link";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/api";

export default function Login() {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [key, setKey] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [loginInitiated, setLoginInitiated] = useState(false);

  const router = useRouter();

  const handleManualLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const response: any = await apiRequest("/auth/login", {
        method: "POST",
        body: { email, password },
      });

      localStorage.setItem("authToken", response.access_token);
      localStorage.setItem("user", JSON.stringify(response.user));

      router.push("/dashboard");
    } catch (error) {
      console.error("Manual Login error:", error);
      toast({
        variant: "destructive",
        title: "Login Failed",
        description: "Please check your credentials.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSSOLogin = async (cred: string, code: string) => {
    setIsLoading(true);
    try {
      const map: { [key: string]: string } = {
        tnr: "tUrNer",
        act: "AshleYcT",
        act1: "Ashleyct1",
      };

      const params = new URLSearchParams();
      params.append("grant_type", "password");
      params.append("AuthCode", map[code]);

      const tokenRes = await axios.post(
        "https://posapi.iconnectgroup.com/Api/GetAuthToken",
        params.toString(),
        {
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          withCredentials: true,
        }
      );

      const token = tokenRes.data.access_token;
      if (!token) throw new Error("Failed to get external token.");

      localStorage.setItem("externalAuthToken", token);

      const loginRes = await axios.post(
        "https://posapi.iconnectgroup.com/Api/Wms/UserLogin",
        { EncryptedCred: cred },
        {
          headers: { Authorization: `Bearer ${token}` },
          withCredentials: true,
        }
      );

      const externalUser = loginRes.data;
      if (!externalUser?.EmailID)
        throw new Error("Failed to fetch user data from external system.");

      const localAuthResponse = await apiRequest<{
        access_token: string;
        user: any;
      }>("/auth/sso-sync", {
        method: "POST",
        body: {
          email: externalUser.EmailID,
        },
      });

      if (!localAuthResponse?.access_token)
        throw new Error("Local SSO sync failed. User might not exist.");

      // Successful login
      localStorage.setItem("authToken", localAuthResponse.access_token);
      localStorage.setItem("user", JSON.stringify(localAuthResponse.user));

      router.push("/dashboard");
    } catch (error: any) {
      console.error("SSO Login error:", error);

      toast({
        variant: "destructive",
        title: "SSO Login Failed",
        description:
          error?.message ||
          "Unexpected error occurred during SSO Login. Please try again.",
      });

      router.push("/login");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const rawQuery = window.location.search;
    const match = rawQuery.match(/[?&]login=([^&]*)/);
    const codeMatch = rawQuery.match(/[?&]code=([^&]*)/);

    const foundKey = match ? match[1] : null;
    const foundCode = codeMatch ? codeMatch[1] : null;

    setKey(foundKey);
    setCode(foundCode);

    if (foundKey && foundCode && !loginInitiated) {
      setLoginInitiated(true);
      handleSSOLogin(foundKey, foundCode);
    }
  }, [loginInitiated]);

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-blue-900 via-blue-800 to-blue-900 relative overflow-hidden">
      <div className="absolute inset-0 w-full h-full overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-32 h-32 bg-blue-400/20 rounded-full blur-xl transform rotate-45" />
        <div className="absolute bottom-1/4 right-1/4 w-32 h-32 bg-blue-400/20 rounded-full blur-xl" />
        <div className="absolute top-1/2 left-1/2 w-40 h-40 bg-blue-400/20 rounded-full blur-xl transform -translate-x-1/2 -translate-y-1/2" />
      </div>

      <Card className="w-full max-w-md mx-4 bg-white/95 backdrop-blur-sm">
        <CardHeader className="space-y-4 items-center">
          <h2 className="text-2xl font-semibold text-center">Login</h2>
        </CardHeader>
        <CardContent>
          {key === null ? (
            <form onSubmit={handleManualLogin} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-medium">
                  Email
                </label>
                <Input
                  id="email"
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="password" className="text-sm font-medium">
                  Password
                </label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <Button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                disabled={isLoading}
              >
                {isLoading ? "Signing in..." : "Sign in"}
              </Button>
              <p className="text-center text-sm text-gray-600 mt-4">
                Don't have an account?{" "}
                <Link
                  href="/register"
                  className="text-blue-600 hover:text-blue-800 font-medium"
                >
                  Register here
                </Link>
              </p>
            </form>
          ) : (
            <p className="text-center text-neutral-600">
              {isLoading ? "Logging in..." : "Processing SSO login..."}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
