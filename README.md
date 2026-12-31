# Desapego da Mudança

Site simples, feito primeiro para o celular, para vender móveis e objetos antes da mudança.

## Como funciona

1. Você cadastra os itens pelo celular, em **/admin**, tirando fotos na hora. As fotos são reduzidas automaticamente.
2. Você divulga o link do site.
3. A pessoa escolhe os itens, informa nome e WhatsApp, diz se vai retirar ou precisa de entrega e escolhe **Pix, crédito, débito ou boleto**.
4. Os itens ficam **reservados** na hora, para ninguém comprar o mesmo item duas vezes.
5. A pessoa vê as instruções de pagamento (no Pix, aparece a sua chave) e envia o pedido para o seu WhatsApp com um toque.
6. No painel, você marca **Pago** (o item vira "Vendido") ou **Cancelar** (o item volta para a venda).

## Rodando

```bash
npm install
npm run setup    # cria o .env e o banco
npm run demo     # (opcional) cria itens de exemplo com fotos provisórias
npm run dev      # http://localhost:3000  ·  painel: http://localhost:3000/admin
```

A senha inicial do painel é `mudanca123`. Troque em `ADMIN_PASSWORD` no `.env`.

## Personalize no `.env`

No `.env` você define:

- `STORE_NAME`: nome do site.
- `SELLER_NAME`: seu nome.
- `CITY`: cidade onde os itens estão (onde é a retirada).
- `DESTINATION`: para onde você está se mudando. Aparece como "Estou me mudando para ...".
- `PICKUP_START`: primeiro dia de retirada.
- `DEADLINE`: prazo final de retirada.
- `SELLER_WHATSAPP`: seu WhatsApp com DDI e DDD, só números. Ex.: `5511999998888`.
- `PIX_KEY` e `PIX_NAME`: aparecem para quem escolher Pix.
- `PICKUP_INFO`: texto sobre a retirada.
- `ASAAS_API_KEY`, `ASAAS_BASE_URL`, `ASAAS_WEBHOOK_TOKEN`: pagamento automático pelo Asaas (veja abaixo).

## Avisos no WhatsApp

Com `EVOLUTION_API_URL`, `EVOLUTION_API_KEY` e `EVOLUTION_INSTANCE` preenchidos, o site manda pelo WhatsApp:

- **Vendas** (`WHATSAPP_GRUPO_VENDAS`): cada pedido novo e cada pagamento confirmado, pelo Asaas ou marcado no painel.
- **Alertas** (`WHATSAPP_GRUPO_ALERTAS`): falha ao criar pedido ou cobrança no Asaas, webhook recusado, pagamento sem pedido ou de pedido cancelado, e qualquer erro do servidor. O mesmo alerta é enviado no máximo uma vez a cada 10 minutos.

Sem grupos definidos, tudo vai para o `SELLER_WHATSAPP`. Se a Evolution estiver fora do ar, a venda continua normalmente.

## Pagamento pelo Asaas

Sem `ASAAS_API_KEY`, o pagamento é combinado pelo WhatsApp. Com a chave:

1. O comprador informa o CPF no checkout (o Asaas exige) e vai para a página de pagamento do Asaas (Pix, boleto ou crédito à vista). Débito não aparece, porque o Asaas não aceita débito online.
2. No Asaas, em **Integrações → Webhooks**, cadastre `https://SEU-SITE/api/asaas/webhook` com os eventos de cobrança e um token de autenticação. Coloque o mesmo token em `ASAAS_WEBHOOK_TOKEN`.
3. Quando o pagamento é confirmado, o pedido vira "pago" e os itens, "vendidos", sozinhos.

Para testar sem dinheiro de verdade, use uma chave da conta sandbox e `ASAAS_BASE_URL="https://sandbox.asaas.com/api/v3"`.

## Pagamentos

Com o Asaas configurado, o pagamento é automático (veja "Pagamento pelo Asaas"). Sem ele, é combinado pelo WhatsApp.

## Colocando no ar

O site roda na Vercel:

- **Banco:** Postgres no Neon (Vercel → Storage → Neon, ligado ao projeto). A Vercel cria `DATABASE_URL` e `DATABASE_URL_UNPOOLED` sozinha.
- **Fotos:** Vercel Blob (`BLOB_READ_WRITE_TOKEN`, criado ao ligar o Blob ao projeto).
- **Tabelas:** depois de mudar `prisma/schema.prisma`, rode `npx prisma db push` com as URLs do Neon no `.env`.

No computador, use as mesmas URLs do Neon no `.env`. Sem `BLOB_READ_WRITE_TOKEN`, as fotos vão para `data/uploads`.

O site não aparece no Google (`noindex`): só entra quem tem o link.
