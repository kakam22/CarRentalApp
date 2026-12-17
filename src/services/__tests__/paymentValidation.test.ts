import { validateCard, validateMobilePayPhone } from '../paymentValidation';

const validCard = {
  cardNumber: '4242 4242 4242 4242',
  cardHolder: 'John Doe',
  expiry: '12/27',
  cvv: '123',
};
const today = new Date(2026, 11, 17); // 17 December 2026

describe('validateCard', () => {
  it('accepts a complete card', () => {
    expect(validateCard(validCard, today)).toBeNull();
  });

  it.each([
    ['card number too short', { cardNumber: '4242' }, 'Please enter a valid card number.'],
    ['card number with letters', { cardNumber: '4242 abcd 4242 4242' }, 'Please enter a valid card number.'],
    ['missing cardholder', { cardHolder: '  ' }, "Please enter the cardholder's name."],
    ['expiry in the wrong format', { expiry: '1227' }, 'Please enter the expiry date as MM/YY.'],
    ['month 13', { expiry: '13/27' }, 'Please enter the expiry date as MM/YY.'],
    ['expired card', { expiry: '11/26' }, 'This card has expired.'],
    ['CVV too short', { cvv: '12' }, 'Please enter the 3 or 4 digit CVV.'],
  ])('rejects %s', (_case, change, message) => {
    expect(validateCard({ ...validCard, ...change }, today)).toBe(message);
  });

  it('accepts a card that expires this month', () => {
    expect(validateCard({ ...validCard, expiry: '12 / 26' }, today)).toBeNull();
  });
});

describe('validateMobilePayPhone', () => {
  it.each(['+45 12 34 56 78', '12345678', ' 12345678 '])('accepts %p', (phone) => {
    expect(validateMobilePayPhone(phone)).toBeNull();
  });

  it.each(['', '1234', 'call me'])('rejects %p', (phone) => {
    expect(validateMobilePayPhone(phone)).toMatch(/MobilePay/);
  });
});
