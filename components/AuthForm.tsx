"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import Shield3D from "./Shield3D";
import { useUser } from "./useUser";
import { firstError, loginSchema, registerSchema } from "@/lib/validation";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const { refresh } = useUser();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isLogin = mode === "login";

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    // Same Zod schema the server uses — instant feedback before the request.
    const parsed = (isLogin ? loginSchema : registerSchema).safeParse(values);
    if (!parsed.success) return setError(firstError(parsed.error));

    setBusy(true);
    setError("");
    const res = await fetch(`/api/auth/${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed.data),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) return setError(data.error ?? "Something went wrong");
    await refresh();
    router.push(data.user.role === "admin" ? "/admin" : "/dashboard");
  }

  return (
    <div className="mx-auto grid max-w-5xl items-center gap-10 px-4 py-14 md:grid-cols-2">
      <div className="hidden justify-center md:flex">
        <Shield3D size={280} />
      </div>
      <form onSubmit={submit} className="glass space-y-4 p-8" noValidate>
        <h1 className="text-3xl font-bold">{isLogin ? "Welcome back" : "Create free account"}</h1>
        <p className="text-sm text-white/55">
          {isLogin ? "Sign in to see your scan history." : "Save your scan history. Free forever."}
        </p>
        {!isLogin && <input name="name" placeholder="Your name" className="input" autoComplete="name" />}
        <input name="email" type="email" placeholder="Email" className="input" autoComplete="email" />
        <input
          name="password"
          type="password"
          placeholder={isLogin ? "Password" : "Password (8+ chars, letter & number)"}
          className="input"
          autoComplete={isLogin ? "current-password" : "new-password"}
        />
        {error && <p className="text-sm text-danger">{error}</p>}
        <button className="btn-3d w-full" disabled={busy}>
          {busy ? "Please wait…" : isLogin ? "Sign in" : "Create account"}
        </button>
        <p className="text-center text-sm text-white/55">
          {isLogin ? "New here? " : "Already have an account? "}
          <Link className="text-cyan underline" href={isLogin ? "/register" : "/login"}>
            {isLogin ? "Create an account" : "Sign in"}
          </Link>
        </p>
      </form>
    </div>
  );
}
