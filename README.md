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
- `CITY`: sua cidade.
- `DEADLINE`: prazo final de retirada.
- `SELLER_WHATSAPP`: seu WhatsApp com DDI e DDD, só números. Ex.: `5511999998888`.
- `PIX_KEY` e `PIX_NAME`: aparecem para quem escolher Pix.
- `PICKUP_INFO`: texto sobre a retirada.

## Pagamentos

Hoje o pagamento é combinado com você, como descrito em "Como funciona".

Quando escolher uma plataforma (Mercado Pago, PagSeguro, Asaas, Stripe...), basta implementar `createPayment()` em `src/lib/payments.ts`. Ela retorna o link de pagamento, e o site já redireciona o comprador para ele.

## Colocando no ar

O site guarda o banco (SQLite) e as fotos (`data/uploads`) no próprio servidor. Por isso, use uma hospedagem com disco persistente, como Railway, Render (com disk) ou uma VPS:

```bash
npm run build && npm start
```

O site não aparece no Google (`noindex`): só entra quem tem o link.
