import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getAuth } from "./auth/server";

export type SessionUser = { id: string; email: string; name: string };

export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  try {
    const { data } = await getAuth().getSession();
    const user = data?.user;
    if (!user?.id) return null;
    return { id: user.id, email: user.email ?? "", name: user.name ?? "" };
  } catch (err) {
    console.error("Session verification failed", err instanceof Error ? err.message : err);
    return null;
  }
});

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/auth/sign-in");
  return user;
}
