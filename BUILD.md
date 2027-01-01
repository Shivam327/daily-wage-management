# Build & Deployment Guide

This document covers building and deploying the Contractor Flow app using Expo Application Services (EAS).

## Prerequisites

- Expo account (sign up at [expo.dev](https://expo.dev))
- EAS CLI installed globally
- Node.js and npm installed

## Initial Setup

### 1. Install EAS CLI

```bash
npm install -g eas-cli
```

### 2. Login to Expo

```bash
eas login
```

### 3. Configure EAS Build

Run this once to set up build configuration:

```bash
eas build:configure
```

This creates an `eas.json` file with build profiles.

## Build Profiles

The project uses two Android build profiles defined in `eas.json`:

### Production Profile (Play Store)

Builds an **AAB** (Android App Bundle) for Google Play Store submission.

**Command:**

```bash
eas build --platform android --profile production
```

**Output:**

- AAB file suitable for Play Store upload
- Signed with production keystore
- Optimized for distribution

**Submit to Play Store:**

```bash
eas submit --platform android --profile production
```

### Internal Profile (Testing)

Builds an **APK** for internal testing and direct installation.

**Command:**

```bash
eas build --platform android --profile internal
```

**Output:**

- APK file for sideloading
- Suitable for internal testing
- Can be installed directly on devices

## Local APK Build (no EAS)

Builds a sideloadable release APK on this machine. It is signed with the debug key (fine for installing directly, not for the Play Store) and contains only the two ARM builds, so it installs on any ARM phone.

```bash
npx expo prebuild --platform android --no-install   # creates the gitignored android/ folder
cd android
export JAVA_HOME=/opt/homebrew/opt/openjdk@17
export ANDROID_HOME=/opt/homebrew/share/android-commandlinetools
NODE_ENV=production ./gradlew assembleRelease \
  -PreactNativeArchitectures=armeabi-v7a,arm64-v8a \
  -Pandroid.enableShrinkResourcesInReleaseBuilds=true
# output: android/app/build/outputs/apk/release/app-release.apk
```

- Needs Android SDK platform 37.0, build-tools 37.0.0, NDK 27.1.12297006 and CMake 3.22.1 (`sdkmanager`).
- Behind a TLS-inspecting proxy (for example Cisco Umbrella) Java rejects the proxy certificate: copy the JDK `cacerts` to a private file, import the proxy root with `keytool`, and pass it with `JAVA_TOOL_OPTIONS="-Djavax.net.ssl.trustStore=<file> -Djavax.net.ssl.trustStorePassword=changeit"`.
- Check the result: `unzip -l app-release.apk | grep "lib/"` should list only `arm64-v8a` and `armeabi-v7a`.

## Version Management

Before each release, update version numbers in `app.json`:

### Version Fields

1. **`expo.version`**: User-facing version (e.g., `"1.0.1"`)
   - Follow semantic versioning (major.minor.patch)
   - Increment for each release

2. **`expo.android.versionCode`**: Internal version code (integer)
   - Must increment by 1 for every Play Store upload
   - Play Store requires each upload to have a higher version code
   - Example: 1, 2, 3, 4...

### Example Update

```json
{
  "expo": {
    "version": "1.0.1",
    "android": {
      "versionCode": 2
    }
  }
}
```

## Android Signing

### Expo-Managed Credentials (Recommended)

Expo can automatically manage your signing keys:

```bash
eas credentials
```

This interactive command helps you:

- Generate new keystores
- Manage existing credentials
- Configure signing for different build profiles

### Custom Keystore

If you prefer to manage your own keystore:

1. **Generate keystore:**

```bash
keytool -genkeypair -v -storetype PKCS12 -keystore contractor-flow.keystore -alias contractor-flow-key -keyalg RSA -keysize 2048 -validity 10000
```

2. **Store securely:**
   - Keep keystore file outside the repository
   - Store passwords securely (password manager)
   - Never commit keystore to version control

3. **Configure with EAS:**

```bash
eas credentials
```

Select "Upload a keystore" and provide your keystore file and passwords.

## Package Name

The Android package id must stay unchanged.

Ensure `expo.android.package` in `app.json` matches:

- The package configured in Google Play Console
- The package used in your keystore (if custom)

Current package: `com.shivam_thaker.seva_management`

## Build Process

### 1. Check Current Configuration

```bash
eas build:configure
```

### 2. Start Build

```bash
# Production build
eas build --platform android --profile production

# Internal build
eas build --platform android --profile internal
```

### 3. Monitor Build

- Builds run on Expo's servers
- You'll receive a URL to monitor progress
- Build typically takes 10-20 minutes
- You'll be notified when complete

### 4. Download Build

- Production: Download AAB from Expo dashboard
- Internal: Download APK from Expo dashboard

## iOS Builds (Future)

When ready to build for iOS:

```bash
eas build --platform ios --profile production
```

Note: iOS has no EAS profile in `eas.json` yet (only `production` and `internal` exist, with Android settings). Requires:

- Apple Developer account
- App Store Connect setup
- iOS certificates and provisioning profiles

## Dependency Management

### Expo SDK Compatibility

Always use `expo install` for Expo-managed packages to ensure compatibility:

```bash
# Correct way
npx expo install react-native-reanimated
npx expo install react-native-gesture-handler
npx expo install react-native-screens
npx expo install react-native-safe-area-context
```

### Native modules

`expo-print` (PDF generation for Billing) is a native module. It works in Expo Go, but a dev or EAS build must be rebuilt after adding it (`npm run android` / `npm run ios`, or a new EAS build). Install with `npx expo install expo-print`. Billing adds DB migrations 8 and 9, which run on first launch after update and cannot be undone, so back up before updating a phone with real data.

### Manual Version Updates

If you manually update versions in `package.json`:

1. Check Expo SDK 58 compatibility
2. Run `npm install`
3. Clear Metro cache: `npx expo start -c`
4. Check for warnings: `npx expo doctor`

### Current Expo SDK

- **SDK Version**: 58
- **React Native**: 0.88.2
- **React**: 19.3.0

## Troubleshooting

### Build Fails

1. Check `eas.json` configuration
2. Verify version numbers in `app.json`
3. Check Expo dashboard for error logs
4. Ensure all dependencies are compatible

### Version Code Conflicts

If Play Store rejects due to version code:

- Increment `versionCode` in `app.json`
- Rebuild with new version code

### Keystore Issues

If signing fails:

```bash
eas credentials
```

- Check keystore validity
- Verify passwords
- Regenerate if necessary

### Cache Issues

Clear build cache:

```bash
eas build --platform android --profile production --clear-cache
```

## Release Checklist

Before each release:

- [ ] Update `expo.version` in `app.json`
- [ ] Increment `expo.android.versionCode` in `app.json`
- [ ] Test app thoroughly on device
- [ ] Update changelog (if maintained)
- [ ] Run production build
- [ ] Test the built APK/AAB
- [ ] Submit to Play Store (if production)
- [ ] Verify Play Store listing

## Continuous Integration

You can automate builds with CI/CD:

```yaml
# Example GitHub Actions
- name: Build Android
  run: eas build --platform android --profile production --non-interactive
```

## Additional Resources

- [EAS Build Documentation](https://docs.expo.dev/build/introduction/)
- [EAS Submit Documentation](https://docs.expo.dev/submit/introduction/)
- [Expo Documentation](https://docs.expo.dev/)
- [Android App Signing](https://developer.android.com/studio/publish/app-signing)

---

**Last Updated**: Based on Expo SDK 58 and EAS CLI >= 10
