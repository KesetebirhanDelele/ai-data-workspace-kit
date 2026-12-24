# Python notebooks (data science)

**Status:** Untested in this kit.
**Used for:** data science and machine learning reference builds; exploratory analysis.
**Official documentation:** [Jupyter in VS Code](https://code.visualstudio.com/docs/datascience/jupyter-notebooks) · [pandas](https://pandas.pydata.org/docs/) · [scikit-learn](https://scikit-learn.org/stable/)

## Account and cost

Free. Everything runs on your computer. (If the job names Databricks, SageMaker or Vertex AI, write that guide into `my-kit/stacks/` and mark it untested; the notebook steps stay the same.)

## Install

```
python -m venv .venv
# activate it (see local-duckdb.md)
pip install pandas scikit-learn matplotlib duckdb ipykernel
```

In VS Code, install the **Jupyter** extension and pick the `.venv` interpreter as the notebook kernel.

## Connect the AI assistant

No MCP server needed. The assistant writes and runs notebook cells. Ask it to explain each cell's output before moving on.

## Read-only connection test

A first cell:

```python
import pandas as pd
df = pd.read_csv("my-kit/data/<largest fact table>.csv")
df.shape
```

Expected: the row count in `rowCounts` of `my-kit/expected-totals.json`.

## Build steps for the reference build

1. **Load and check:** row counts, types, missing values, and the planted issues (they should be found here too).
2. **Reproduce the answer key** figures that exist in the data (totals, rates), before any modelling.
3. **Define the target and the cut-off date.** Use only information available at prediction time. Hold out a later time period for testing (not a random split) when the data has dates.
4. **Baseline first:** a simple rule or a majority class. Every model must beat it.
5. **Model and evaluate:** AUC, precision and recall at a chosen threshold, lift by decile; compare with the preview's model page.
6. **Model card:** purpose, data, target, features, results, limits, who should not use it.

## Known problems

| Problem | Fix |
|---|---|
| Results too good to be true | Leakage: a feature that is only known after the outcome (e.g. a return date when predicting returns). Remove it. |
| Recent rows look negative when they are not | Outcomes not matured yet (returns, claims, churn). Test only on periods old enough. |
| Kernel cannot find packages | Select the `.venv` interpreter as the notebook kernel. |

## Clean up

Delete the `.venv` folder if you no longer need it.
