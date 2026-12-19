"""No live redemptions: all Codex requests and notifications are mocked."""

import copy
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import codex_auto_reset as reset


class AutoResetTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.state_path = Path(self.temp.name) / "state.json"
        patcher = patch.object(reset, "STATE", self.state_path)
        patcher.start()
        self.addCleanup(patcher.stop)
        self.clock = patch.object(reset.time, "time", return_value=1000)
        self.clock.start()
        self.addCleanup(self.clock.stop)
        self.api = patch.object(reset, "codex_request").start()
        self.notify = patch.object(reset, "notify").start()
        self.addCleanup(patch.stopall)
        self.credit = {"id": "soon", "status": "available", "resetType": "codexRateLimits", "expiresAt": 1250}
        self.usage = {
            "rateLimitsByLimitId": {"codex": {"secondary": {"usedPercent": 25}}},
            "rateLimitResetCredits": {"credits": [self.credit]},
        }

    def test_redeems_earliest_eligible_credit_with_persisted_retry_key(self):
        self.usage["rateLimitResetCredits"]["credits"].insert(0, dict(self.credit, id="later", expiresAt=1290))
        def request(method="account/rateLimits/read", params=None):
            if method == "account/rateLimits/read":
                return self.usage
            self.assertEqual(method, "account/rateLimitResetCredit/consume")
            self.assertEqual(params["creditId"], "soon")
            saved = json.loads(self.state_path.read_text())
            self.assertEqual(params["idempotencyKey"], saved["attempts"]["soon"]["idempotencyKey"])
            return {"outcome": "reset"}
        self.api.side_effect = request
        state = {}
        reset.check(state)
        self.assertEqual(state["attempts"]["soon"]["outcome"], "reset")
        self.notify.assert_called_once()

    def test_ineligible_credits_never_redeemed(self):
        for changes in ({"expiresAt": 1000}, {"expiresAt": 999}, {"expiresAt": 1301},
                        {"status": "redeemed"}, {"resetType": "unknown"}, {"expiresAt": None}):
            with self.subTest(changes=changes):
                usage = copy.deepcopy(self.usage)
                usage["rateLimitResetCredits"]["credits"] = [dict(self.credit, **changes)]
                self.api.reset_mock()
                self.api.side_effect = None
                self.api.return_value = usage
                reset.check({})
                self.api.assert_called_once_with()

    def test_no_usage_or_missing_credits_does_not_redeem(self):
        for usage in ({}, {"rateLimitResetCredits": {"credits": [self.credit]}},
                      dict(self.usage, rateLimitsByLimitId={"codex": {"primary": {"usedPercent": 0}}})):
            self.api.reset_mock()
            self.api.return_value = usage
            reset.check({})
            self.api.assert_called_once_with()

    def test_dry_run_does_not_redeem_or_write_state(self):
        self.api.return_value = self.usage
        reset.check({}, dry_run=True)
        self.api.assert_called_once_with()
        self.assertFalse(self.state_path.exists())

    def test_timeout_reuses_key_after_restart_and_success_is_not_repeated(self):
        self.api.side_effect = [self.usage, TimeoutError("test timeout")]
        with self.assertRaises(TimeoutError):
            reset.check({})
        original_params = self.api.call_args.args[1]
        state = json.loads(self.state_path.read_text())
        self.api.side_effect = [self.usage, {"outcome": "reset"}]
        reset.check(state)
        self.assertEqual(self.api.call_args.args[1], original_params)
        self.api.reset_mock()
        self.api.side_effect = None
        self.api.return_value = self.usage
        reset.check(state)
        self.api.assert_called_once_with()

    def test_nothing_to_reset_allows_a_new_attempt_later(self):
        self.api.side_effect = [self.usage, {"outcome": "nothingToReset"}, self.usage, {"outcome": "reset"}]
        state = {}
        reset.check(state)
        key = self.api.call_args.args[1]["idempotencyKey"]
        self.assertNotIn("soon", state["attempts"])
        reset.check(state)
        self.assertNotEqual(self.api.call_args.args[1]["idempotencyKey"], key)
        self.notify.assert_called_once()


if __name__ == "__main__":
    unittest.main()
