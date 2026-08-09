declare global {
  interface Window {
    FlutterwaveCheckout: (options: any) => void;
  }
}

export const FLW_PUBLIC_KEY = "FLWPUBK-b13f71d6b6c2d0d7642fcb0df026c4ca-X";

export interface FlutterwaveCheckoutParams {
  txRef: string;
  amount: number;
  currency?: string;
  email?: string;
  phone: string;
  name: string;
  title?: string;
  description?: string;
  logo?: string;
  onSuccess?: (response: any) => void;
  onClose?: () => void;
}

export function openFlutterwaveInlineCheckout({
  txRef,
  amount,
  currency = "XAF",
  email,
  phone,
  name,
  title = "MoveAfrik",
  description = "Paiement (Checkout)",
  logo = "https://cdn-icons-png.flaticon.com/512/10008/10008906.png",
  onSuccess,
  onClose
}: FlutterwaveCheckoutParams): boolean {
  if (typeof window !== "undefined" && typeof window.FlutterwaveCheckout === "function") {
    try {
      window.FlutterwaveCheckout({
        public_key: FLW_PUBLIC_KEY,
        tx_ref: txRef,
        amount: amount,
        currency: currency,
        payment_options: "card, mobilemoney, ussd",
        customer: {
          email: email || `${phone.replace(/\+/g, "")}@xamostinoman.com`,
          phone_number: phone,
          name: name || "Investisseur Xamos",
        },
        customizations: {
          title: title,
          description: description,
          logo: logo,
        },
        callback: function (data: any) {
          console.log("Flutterwave Inline Payment Success Callback:", data);
          if (onSuccess) {
            onSuccess(data);
          }
        },
        onclose: function () {
          console.log("Flutterwave Inline Payment Modal Closed");
          if (onClose) {
            onClose();
          }
        },
      });
      return true;
    } catch (err) {
      console.error("Error launching Flutterwave Inline Checkout:", err);
      return false;
    }
  }
  return false;
}
