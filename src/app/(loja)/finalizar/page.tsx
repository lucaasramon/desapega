import { CheckoutForm } from "@/components/checkout-form";
import { asaasEnabled, availableMethods } from "@/lib/payments";

export const dynamic = "force-dynamic";

export default function FinalizarPage() {
  return <CheckoutForm methods={availableMethods()} askCpf={asaasEnabled()} />;
}
