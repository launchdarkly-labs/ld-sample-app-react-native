# LaunchDarkly Sample App for React Native

ToggleWear Mini is a one-screen swag store that shows how to use LaunchDarkly
feature flags and targeting. It is a React Native app made with Expo, for iOS and
Android. There is no server code.

It is meant for learning, so the code is short and uses the simplest form of
each SDK call.

<p>
  <img src="docs/screenshot-store.jpg" width="270" alt="The ToggleWear Mini store on a phone, shopping as Alex Rivera">
  <img src="docs/screenshot-under-the-hood.jpg" width="270" alt="The Under the hood section, with the context, the flags and the two logs">
</p>

## What it shows

| Flag key            | Type    | Evaluated in       | What it does                                  |
| ------------------- | ------- | ------------------ | --------------------------------------------- |
| `announcementOffer` | String  | App (React Native) | Picks the message in the bar at the top       |
| `earlyAccessDrop`   | Boolean | App (React Native) | Shows or hides the "Early access" section     |
| `memberPricing`     | Boolean | App (React Native) | Adds a 15% member discount to product prices  |

Use the **Shop as** menu to switch between five shoppers. Each shopper is a
LaunchDarkly context with a `role` and a `tier`. Segments group the shoppers
by those attributes, and the flags target the segments.

| Shopper        | Context key      | `role`      | `tier`     | Segment          |
| -------------- | ---------------- | ----------- | ---------- | ---------------- |
| Guest          | `guest`          | `shopper`   | `none`     | none             |
| Alex Rivera    | `alex-rivera`    | `shopper`   | `gold`     | Gold Members     |
| Diane Whitaker | `diane-whitaker` | `shopper`   | `platinum` | Platinum Members |
| Megan Caldwell | `megan-caldwell` | `beta`      | `none`     | Beta Testers     |
| Chris Donovan  | `chris-donovan`  | `developer` | `none`     | Developers       |

The screen updates as soon as you change a flag in LaunchDarkly. There is
no need to restart the app.

The **Under the hood** section at the bottom of the screen shows two more
things:

* **Reason**: why each flag has its value for the current shopper. For
  example, `RULE_MATCH (rule 1)` means the first targeting rule matched, and
  `FALLTHROUGH` means no rule matched, so the default rule was used.
* **Custom event log**: each **Add to cart** button sends a custom event
  named `add-to-cart` to LaunchDarkly. Metrics count custom events, so you
  can measure what a flag change does.

## Where to look in the code

| To learn how to...            | Look at                                             |
| ----------------------------- | --------------------------------------------------- |
| Start the React Native SDK    | The top of `App.js`                                 |
| Build a context               | `buildContext()` in `src/data.js`                   |
| Evaluate a flag               | `StoreScreen` and `Announcement` in `src/StoreScreen.js` |
| Get the reason for a flag value | `withReasons` in `App.js`, and `FlagTable` in `src/StoreScreen.js` |
| Send a custom event           | `addToCart()` in `src/StoreScreen.js`               |
| Listen for flag changes       | The `useEffect()` in `src/StoreScreen.js`           |
| Switch to a different context | `switchShopper()` in `src/StoreScreen.js`           |

### A note on hooks and listeners

The app reads flags with hooks, such as
`useBoolVariation('memberPricing', false)`. When a flag changes, the hook
gives React the new value and the screen is drawn again. No listener is
needed for that.

The app still has one change listener (`ldClient.on('change', ...)`). It is
only there to fill the **Change listener log** at the bottom of the screen.

### A note on evaluating flags in the app

