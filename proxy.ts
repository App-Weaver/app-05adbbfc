import type { NextRequest } from "next/server";
import { getAuth } from "@/lib/auth/server";

let middleware: ((req: NextRequest) => Promise<Response>) | null = null;

export default async function proxy(request: NextRequest) {
  if (!middleware) middleware = getAuth().middleware({ loginUrl: "/auth/sign-in" });
  return middleware(request);
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/learn/:path*",
    "/concepts/:path*",
    "/cloud/:path*",
    "/contexts/:path*",
    "/glossary/:path*",
    "/progress/:path*",
    "/checklists/:path*",
  ],
};
