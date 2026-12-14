# Antwise redesign — review build

The native Expo project remains in mobile/. The existing web app and production branch are unchanged.

## Product direction
Small steps. Better days. Today / Plan / You. Warm ivory and indigo, dark mode, accessible controls. Daily intention, time-aware greeting and evening reset. Real habits and tasks in Today, week-based habit check-ins, date-based tasks and calendar agenda, goal-linked actions, wellbeing and weekly reflection.

Goals count explicitly logged milestones, not each associated habit or task automatically (e.g., reading ten pages is not one completed book). The new optional task goalId is backward compatible with existing records. Calendar is read-only and uses the device calendar; web events are labelled demo. New installations default to light; existing saved theme choices are preserved.

## Review
From mobile/: npm ci; npx tsc --noEmit; npx expo start --web or npx expo start --dev-client. Use existing EAS preview profile for real iOS/Android install builds. Test onboarded and fresh accounts, check-in persistence, date changes, task association, calendar permission denial, sign-in/sync, purchase restore, notifications and account deletion before any store submission. No production credentials or infrastructure changed.

## Scope
This is an implementation review branch, not a store release. Full real-device integration and visual QA are still required. Existing settings, History, Journal, Paywall and advanced Insights remain intact with the shared new theme.
