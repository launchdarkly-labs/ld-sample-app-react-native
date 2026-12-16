// ToggleWear Mini: sample data, and the LaunchDarkly context.
//
// What to look for in this file:
//   1. Building a context                  -> buildContext()

// ---------------------------------------------------------------------------
// Sample data
// ---------------------------------------------------------------------------

// The people you can "shop as". The first one (Guest) starts selected.
export const SHOPPERS = [
  { key: 'guest', name: 'Guest', role: 'shopper', tier: 'none', anonymous: true },
  { key: 'alex-rivera', name: 'Alex Rivera', role: 'shopper', tier: 'gold', anonymous: false },
  { key: 'diane-whitaker', name: 'Diane Whitaker', role: 'shopper', tier: 'platinum', anonymous: false },
  { key: 'megan-caldwell', name: 'Megan Caldwell', role: 'beta', tier: 'none', anonymous: false },
  { key: 'chris-donovan', name: 'Chris Donovan', role: 'developer', tier: 'none', anonymous: false },
];

// Prices are in whole US dollars. React Native needs each image to be
// loaded with require() and a fixed file name.
export const PRODUCTS = [
  { name: 'ToggleWear Hoodie', price: 68, image: require('../assets/img/hoodie.webp'), earlyAccess: true },
  { name: 'ToggleWear Tee', price: 34, image: require('../assets/img/tee.webp'), earlyAccess: true },
  { name: 'Bucket Hat', price: 34, image: require('../assets/img/bucket-hat.webp'), earlyAccess: true },
  { name: 'Checkerboard Socks', price: 18, image: require('../assets/img/socks.webp'), earlyAccess: true },
  { name: 'ToggleWear Cap', price: 32, image: require('../assets/img/cap.webp'), earlyAccess: false },
  { name: 'Enamel Mug Set', price: 28, image: require('../assets/img/mugs.webp'), earlyAccess: false },
  { name: 'Sticker Pack', price: 12, image: require('../assets/img/stickers.webp'), earlyAccess: false },
  { name: 'Canvas Tote', price: 24, image: require('../assets/img/tote.webp'), earlyAccess: false },
];

// What each value of the announcementOffer flag looks like on the screen.
export const ANNOUNCEMENTS = {
  'free-shipping': { text: 'Free shipping on swag orders over $75 USD', color: '#DDFF46' },
  'first-order-discount': { text: 'New customer, new perks: 10% off your first order. Use code WELCOME', color: '#3DD6F5' },
  'member-message': { text: 'Loyalty status: activated. Enjoy early access and member-only pricing.', color: '#405BFF' },
};

// ---------------------------------------------------------------------------
// LaunchDarkly
// ---------------------------------------------------------------------------

// A context tells LaunchDarkly who a flag is being evaluated for.
// Targeting rules match on its attributes (here: role and tier).
export function buildContext(shopper) {
  return {
    kind: 'user',
    key: shopper.key,
    name: shopper.name,
    anonymous: shopper.anonymous,
    role: shopper.role,
    tier: shopper.tier,
  };
}
