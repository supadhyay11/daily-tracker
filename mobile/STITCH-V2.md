# Antwise V2 — Stitch implementation

The 27 Stitch HTML references are design guidance for native Expo React Native screens. All views use the existing local-first store and sign-in, with no demo health readings or fabricated life insights. Existing mobile data shapes are extended using optional fields, preserving older installations.

## Screen mapping and status

| Stitch screen | Native implementation |
| --- | --- |
| welcome_antwise | Onboarding welcome |
| onboarding_priorities | Onboarding, dedicated priorities step |
| onboarding_starter_habits | Habit recommendations ordered by priorities |
| onboarding_daily_rhythm | Morning/evening times and reminders |
| onboarding_connect | Optional device calendar and health connections |
| sign_in_antwise | Provider-aware sign in, busy/error/guest paths |
| today_home | Today dashboard with date strip, daily reset, priority goals and check-ins |
| build_my_day | Calendar-aware schedule from remaining tasks/habits, energy and mode |
| plan_tasks | Search, date/completion filters and task cards |
| task_detail | Task detail, notes, due date, duration, linked goal and subtasks |
| create_edit_task | Task editor with date/time/duration, priority and life area |
| plan_habits | Weekly check-in cards |
| habit_detail | Monthly consistency, check-ins, pause/skip |
| create_edit_habit | Habit editor with preferred time, schedule, duration and life area |
| plan_goals | Prioritized goal cards; deadlines, numeric progress, linked tasks |
| goal_detail | Milestones, supporting routine, personal reason |
| create_edit_goal | Goal editor with deadline, priority, area and milestones |
| plan_calendar | Day events and planning blocks, week overview and date picker |
| well_being | Mood, movement, hydration, guided reset and reflection |
| journal_gratitude | Date-aware journal and gratitude entry |
| evening_reset | Completed activities, optional move to tomorrow, intention |
| insights | Real energy, focus, mood and habit summaries |
| life_balance | Seven areas with estimated time and adjustable weekly targets |
| notifications | Delivered device notifications and calculated upcoming reminders |
| profile_settings | Appearance, account, subscription, connections and privacy |
| antwise_plus | Store offerings when configured; clear preview state otherwise |
| empty_loading_error_states | Empty plans, loading, provider and cloud error states with retry |

## Scope and release caveats

The native layout is adapted from Stitch, with details and forms presented as sheets where suitable. This is a first functional pass across the full design set. Visual and device acceptance are still required.

- Calendar reads the calendars available on the phone (including Google if enabled there). External calendar writes and drag-and-drop time blocks are not implemented. Repeating tasks create their next occurrence when completed; optional per-task reminders honor quiet hours and the existing task reminder setting.
- Build My Day is deterministic and respects timed calendar events. Preferred times are flexible and may shift if a block cannot fit. It does not use an AI service.
- Life Balance uses estimated durations of tagged tasks and habits, not observed hours or medical measurements.
- HealthKit and Health Connect currently read steps and distance only. Quantity and break habits support manual daily logging. Sleep, heart rate, and automatic habit completion from health readings are future extensions.
- Google/Apple login integrations are preserved; Facebook requires provider configuration. Real purchases require RevenueCat and configured store products. No prices or trial eligibility are fabricated.
- The subscription screen is available in previews and keeps existing entitlement behavior. Build My Day and Life Balance are available to all users in this pass; existing deeper insights/history and habit limits remain subject to Plus.
- Native signing, TestFlight install, and Google Play install require verified signed builds, account authorization, and physical-device QA.

## Development checks

From mobile/: `npx tsc --noEmit`, `node --test tests/*.cjs`, `npx expo export --platform web --platform ios --platform android`.

Keep this branch separate from the current live build until review.
