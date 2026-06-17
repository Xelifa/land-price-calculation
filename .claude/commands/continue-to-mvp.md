You are continuing the Shenzhen Land Price Calculation Tool project.

Read first:

* `CLAUDE.md`
* `PROJECT_INDEX.md`
* `CURRENT_STATE.md`
* `docs/DEV_ROADMAP.md`

Goal: continue development automatically until the no-WebUI core-engine MVP is complete.

Do not redo completed modules. Start from the current status in `CURRENT_STATE.md`.

No-WebUI core-engine MVP completion target:

1. Temporary-use fee and short-term lease module.
2. Excess-GFA premium module.
3. Excel/xlsx input and output.
4. Export enhancement for Markdown / CSV / Excel result packages.
5. Final regression check and runnable project packaging.

Strict exclusions for this MVP round:

1. Do not implement WebUI.
2. Do not implement retained-land module.
3. Do not implement urban-renewal module.
4. Do not implement historical-issue module.
5. Do not implement complex special-case modules unless they are only surfaced as warnings.
6. Do not read `archive/` unless a rule conflict or missing rule detail blocks the current step.

Continuous development protocol:

1. Work one module at a time.
2. Before each module, decide the minimal file subset to read according to `PROJECT_INDEX.md`.
3. Implement the module.
4. Add or update tests.
5. Run:
   * `npm run build`
   * `npm test`
   * all existing demo scripts
6. Update `CURRENT_STATE.md`.
7. If all checks pass, continue automatically to the next MVP module.
8. Do not stop after a successful module.
9. Stop only when:
   * the no-WebUI core-engine MVP target is complete, or
   * the same module still fails after 3 fix attempts.

Failure protocol:
If the same module still fails after 3 fix attempts, stop and report:

1. failed module
2. failing command
3. root cause
4. files changed
5. recommended next action

Engineering rules:

1. Keep calculation logic pure and testable.
2. Reuse existing helpers and calculation functions.
3. Do not duplicate factor logic.
4. Keep new modules focused.
5. Preserve backward compatibility with all existing examples and tests.
6. Keep JSON / CSV demo paths working.
7. Add xlsx support as an input/output layer only; do not mix Excel parsing with land price rule logic.
8. Keep export functions separate from calculation logic.
9. Keep all public functions typed and testable.
10. Update examples only when needed.

At the end, produce a final summary:

1. completed no-WebUI MVP modules
2. commands verified
3. demo scripts verified
4. remaining non-MVP modules
5. known risks
6. recommended next development target.
