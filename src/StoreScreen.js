// ToggleWear Mini: the store.
//
// What to look for in this file:
//   1. Reading flag values with hooks      -> Announcement, StoreScreen
//   2. Switching to a different context    -> switchShopper()
//   3. Listening for flag changes          -> the useEffect() in StoreScreen
//   4. Finding out why a flag has its value -> FlagTable, describeReason()
//   5. Sending a custom event              -> addToCart()
//
// The SDK is started in App.js. The shoppers, the products and
// buildContext() are in data.js.

import { useEffect, useRef, useState } from 'react';
import { Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import {
  useBoolVariation,
  useBoolVariationDetail,
  useLDClient,
  useStringVariation,
  useStringVariationDetail,
} from '@launchdarkly/react-native-client-sdk';
import { ANNOUNCEMENTS, PRODUCTS, SHOPPERS, buildContext } from './data';

export default function StoreScreen() {
  const [shopper, setShopper] = useState(SHOPPERS[0]);
  const [switching, setSwitching] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [changeLog, setChangeLog] = useState([]);
  const [eventLog, setEventLog] = useState([]);
  const scroll = useRef(null);
  const bestSellersTop = useRef(0);

  // The LaunchDarkly client, for the things that hooks do not cover.
  const ldClient = useLDClient();

  // --- Flag: earlyAccessDrop (boolean) -------------------------------------
  // A flag hook reads the value for the current context. The second
  // argument is the fallback value, used when the flag does not exist or
  // LaunchDarkly cannot be reached.
  //
  // There is no change listener here. When someone changes the flag in
  // LaunchDarkly, the hook gives React the new value and this component
  // is drawn again.
  const earlyAccessDrop = useBoolVariation('earlyAccessDrop', false);

  // --- Flag: memberPricing (boolean) ----------------------------------------
  const memberPricing = useBoolVariation('memberPricing', false);

  // Members pay 15% less.
  const products = PRODUCTS.map((product) => ({
    ...product,
    memberPrice: memberPricing ? Math.round(product.price * 0.85) : null,
  }));

  // Listen for flag changes. Hooks are enough to keep the screen up to
  // date, so this listener is only here to fill the log. It runs when
  // someone changes a flag in LaunchDarkly and the change affects the
  // current context, and also when you switch shoppers.
  const lastValues = useRef({});
  useEffect(() => {
    // Remember the values we start with, to compare later ones against.
    lastValues.current = ldClient.allFlags();

    // `changedKeys` is the list of flag keys that have new data.
    function logChanges(context, changedKeys) {
      const values = ldClient.allFlags();
      const time = new Date().toLocaleTimeString();
      const lines = [];
      for (const key of changedKeys) {
        // The first value of a flag is not a change. A flag's settings
        // can also change without changing the value we get.
        const previous = lastValues.current[key];
        if (previous !== undefined && values[key] !== previous) {
          lines.push(`${time}  ${key}: ${previous} → ${values[key]}`);
        }
      }
      lastValues.current = values;
      if (lines.length > 0) {
        setChangeLog((log) => [...lines, ...log]);
      }
    }

    ldClient.on('change', logChanges);
    return () => ldClient.off('change', logChanges);
  }, [ldClient]);

  // Tell LaunchDarkly we are now a different shopper. The SDK fetches the
  // flag values for the new context, and the hooks draw the screen again.
  async function switchShopper(newShopper) {
    setMenuOpen(false);
    setShopper(newShopper);

    // Lock the menu until this switch finishes. Two switches at the same
    // time could finish in the wrong order and show the wrong shopper.
    setSwitching(true);

    try {
      // waitForNetworkResults waits for the values from LaunchDarkly, not
      // the ones the SDK saved the last time this shopper was used.
      await ldClient.identify(buildContext(newShopper), { timeout: 5, waitForNetworkResults: true });
    } catch (error) {
      // If LaunchDarkly cannot be reached, identify() fails after the
      // timeout. The flags then use their saved or fallback values.
      console.warn(`LaunchDarkly could not switch shoppers. ${error.message}`);
    }

    setSwitching(false);
  }

  // --- Custom event: add-to-cart ---------------------------------------------
  // Sends a custom event to LaunchDarkly for the current shopper. Metrics
  // count these events, so you can measure what a flag change does to your
  // shoppers.
  function addToCart(product) {
    // "add-to-cart" is the event key. A metric in LaunchDarkly listens for
    // this key. The data is optional and can be any JSON.
    ldClient.track('add-to-cart', { product });

    const time = new Date().toLocaleTimeString();
    setEventLog((log) => [`${time}  add-to-cart: ${product}`, ...log]);
  }

  return (
    <ScrollView ref={scroll} style={styles.screen} contentContainerStyle={styles.content}>
      <View>
        <Announcement />

        <View style={styles.nav}>
          <Logo />
          <Text style={styles.brand} numberOfLines={1}>ToggleWear</Text>
          <View style={styles.spacer} />
          <Text style={styles.shopAs}>Shop as</Text>
          <Pressable
            testID="shopper-select"
            accessibilityRole="button"
            accessibilityLabel={`Shop as ${shopper.name}`}
            disabled={switching}
            onPress={() => setMenuOpen(true)}
            style={styles.menuButton}
          >
            <Text style={styles.menuText} numberOfLines={1}>{shopper.name} ▾</Text>
          </Pressable>
        </View>

        <View style={styles.hero}>
          <Text style={[styles.eyebrow, styles.white]}>LAUNCHDARKLY SWAG</Text>
          <Text style={styles.heroTitle} accessibilityRole="header">Official swag for all Control Freaks.</Text>
          <Pressable
            accessibilityRole="button"
            style={styles.button}
            onPress={() => scroll.current.scrollTo({ y: bestSellersTop.current, animated: true })}
          >
            <Text style={styles.buttonText}>Shop swag</Text>
          </Pressable>
          <Image
            source={require('../assets/img/hero.webp')}
            style={styles.heroImage}
            accessibilityLabel="A person wearing a black ToggleWear hoodie"
          />
        </View>
      </View>

      {/* Flag: earlyAccessDrop. The section is only drawn when it is true. */}
      {earlyAccessDrop && (
        <View testID="early-access" style={[styles.panel, styles.panelLime]}>
          <Text style={styles.eyebrow}>EARLY ACCESS</Text>
          <Text style={styles.heading} accessibilityRole="header">The new drop, before everyone else.</Text>
          <ProductGrid products={products.filter((product) => product.earlyAccess)} addToCart={addToCart} />
        </View>
      )}

      {/* Flag: memberPricing. It decides whether products have a member price. */}
      <View style={styles.panel} onLayout={(event) => { bestSellersTop.current = event.nativeEvent.layout.y; }}>
        <Text style={styles.heading} accessibilityRole="header">Best sellers</Text>
        <ProductGrid products={products} addToCart={addToCart} />
      </View>

      <View style={[styles.panel, styles.panelDark]}>
        <Text style={[styles.eyebrow, styles.white]}>UNDER THE HOOD</Text>
        <Text style={[styles.heading, styles.white]} accessibilityRole="header">What LaunchDarkly sees</Text>

        <Text style={styles.subHeading} accessibilityRole="header">Context</Text>
        <Text testID="context-view" style={[styles.code, styles.white]}>
          {JSON.stringify(ldClient.getContext() ?? buildContext(shopper), null, 2)}
        </Text>

        <Text style={[styles.subHeading, styles.gapAbove]} accessibilityRole="header">Flags</Text>
        <FlagTable />

        <Text style={[styles.subHeading, styles.gapAbove]} accessibilityRole="header">Change listener log</Text>
        {changeLog.map((line, index) => (
          <Text key={changeLog.length - index} style={[styles.code, styles.white, styles.logLine]}>{line}</Text>
        ))}
        <Text style={[styles.code, styles.muted]}>
          Change a flag in LaunchDarkly, or switch shoppers, and the changes show up here.
        </Text>

        <Text style={[styles.subHeading, styles.gapAbove]} accessibilityRole="header">Custom event log</Text>
        {eventLog.map((line, index) => (
          <Text key={eventLog.length - index} style={[styles.code, styles.white, styles.logLine]}>{line}</Text>
        ))}
        <Text style={[styles.code, styles.muted]}>
          Add something to your cart, and the event sent to LaunchDarkly shows up here.
        </Text>
      </View>

      <Text style={styles.footer}>ToggleWear Mini is a LaunchDarkly sample app. Nothing here is really for sale.</Text>

      {/* The "Shop as" menu. React Native has no built-in menu, so this is a
          list of buttons in a Modal. */}
      <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
        <Pressable style={styles.menuBackdrop} onPress={() => setMenuOpen(false)}>
          <View style={styles.menu}>
            {SHOPPERS.map((each) => (
              <Pressable
                key={each.key}
                testID={`shopper-${each.key}`}
                accessibilityRole="button"
                style={styles.menuItem}
                onPress={() => switchShopper(each)}
              >
                <Text style={styles.menuText}>{each.name}</Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </ScrollView>
  );
}

// --- Flag: announcementOffer (string) ---------------------------------------

function Announcement() {
  const offer = useStringVariation('announcementOffer', 'free-shipping');

  const announcement = ANNOUNCEMENTS[offer] || ANNOUNCEMENTS['free-shipping'];
  return (
    <View style={[styles.announcement, { backgroundColor: announcement.color }]}>
      <Text testID="announcement" style={[styles.code, styles.center, offer === 'member-message' && styles.white]}>
        {announcement.text}
      </Text>
    </View>
  );
}

// As many columns as fit, each at least 140 wide.
function ProductGrid({ products, addToCart }) {
  const { width } = useWindowDimensions();
  const gridWidth = width - 2 * (10 + 24); // the panel's margin and padding
  const columns = Math.max(1, Math.floor((gridWidth + 20) / (140 + 20)));
  const cardWidth = (gridWidth - 20 * (columns - 1)) / columns;

  return (
    <View style={styles.grid}>
      {products.map((product) => (
        <ProductCard key={product.name} product={product} width={cardWidth} addToCart={addToCart} />
      ))}
    </View>
  );
}

function ProductCard({ product, width, addToCart }) {
  return (
    <View style={{ width }}>
      {/* "accessible" makes screen readers read the card as one item. */}
      <View accessible>
        <Image source={product.image} style={styles.cardImage} />
        <Text style={styles.cardName}>{product.name}</Text>
        {product.memberPrice === null ? (
          <Text style={styles.price}>${product.price} USD</Text>
        ) : (
          <>
            <Text style={styles.price}>
              <Text style={styles.oldPrice}>${product.price}</Text> ${product.memberPrice} USD
            </Text>
            <Text style={styles.badge}>Member price</Text>
          </>
        )}
      </View>
      <Pressable
        testID={`add-to-cart-${product.name}`}
        accessibilityRole="button"
        accessibilityLabel={`Add ${product.name} to cart`}
        style={styles.cartButton}
        onPress={() => addToCart(product.name)}
      >
        <Text style={styles.cartButtonText}>Add to cart</Text>
      </Pressable>
    </View>
  );
}

// --- "What LaunchDarkly sees" panel -----------------------------------------

function FlagTable() {
  // useBoolVariation() gives only the value. useBoolVariationDetail() also
  // gives the reason for the value, such as which rule matched.
  const rows = [
    ['announcementOffer', useStringVariationDetail('announcementOffer', 'free-shipping')],
    ['earlyAccessDrop', useBoolVariationDetail('earlyAccessDrop', false)],
    ['memberPricing', useBoolVariationDetail('memberPricing', false)],
  ];
  return (
    <View>
      <FlagRow cells={['Flag key', 'Value', 'Reason']} bold />
      {rows.map(([key, detail]) => (
        <FlagRow key={key} testID={`flag-${key}`} cells={[key, String(detail.value), describeReason(detail.reason)]} />
      ))}
    </View>
  );
}

// A reason looks like { kind: 'RULE_MATCH', ruleIndex: 0, ruleId: '...' }.
// The kinds you will see most are:
//   OFF          the flag is off
//   FALLTHROUGH  the flag is on, and no rule matched: the default rule
//   RULE_MATCH   a targeting rule matched
//   ERROR        the flag could not be evaluated, so you got the fallback
function describeReason(reason) {
  if (!reason) {
    return '';
  }
  if (reason.kind === 'RULE_MATCH') {
    return `RULE_MATCH (rule ${reason.ruleIndex + 1})`;
  }
  if (reason.kind === 'ERROR') {
    return `ERROR (${reason.errorKind})`;
  }
  return reason.kind;
}

function FlagRow({ cells, bold, testID }) {
  // Each column is as wide as its longest text needs.
  const widths = [17, 20, 22];
  return (
    <View accessible testID={testID} style={styles.flagRow}>
      {cells.map((cell, index) => (
        <Text key={index} numberOfLines={1} style={[styles.flagCell, { flex: widths[index] }, bold && styles.bold]}>
          {cell}
        </Text>
      ))}
    </View>
  );
}

// The LaunchDarkly logo, drawn from the path in the web page's logo.svg.
function Logo() {
  return (
    <Svg width={22} height={22} viewBox="0 0 216 214.94" accessible={false}>
      <Path
        fill="#FFFFFF"
        d="M109.8,214.94a4.87,4.87,0,0,1-4.26-2.66,4.5,4.5,0,0,1,.44-4.82l50.49-69.53L68,174.11a4.61,4.61,0,0,1-1.9.41,4.77,4.77,0,0,1-4.52-3.4,4.57,4.57,0,0,1,2-5.21L141.33,120,4.41,112.13a4.69,4.69,0,0,1,0-9.36l137-7.87L63.61,49a4.56,4.56,0,0,1-1.94-5.2,4.74,4.74,0,0,1,4.51-3.4,4.6,4.6,0,0,1,1.9.4L156.5,77,106,7.48a4.56,4.56,0,0,1-.44-4.83A4.84,4.84,0,0,1,109.84,0a4.59,4.59,0,0,1,3.28,1.41L213.77,102.05a7.65,7.65,0,0,1,0,10.8L113.08,213.53A4.59,4.59,0,0,1,109.8,214.94Z"
      />
    </Svg>
  );
}

// ---------------------------------------------------------------------------
// Styles: the colours and sizes of the ToggleWear web page
// ---------------------------------------------------------------------------

const LIME = '#DDFF46';
const BLUE = '#405BFF';
const INK = '#191919';
const MONO = Platform.select({ ios: 'Menlo', default: 'monospace' });

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: INK },
  content: { gap: 10 },
  white: { color: '#FFFFFF' },
  muted: { color: '#A7A9AC' },
  center: { textAlign: 'center' },
  bold: { fontWeight: 'bold' },
  spacer: { flex: 1 },
  code: { fontFamily: MONO, fontSize: 12, lineHeight: 16, color: INK },

  announcement: { minHeight: 36, justifyContent: 'center', paddingVertical: 8, paddingHorizontal: 16 },

  nav: { flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingHorizontal: 16, backgroundColor: '#101010' },
  brand: { marginLeft: 8, fontSize: 22, fontWeight: 'bold', color: '#FFFFFF' },
  shopAs: { fontSize: 15, color: '#A7A9AC' },
  menuButton: { paddingVertical: 12, paddingLeft: 10 },
  menuText: { fontSize: 15, color: '#FFFFFF' },
  menuBackdrop: { flex: 1, alignItems: 'flex-end', paddingTop: 110, paddingRight: 12, backgroundColor: 'rgba(0, 0, 0, 0.4)' },
  menu: { minWidth: 180, paddingVertical: 8, borderRadius: 12, backgroundColor: '#2C2C2C' },
  menuItem: { paddingVertical: 12, paddingHorizontal: 16 },

  hero: { paddingVertical: 40, paddingHorizontal: 24 },
  heroTitle: { fontSize: 36, lineHeight: 42, fontWeight: 'bold', color: '#FFFFFF' },
  button: { alignSelf: 'flex-start', marginTop: 28, paddingVertical: 14, paddingHorizontal: 28, borderRadius: 12, backgroundColor: LIME },
  buttonText: { fontSize: 16, fontWeight: '600', color: INK },
  heroImage: { width: '100%', height: undefined, aspectRatio: 900 / 780, marginTop: 40, borderRadius: 30 },

  panel: { marginHorizontal: 10, paddingVertical: 32, paddingHorizontal: 24, borderRadius: 30, backgroundColor: '#FFFFFF' },
  panelLime: { backgroundColor: LIME },
  panelDark: { backgroundColor: '#2C2C2C' },
  eyebrow: { fontFamily: MONO, fontSize: 12, letterSpacing: 1, marginBottom: 12, color: INK },
  heading: { fontSize: 28, lineHeight: 34, fontWeight: 'bold', marginBottom: 24, color: INK },
  subHeading: { fontFamily: MONO, fontSize: 13, fontWeight: 'bold', marginBottom: 12, color: LIME },
  gapAbove: { marginTop: 32 },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 20 },
  cardImage: { width: '100%', height: undefined, aspectRatio: 400 / 568, borderRadius: 16 },
  cardName: { marginTop: 12, fontSize: 16, fontWeight: '600', color: INK },
  price: { marginTop: 4, fontSize: 15, color: INK },
  oldPrice: { color: '#6D6E71', textDecorationLine: 'line-through' },
  cartButton: { alignSelf: 'flex-start', marginTop: 10, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 10, backgroundColor: INK },
  cartButtonText: { fontSize: 13, fontWeight: '600', color: '#FFFFFF' },
  badge: { alignSelf: 'flex-start', marginTop: 4, paddingVertical: 2, paddingHorizontal: 8, borderRadius: 20, overflow: 'hidden', fontSize: 11, color: '#FFFFFF', backgroundColor: BLUE },

  flagRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  flagCell: { fontFamily: MONO, fontSize: 9, color: '#FFFFFF' },
  logLine: { marginBottom: 12 },

  footer: { padding: 32, fontSize: 13, textAlign: 'center', color: '#A7A9AC' },
});
