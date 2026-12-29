"""Daily order files: check the contract, load each file once, and watch for late or odd files."""
import csv
from datetime import datetime, timedelta


class ContractError(Exception):
    pass


def match_columns(columns, contract, use_renames=True):
    """Returns the agreed name of each column. Stops on anything unknown or missing."""
    renames = {r["from"]: r["to"] for r in contract["approved_renames"]} if use_renames else {}
    names = [renames.get(c, c) for c in columns]
    unknown = sorted(set(names) - set(contract["columns"]))
    missing = sorted(set(contract["columns"]) - set(names))
    if unknown or missing:
        raise ContractError(f"missing: {', '.join(missing) or 'none'}; unknown: {', '.join(unknown) or 'none'}")
    return names


def read(path):
    with open(path, encoding="utf-8", newline="") as f:
        rows = list(csv.reader(f))
    return rows[0], rows[1:]


def manifest(folder):
    """Files in the order they arrived, not the order of the dates in their names."""
    _, rows = read(folder / "_manifest.csv")
    return sorted((datetime.fromisoformat(a), f) for f, a in rows)


def load(db, folder, contract):
    """Loads files not yet in the load log. Safe to run again. Returns the number of files loaded."""
    done = {r[0] for r in db.execute("select source_file from raw.load_log").fetchall()}
    n = 0
    for arrived, name in manifest(folder):
        if name in done:
            continue
        columns, rows = read(folder / name)
        try:
            order = match_columns(columns, contract)
        except ContractError as e:
            raise ContractError(f"STOPPED at {name}. {e}. Nothing from this file was loaded. See runbook.md, Changed column.") from None
        count = lambda: db.execute("select count(*) from raw.orders").fetchone()[0]
        db.execute("begin")
        before = count()
        # A row sent again updates the order. It never adds a second one, and keeps the day it first arrived.
        picked = ", ".join(f'"{columns[order.index(c)]}"' for c in contract["columns"])
        db.execute(f"""insert into raw.orders select {picked}, '{name}', date '{arrived.date()}'
                       from read_csv('{(folder / name).as_posix()}', header = true, all_varchar = true)
                       on conflict (line_id) do update set qty = excluded.qty, net_sales = excluded.net_sales""")
        db.execute("insert into raw.load_log values (?,?,?,?)", [name, arrived, len(rows), count() - before])
        db.execute("commit")
        n += 1
    return n


def skipped_by_date_loader(folder):
    """Rows a loader would lose if it kept only dates newer than the newest one it has seen."""
    newest, lost, by_time = "", 0, {}
    for arrived, name in manifest(folder):
        by_time.setdefault(arrived, []).append(name)
    for names in by_time.values():
        days = [(n[7:17], n) for n in names]
        lost += sum(len(read(folder / n)[1]) for d, n in days if d <= newest and "resend" not in n)
        newest = max([newest] + [d for d, _ in days])
    return lost


def size_ok(rows, past):
    """Is this file a normal size? past = row counts of the last 14 days."""
    return len(past) < 7 or 0.4 <= rows / (sum(past) / len(past)) <= 1.8


def monitor(db, folder, contract):
    """What an engineer would have been told each morning at 06:00."""
    out, files, sizes = [], manifest(folder), {}
    arrived = {n[7:17]: a for a, n in files if "resend" not in n}
    day, last = datetime(2026, 7, 2, 6), datetime(2026, 9, 30, 6)
    while day <= last:
        want = (day - timedelta(days=1)).strftime("%Y-%m-%d")
        if arrived[want] > day:
            out.append((day.date().isoformat(), "Late file", f"orders for {want} have not arrived"))
        day += timedelta(days=1)
    for at, name in files:
        cols, rows = read(folder / name)
        d = datetime.strptime(name[7:17], "%Y-%m-%d")
        try:
            match_columns(cols, contract, use_renames=False)
        except ContractError as e:
            out.append((at.date().isoformat(), "Changed column", f"{name} stopped. {e}"))
        if "resend" in name:
            out.append((at.date().isoformat(), "Repeated file", f"{name}: {len(rows)} rows already loaded, none added"))
            continue
        past = [sizes[k] for k in ((d - timedelta(days=i)).strftime("%Y-%m-%d") for i in range(1, 15)) if k in sizes]
        if not size_ok(len(rows), past):
            out.append((at.date().isoformat(), "Odd size", f"{name}: {len(rows)} rows, average {sum(past) / len(past):.0f}"))
        sizes[name[7:17]] = len(rows)
    for d, system, calls, rate in db.execute("""
            select step_date, system, count(*), avg((status = 'error')::int) from clean.agent_step
            where kind = 'tool' group by 1, 2 having count(*) >= 10 and avg((status = 'error')::int) > 0.3 order by 1""").fetchall():
        out.append((str(d), "System failing", f"{system}: {rate:.0%} of {calls} calls failed"))
    return sorted(out)
