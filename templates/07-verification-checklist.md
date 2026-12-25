# Verification checklist

<!-- Part 7. Stage 7 of BUILD-KIT.md. The student ticks each line personally. The AI may prepare evidence but never ticks. -->

**Kit:** <!-- company, role --> · **Data as of:** <!-- date --> · **Seed:** <!-- seed -->

## 1. The practice data hangs together

- [ ] `node tools/export-kit.js` reports "All checks passed"
- [ ] Planted issues show their expected counts: <!-- list -->
- [ ] Key figures are inside the realism ranges

## 2. The build reproduces the answer key

<!-- Paste the output of: node tools/compare-totals.js -->

- [ ] Every figure matches
- [ ] I can trace one figure from a CSV file to the final output: <!-- name the figure and write the path it takes -->

## 3. Tie-outs

| Must agree | Value A | Value B | Agrees |
|---|---|---|---|
| <!-- e.g. sum of monthly net revenue vs 12-month total --> | | | [ ] |
| <!-- e.g. mart total vs raw total less excluded rows --> | | | [ ] |
| <!-- e.g. dashboard card vs month-end pack --> | | | [ ] |

## 4. The planted issues

| Issue | How the build caught it | What should happen next | Owner |
|---|---|---|---|

## 4b. Capability modules

<!-- One line per module that is on: the proof, the result, and what you checked by hand. -->

- [ ] 

## 5. Before anyone else sees this

<!-- Specific to the role and stack. Examples below; replace them with the right ones. -->
- [ ] Every number on screen says its period and basis
- [ ] Recent incomplete periods are labelled (lags, late data)
- [ ] No real names, customer data or secrets anywhere in the files or prompts
- [ ] Filters and slicers reset to defaults; no test filter left on
- [ ] Refresh or run schedule confirmed; the date of the data is shown
- [ ] Someone else could rerun the build from `06-reference-build.md`

## 6. Questions I can now answer

<!-- 5 stakeholder questions and the one-sentence answer, each pointing to where in the kit the evidence is. -->

## Sign-off

I have checked each ticked line myself and can explain it.

Name: ______________________ Date: ______________
