# Utang Tracker engineering instructions

## Mandatory UI skill
Before any mobile interface, navigation, form or component change, read and apply [.agents/skills/mobile-ui/SKILL.md](.agents/skills/mobile-ui/SKILL.md). See [mobile design direction](docs/MOBILE_DESIGN.md). Include UI review evidence in each PR.

## Engineering rules
- TypeScript strict mode. Keep financial calculations in src/domain and persistence in src/data.
- Money is integer centavos; never use floating-point arithmetic for ledger values.
- Parameterize SQL and transact multi-table writes. Keep data local; never commit personal data.
- Add tests for new ledger rules. Run npm test, npm run typecheck and Expo Doctor before merging.
- No server, actual payment processing, interest or late fees without a separate product decision.
- Prioritize recoverable data, payment correction audit trails and Android QA before release.
