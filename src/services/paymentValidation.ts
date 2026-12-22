
export type CheckoutMethod = 'card' | 'mobilepay';

export interface CardDetails {
  cardNumber: string;
  cardHolder: string;
  expiry: string;
  cvv: string;
}

const digitsOnly = (value: string) => value.replace(/[\s-]/g, '');

export function validateCard(card: CardDetails, now: Date = new Date()): string | null {
  const number = digitsOnly(card.cardNumber);
  if (!/^\d{13,19}$/.test(number)) return 'Please enter a valid card number.';
  if (!card.cardHolder.trim()) return "Please enter the cardholder's name.";

  const expiry = card.expiry.replace(/\s/g, '').match(/^(\d{2})\/(\d{2})$/);
  const month = expiry ? Number(expiry[1]) : 0;
  if (!expiry || month < 1 || month > 12) return 'Please enter the expiry date as MM/YY.';
  const year = 2000 + Number(expiry[2]);
  if (year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1)) {
    return 'This card has expired.';
  }

  if (!/^\d{3,4}$/.test(card.cvv.trim())) return 'Please enter the 3 or 4 digit CVV.';
  return null;
}

export function validateMobilePayPhone(phone: string): string | null {
  if (!/^\+?[0-9 ]{8,20}$/.test(phone.trim())) {
    return 'Please enter the phone number registered with MobilePay.';
  }
  return null;
}
