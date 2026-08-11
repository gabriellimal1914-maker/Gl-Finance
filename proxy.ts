import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

/**
 * Proxy do Next.js 16 (renomeado de "middleware"). Roda antes de toda rota
 * que casar com o matcher abaixo, renovando a sessão do Supabase e
 * redirecionando usuários não autenticados para o login.
 */
export async function proxy(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|api|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
