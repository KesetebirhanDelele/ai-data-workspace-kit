# Set up the stack

For the Data Analyst - Marketing and Communications kit. Everything runs on your computer and is free. No cloud account, trial or password is needed.

**Tested on 24 December 2026:** Windows 11, Python 3.14.4.

## Results at a glance

| Layer | Tool | Route | Connection test |
|---|---|---|---|
| Warehouse (where the data is stored) | DuckDB 2.0.1 | Local | PASS |
| Transformation (cleaning and shaping) | SQL files run by DuckDB | Local | Uses the DuckDB test; the files are written in stage 6 |
| Orchestration (running steps in order) | Python script | Local | Python works; the script is written in stage 6 |
| Data science | Python notebook with pandas and scikit-learn | Local | PASS |
| Dashboards | Power BI Desktop | Local | PASS for the tools, using the example model; your own file comes in stage 6 |
| Spreadsheets | Excel | Local | PASS for reading and writing Excel files from Python; Excel is installed but was not opened |
| Ingestion (bringing data in) | CSV files from the kit's generator | Local | Nothing to connect; files arrive in stage 4 |
| Version control | Git | Local | PASS |

## 1. Python and DuckDB

**What it does:** Python runs the scripts. DuckDB is a database kept in one file.

**Account and cost:** none; both are free.

**Install** (already done on this computer). From the repository folder:

```
python -m venv .venv
.venv\Scripts\activate
pip install duckdb pandas scikit-learn matplotlib ipykernel nbconvert openpyxl
```

This makes a private folder, `.venv`, so these packages do not mix with your other projects. Git ignores it.

**Connect the AI assistant:** nothing to connect. The assistant writes SQL and Python files and runs them.

**Read-only connection test:**

```
.venv\Scripts\python -c "import duckdb; print(duckdb.sql('select 42 as ok').fetchall())"
```

Expected: `[(42,)]`

**Watch out:** in DuckDB 2.0.1, a query result made with `.sql(...)` no longer accepts `.fetchone()`. Use `.fetchall()`. Older tutorials may show the old form.

## 2. Python notebooks

**What it does:** a notebook mixes code, results and notes. You will use one for analysis and one predictive model.

**Account and cost:** none.

**Install:** the packages come with step 1. The Jupyter extension for VS Code is already installed.

**Connect the AI assistant:** nothing to connect.

**Connection test:** a small notebook ran in the `.venv` environment. It queried DuckDB and trained a tiny test model.

**Your step, untested:** when you first open a notebook in VS Code, choose the `.venv` interpreter at the top right as the kernel (the engine that runs the code).

## 3. Power BI Desktop

**What it does:** builds the data model, the DAX measures (Power BI's formula language) and the dashboard.

**Account and cost:** Power BI Desktop is free on Windows and already installed. Sharing reports online needs a licence or a trial. This kit does not need either.

**Your step before stage 6, untested here:** in Power BI Desktop, open **File > Options and settings > Options > Preview features**. If there is an option to save as a Power BI project (.pbip), turn it on. This saves the model as text that Git can track.

**Connect the AI assistant:** through the Power BI Modeling MCP server (a small program that lets the assistant work with a model). It is already connected in this session.

**Read-only connection test:** two checks passed.

1. The server found the Power BI Desktop file open on this computer. The assistant did not connect to that file.
2. The server loaded the example health insurance model from disk: 22 tables, 22 relationships and 10 measures, as its guide says. Nothing was changed.

**Safety rule for stage 6:** more than one Power BI file may be open. The assistant must confirm the file name before it changes a model.

## 4. Excel

**What it does:** pivot tables, and tie-outs (checking that two sources give the same total).

**Account and cost:** already installed. LibreOffice Calc is a free alternative.

**Connection test:** Python wrote an Excel file and read the same value back.

## If you change your mind later

- **Cloud database:** see `stacks/bigquery.md`. That guide is untested. Check Google's current limits and prices first.
- **Tableau:** see `stacks/tableau.md`. Also untested. It needs Node.js 22 or later for its AI connection; this computer has version 20.

## Trial end dates

None. Nothing in this setup is a trial.
