"""Steps 2 to 4: the three lookups. Read-only, narrow, and always "as of" a date."""
import duckdb


class LookupFailed(Exception):
    """The system did not answer. Different from an answer that says "nothing found"."""


class Tools:
    def __init__(self, path, down=()):
        self.db = duckdb.connect(str(path), read_only=True)
        self.down = set(down)          # systems switched off, for tests
        self.calls = []                # (tool, status)

    def _one(self, tool, sql, args, tries=3):
        for _ in range(tries):
            if tool in self.down:
                self.calls.append((tool, "error"))
                continue
            row = self.db.execute(sql, args).fetchone()
            self.calls.append((tool, "ok" if row else "empty"))
            return row
        raise LookupFailed(tool)

    def get_order(self, line_id, as_of):
        """Only orders already loaded on that day. A late file means nothing is found."""
        return self._one("get_order", "select order_date, amount_paid from order_view where line_id = ? and loaded_on <= ?", [line_id, as_of])

    def get_policy(self, day):
        return self._one("get_policy", "select policy_version, window_days, defective_window_days from policy_lookup where ? >= valid_from and ? < valid_to", [day, day])

    def already_refunded(self, line_id, as_of):
        return self._one("check_refund_history", "select refunded_on from refund_history where line_id = ? and refunded_on <= ?", [line_id, as_of]) is not None

    def close(self):
        self.db.close()
