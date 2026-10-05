// Form checks for the Payment step. No real payment is made; these only make sure
// the fields look filled in correctly before showing the confirmation.

export interface PaymentForm {
  cardNumber: string;
  cardholderName: string;
  expiry: string;
  cvv: string;
  street: string;
  city: string;
  zip: string;
}

// Groups digits in fours as the user types: "4242424242424242" -> "4242 4242 4242 4242".
export function formatCardNumber(input: string): string {
  const digits = input.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

// Inserts the slash for the expiry date: "0927" -> "09/27".
export function formatExpiry(input: string): string {
  const digits = input.replace(/\D/g, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

// Returns the first problem found, or null when the form is valid.
export function validatePayment(form: PaymentForm): string | null {
  if (form.cardNumber.replace(/\s/g, '').length !== 16) {
    return 'Card number must be 16 digits.';
  }
  if (form.cardholderName.trim().length === 0) {
    return 'Please enter the cardholder name.';
  }
  const expiry = /^(\d{2})\/(\d{2})$/.exec(form.expiry);
  if (!expiry || Number(expiry[1]) < 1 || Number(expiry[1]) > 12) {
    return 'Expiry date must be MM / YY.';
  }
  if (!/^\d{3,4}$/.test(form.cvv)) {
    return 'CVV must be 3 or 4 digits.';
  }
  if (!form.street.trim() || !form.city.trim() || !form.zip.trim()) {
    return 'Please fill in your billing address.';
  }
  return null;
}

// Short pseudo-random booking reference until the backend issues real ones.
export function createBookingId(): string {
  return `BK-${Date.now().toString(36).toUpperCase().slice(-6)}`;
}
