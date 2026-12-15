# BUVA — mobile app (Android + iOS)

React Native + Expo (SDK 58, Expo Router, TypeScript). It uses the **same API as buva.shop**
(`backend/server.js` and `backend/commerce.js` in `buva12-11-2026`). It needs **no backend changes**.

## What's in v1 (core shopping)

| Screen | Uses |
|---|---|
| Home: hero, banner strip, scent families, deals, bestsellers | `/api/products?featured`, `?onDeal`, `/api/categories`, `/api/banners` |
| Shop: search with suggestions, family filter, in stock / on deal, 5 sorts | `/api/products`, `/api/search/suggest` |
| Product: photo gallery, sizes (30/50/100 ml), deal timer, reviews, "you may also like" | `/api/products/:slug`, `/api/products/:slug/extras` |
| Bag: quantities, store coupons (one-tap), coupon code, combo nudge, free-delivery nudge | `/api/carts/*`, `/api/carts/:t/quote`, `/api/coupons/available` |
| Checkout: address prefilled from account, COD or Razorpay, gift wrap and message, BUVA points | `/api/carts/:t/checkout`, `/api/payments/config` |
| Payment: Razorpay standard checkout in a WebView (UPI apps open outside it) | `/api/payments/razorpay/verify` (the webhook stays as a backup) |
| Account: sign in, register, orders with status and tracking link, sign out | `/api/auth/*`, `/api/account` |

The bag is server-side, exactly like the website: the phone keeps only the cart token, and the session
token is kept in the phone's secure storage (Keychain / Keystore).

## Run it on your phone (5 minutes)

```bash
cd buva-app
npm install
npx expo start
```
Install **Expo Go** from the Play Store or App Store and scan the QR code. Everything, including Razorpay,
works in Expo Go.

**Testing against your WSL PC instead of buva.shop:** set `expo.extra.apiBaseUrl` in `app.json` to
`http://<your-PC-LAN-IP>:9090` (the phone must be on the same Wi-Fi). Put it back to `https://buva.shop`
before building for the stores.

## Build for the stores (EAS, in the cloud; no Mac needed)

```bash
npm install -g eas-cli
eas login                 # free Expo account
eas init                  # links the project, writes projectId into app.json
eas build -p android --profile preview      # installable .apk to try on phones
eas build -p android --profile production   # .aab for Google Play
eas build -p ios --profile production       # needs an Apple Developer account
eas submit -p android     # / -p ios  — uploads to the stores
```

| | Google Play | Apple App Store |
|---|---|---|
| Account | Play Console, one-time US$25 | Apple Developer Program, US$99/year |
| App ID | `shop.buva.app` | `shop.buva.app` |
| Also needed | Privacy policy URL, screenshots, content rating, data-safety form | Privacy policy URL, screenshots, App Privacy answers, a demo login for review |

## Not in v1 yet

- **Google sign-in.** The backend's Google callback redirects to the website. The app needs a small backend
  change (return to `buva://` for app logins) or native Google Sign-In. Email/phone + password works today
  with the same accounts.
- Wishlist, saved-address management, invoices, returns, reviews, BUVA Assistant, push notifications,
  PostHog. For now the Account tab links to buva.shop for these.
- The app currently talks only to `https://buva.shop`; keep that domain's TLS certificate valid, or
  iOS and Android will refuse the connection.

## Layout

```
app/                 screens (Expo Router: file = route)
  (tabs)/            Home, Shop, Bag, Account
  product/[slug].tsx product page
  checkout.tsx, pay.tsx, order/[number].tsx, login.tsx, register.tsx
src/
  api.ts             fetch wrapper (Bearer token), image URL helper
  auth.tsx           sign-in state + secure token storage
  cart.tsx           server-side bag, auto-recreates an expired cart
  ui.tsx, theme.ts   plum-and-gold design from buva.css (Cormorant Garamond + Manrope)
  types.ts, format.ts
```
