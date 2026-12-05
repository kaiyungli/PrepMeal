# PR #184 reader wording reconciliation

Base: main `a9ecec51010a26bc48dc524f98885c5378919a7e`. Source draft #184 remains intact.
Read-only database checks on 2026-12-05 showed all 15 exact pre-change strings still present in the corresponding 12 public recipes. This branch ports only those presentation mappings and associated reader/SSR regressions. Existing main recipe recommendations/navigation and previously integrated reader mappings preserved.

The separately approved cream rice seasoning transaction has already been applied. Current public recipe creamy-spinach-mushroom-chicken-rice still has salt 0.25 tsp and black pepper 0.125 tsp; the first step specifies half, final step the remainder as needed after heating/tasting; nutrition 839 kcal, 40.2g protein, 80.8g carbs and 39.2g fat; stored editorial fingerprint a92326400592f79e52afd311d8f122ff25aec19acb8b0460a2178792f24a29b8. No transaction or data rewrite is needed. Original SQL, fixture, rollback and transaction-specific tests remain available in #184; not included in this replacement branch.

No database writes, no source/quantity/nutrition changes, no merge/production deployment. Existing core food safety and useful water amounts retained.
