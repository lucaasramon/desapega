// Taxa do cartão de crédito repassada ao comprador.
// O vendedor recebe o preço cheio: o total no cartão é calculado para que,
// depois da taxa do Asaas, sobre exatamente o valor dos itens.
// Usado no checkout (navegador) e no servidor: o valor exibido é o cobrado.
//
// Taxas do Asaas para cartão (confira em asaas.com/precos-e-taxas e ajuste aqui):
//   1x: R$ 0,49 + 2,99% · 2x a 6x: R$ 0,49 + 3,49% · 7x a 12x: R$ 0,49 + 3,99%
// A antecipação (receber as parcelas de uma vez) é opcional e NÃO entra aqui.

export const CARD_MAX_INSTALLMENTS = 12;
/** O Asaas não aceita parcelas menores que R$ 5. */
const MIN_INSTALLMENT = 500;
const FIXED_FEE = 49; // centavos por cobrança

function percentFee(installments: number) {
  if (installments <= 1) return 0.0299;
  if (installments <= 6) return 0.0349;
  return 0.0399;
}

/** Total no cartão (centavos) para o vendedor receber `price` líquido. */
export function cardTotal(price: number, installments: number) {
  return Math.ceil((price + FIXED_FEE) / (1 - percentFee(installments)));
}

export type InstallmentOption = { n: number; total: number; each: number };

/** Opções de parcelamento para um valor (centavos), de 1x até o máximo permitido. */
export function installmentOptions(price: number): InstallmentOption[] {
  const out: InstallmentOption[] = [];
  for (let n = 1; n <= CARD_MAX_INSTALLMENTS; n++) {
    const total = cardTotal(price, n);
    // Como o Asaas: parcela arredondada para baixo; os centavos que sobram vão numa parcela.
    const each = Math.floor(total / n);
    if (n > 1 && each < MIN_INSTALLMENT) break;
    out.push({ n, total, each });
  }
  return out;
}
