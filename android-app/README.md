# BREAKING NEWS Android

Native Android starter project built with Kotlin.

## Build APK
The GitHub Actions workflow at `.github/workflows/build-breaking-news-android.yml` builds a debug APK when Android project files change.

After a successful run, download the artifact named `breaking-news-debug-apk` from the Actions run.

## Current status
This is the first UI prototype. News cards are clearly marked demo content. Live news, Supabase authentication, saved stories and publisher follows still need integration and end-to-end testing.

## Package
`com.breakingnews.mobile`
