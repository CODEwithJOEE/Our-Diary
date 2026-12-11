# Supabase hardening scripts

Run in **Supabase Dashboard → SQL Editor**, in this order:

1. `01_join_couple_function.sql` — adds `join_couple(code)`. Safe, additive.
2. Deploy the app code from this branch (it calls `join_couple`).
3. `02_tighten_table_policies.sql` — closes the `couples` / `comments` / `entries` / `events` holes.
4. `03_tighten_storage_policies.sql` — locks down the `memories` bucket (check it is marked Public first).

`rollback.sql` restores the previous policies (steps 3 and 4). Step 2 does not need undoing.