All three flags are evaluated in the app, on the phone. That is fine for a
sample. In a real store, a flag that changes prices is evaluated on a
server. The other ToggleWear Mini samples, such as
[the Node.js sample](https://github.com/launchdarkly-labs/ld-sample-app-node),
show how.

## Requirements

* [Node.js](https://nodejs.org/) 22.13 or higher
* For Android: Android Studio and an emulator
* For iOS: a Mac with Xcode and a simulator
* A LaunchDarkly account. A free trial or Developer plan is enough.

The app runs in [Expo Go](https://expo.dev/go). Expo installs it on the
emulator or simulator for you the first time you run the app.

## LaunchDarkly setup

There are two ways to do this. Choose one.

### The quick way: run the setup script

The script creates the segments, the flags, their targeting rules and the
metric for you, and writes your mobile key to the `.env` file. It needs
Python 3 and nothing else. To check that you have it, run
`python3 --version`.

1. In LaunchDarkly, open **Account settings**, then **Authorization**, and
   create an API access token with the **Writer** role. Copy the token.
2. Clone this repo and run the script from the project folder:

```
git clone https://github.com/launchdarkly-labs/ld-sample-app-react-native.git
cd ld-sample-app-react-native
python3 scripts/setup_launchdarkly.py
```

The script asks for the token. It creates a project named
**ToggleWear Mini** and uses its **Test** environment. To use a project you
already have, add `--project your-project-key`. The script then uses the
environment with the key `test`. If your project does not have one, also add
`--environment your-environment-key`.

It is safe to run the script again. It leaves alone anything that already
exists. If the flags were made for another ToggleWear Mini sample, it only
turns on **SDKs using Mobile key** for them, so this app can see them.

When it is done, skip to [Run](#run).

### The manual way

Do all of these steps in one project and one environment, for example the
**Test** environment of a new project. Segments and flag rules belong to an
environment, so use the mobile key from that same environment later.

#### 1. Create four segments

In **Segments**, choose **Create segment**, then **Rule-based segment**.
Give each segment one rule. Leave the context kind as `user`.

| Name             | Key                | Rule                               |
| ---------------- | ------------------ | ---------------------------------- |
| Developers       | `developers`       | `role` is one of `developer`       |
| Beta Testers     | `beta-testers`     | `role` is one of `beta`            |
| Gold Members     | `gold-members`     | `tier` is one of `gold`            |
| Platinum Members | `platinum-members` | `tier` is one of `platinum`        |

`role` and `tier` will not appear in the attribute menu until the app has
run once. Type the name and choose to add it.

#### 2. Create three flags

In **Flags**, choose **Create flag**. For every flag:

* Use the exact key shown. LaunchDarkly suggests a key based on the name, so
  edit the key before you save. Keys cannot be changed later.
* Check **SDKs using Mobile key** under *Client-side SDK availability*.
  Without it, the app cannot see the flag.

**Announcement Offer**

| Setting    | Value                                                     |
| ---------- | --------------------------------------------------------- |
| Key        | `announcementOffer`                                       |
| Type       | String                                                    |
| Variations | `free-shipping`, `first-order-discount`, `member-message` |

**Early Access Drop**

| Setting    | Value             |
| ---------- | ----------------- |
| Key        | `earlyAccessDrop` |
| Type       | Boolean           |
| Variations | `true`, `false`   |

**Member Pricing**

| Setting    | Value           |
| ---------- | --------------- |
| Key        | `memberPricing` |
| Type       | Boolean         |
| Variations | `true`, `false` |

#### 3. Add targeting rules

Open each flag, add the rule, set the default rule, turn the flag **On**,
then choose **Review and save**.

| Flag                | Rule                                                                           | Default rule            | When off                |
| ------------------- | ------------------------------------------------------------------------------ | ----------------------- | ----------------------- |
| `announcementOffer` | Context is in segment Gold Members or Platinum Members: serve `member-message` | serve `free-shipping`   | serve `free-shipping`   |
| `earlyAccessDrop`   | Context is in segment Beta Testers or Developers: serve `true`                 | serve `false`           | serve `false`           |
| `memberPricing`     | Context is in segment Gold Members or Platinum Members: serve `true`           | serve `false`           | serve `false`           |

The `first-order-discount` variation is not used by a rule. It is there for
you to try: make it the default rule and watch the bar change.

The app still runs if a flag is missing. It uses the fallback value in the
code instead.

#### 4. Create a metric

This step is optional. The app sends the `add-to-cart` event with or
without a metric. The metric is what counts the events in LaunchDarkly.

In **Metrics**, choose **Create metric**.

| Setting    | Value         |
| ---------- | ------------- |
| Name       | Add to cart   |
| Key        | `add-to-cart` |
| Event kind | Custom        |
| Event key  | `add-to-cart` |

#### 5. Copy your mobile key

Choose the project and environment you used above. Open the environment's
keys (press Cmd+K or Ctrl+K and search for "copy SDK key") and copy the
**Mobile key**. It starts with `mob-`.

Do not use the SDK key. It is a secret for server apps.

## App setup

If you ran the setup script, this is already done. Skip to [Run](#run).

Clone this repo locally

```
git clone https://github.com/launchdarkly-labs/ld-sample-app-react-native.git
cd ld-sample-app-react-native
```

Add your LaunchDarkly mobile key

Copy `.env.example` to `.env`:

```
cp .env.example .env
```

In the `.env` file, replace the fake key with your mobile key:

```
EXPO_PUBLIC_LD_MOBILE_KEY=mob-your-mobile-key
```

The `.env` file is in `.gitignore`, so your key will not be committed. Expo
reads the file when it starts, and gives the app every value whose name
starts with `EXPO_PUBLIC_`.

## Run

Install the packages. You only need to do this once:

```
npm install
```

Start an Android emulator or an iOS simulator. Then start the app from the
project folder:

```
npx expo start
```

Press `a` to open the app on the Android emulator, or `i` to open it on the
iOS simulator. In the terminal you will see:

```
LaunchDarkly SDK successfully initialized!
```

The first time the app starts, you will also see a few
`Unknown feature flag` lines before that one. The screen is drawn before
the first flag values arrive, so it starts with the fallback values.

If you change a JavaScript file, the app loads the change by itself. If you
change `.env`, press Ctrl+C to stop, then run `npx expo start --clear`.

Press Ctrl+C in the terminal to stop.

## Try it

1. Choose **Megan Caldwell** in the **Shop as** menu. The Early access
   section appears, because she is in the Beta Testers segment.
2. Choose **Alex Rivera**. The announcement changes and prices show a member
   discount, because he is in the Gold Members segment.
3. In LaunchDarkly, change the default rule of `announcementOffer` to serve
   `first-order-discount` and save. Watch the bar change for the Guest
   shopper and a new line appear in the **Change listener log**, at the
   bottom of the screen.
4. Choose **Alex Rivera** again and look at the **Reason** column. It says
   `RULE_MATCH (rule 1)` for `memberPricing`, because the flag's first rule
   matched. In LaunchDarkly, turn `memberPricing` off and save. The reason
   changes to `OFF`. Turn the flag on again when you are done.
5. Choose **Add to cart** on any product. A new line appears in the
   **Custom event log**. The app sent an `add-to-cart` event to
   LaunchDarkly for the current shopper.

The change listener log also gets new lines when you switch shoppers. The
listener runs whenever a flag value changes for the current context,
whatever the cause.

## Guarded rollout

A guarded rollout releases a change to a few people at a time, watches a
metric, and rolls the change back if the metric gets worse. You can see
one work with this sample: release the early access drop to everyone, and
let LaunchDarkly watch the `add-to-cart` metric.

One person who clicks through the store is not enough traffic for that.
The [`traffic`](traffic) folder has a generator that plays the part of
thousands of shoppers. It needs Python 3.10 or later.

```sh
python3 -m venv traffic/.venv
traffic/.venv/bin/pip install --requirement traffic/requirements.txt
LD_SDK_KEY=<your SDK key> traffic/.venv/bin/python traffic/generate.py
```

This sample has no SDK key, because the app does not need one. The
generator does. Copy the **SDK key** of your environment from
**Project settings**, then **Environments**, in LaunchDarkly, and set it
as `LD_SDK_KEY` when you run the last command.

Then start a guarded rollout on the default rule of the `earlyAccessDrop`
flag, with **Add to cart** as the metric to monitor. Run the generator
with `--mode regression` to see LaunchDarkly find the problem and roll the
flag back.

[traffic/README.md](traffic/README.md) has every step. Guarded rollouts
are available on select LaunchDarkly plans.

## Troubleshooting

| Problem                                      | Fix                                                                                                     |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| The setup script says `CERTIFICATE_VERIFY_FAILED` | Your Python cannot check web certificates. This happens with Python from python.org on macOS. Open the Python folder in **Applications** and run **Install Certificates.command**, or run the script with `/usr/bin/python3`. |
| The screen says `EXPO_PUBLIC_LD_MOBILE_KEY is not set` | The `.env` file is missing or has no key. Copy `.env.example` to `.env`, add your mobile key, then run `npx expo start --clear`. |
| `LaunchDarkly SDK failed to initialize`      | The mobile key is wrong, or the emulator has no internet. With a wrong key you also see `Received error 401 (invalid SDK key)`. Copy the key again. Make sure it is the mobile key, not the SDK key or client-side ID. |
| A flag never changes in the app              | Check **SDKs using Mobile key** on that flag, and check the flag key matches exactly.                   |
| Switching shoppers changes nothing           | Check the flag is **On** and the segments are in the same environment as your mobile key.               |

Enjoy!
