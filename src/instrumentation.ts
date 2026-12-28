// Todo erro não tratado no servidor (páginas, ações, rotas) vira alerta no WhatsApp.
import type { Instrumentation } from "next";

export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { alertar, descreverErro } = await import("@/lib/whatsapp");
  alertar("Erro no servidor", {
    Rota: context.routePath,
    Caminho: `${request.method} ${request.path}`,
    Tipo: context.routeType,
    Erro: descreverErro(err),
  }, { chave: `servidor:${context.routePath}:${descreverErro(err)}` });
};
