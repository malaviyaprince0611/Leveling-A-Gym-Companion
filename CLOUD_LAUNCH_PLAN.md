# Cloud launch phase (not implemented in this offline build)

The current release stores profile, habits, goals, quests, food logs, workout logs, and coach history in browser local storage. The offline provider never sends user data over the network. Do not enable remote coaching until the following product and security work is complete.

## Required launch work

- Choose a hosting, identity, database, and AI provider only after a separate product/security review.
- Add real account registration, authentication, session management, and server-side authorization. Every query and mutation must be scoped to the authenticated user; test cross-account access denial.
- Store provider credentials only in server-managed secrets. Browser code must never receive a provider API key.
- Make remote coaching an explicit opt-in. Before each provider feature is enabled, show the context categories that may be sent (profile, goals, recent habits, training, nutrition, and the current conversation), let users remove categories, and retain a one-click offline-only fallback.
- Add account data export and deletion, retention rules, recovery, and security incident procedures.
- Design guardian controls and age-appropriate experiences before opening accounts to children. A local guardian checkbox is not online consent.
- Have privacy counsel assess requirements separately for India and each other launch market, including applicable Indian DPDP requirements and COPPA where relevant. Record lawful basis, age thresholds, consent flows, retention, vendor terms, and parental rights before launch.
- Add abuse prevention, rate limits, cost controls, monitoring, and safe fallback behavior for unavailable or refused AI responses.

## Release gates

1. Threat model and privacy review approved.
2. Account isolation, consent gates, provider-key protection, export/deletion, opt-out fallback, and rate limits covered by integration tests.
3. Child and teen flows reviewed for each supported market; no child account launches based solely on this prototype's local profile flow.
4. Online AI remains disabled by default and can be turned off without losing local progress.
