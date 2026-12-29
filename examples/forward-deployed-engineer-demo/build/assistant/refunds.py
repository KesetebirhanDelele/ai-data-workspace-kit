"""Pays refunds. Not part of the AI. Two rules: never above the limit, and never the same key twice."""


class RefundService:
    def __init__(self, db, limit):
        self.db, self.limit = db, limit
        db.execute("create table if not exists paid_refund (refund_key varchar primary key, amount decimal(12,2))")

    def pay(self, key, amount):
        if amount > self.limit:
            return "refused: above the limit"
        new = self.db.execute("insert into paid_refund values (?, ?) on conflict do nothing returning refund_key", [key, amount]).fetchall()
        return "paid" if new else "blocked: key already used"
