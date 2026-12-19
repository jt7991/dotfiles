import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

MODULE_PATH = Path(__file__).resolve().parents[1] / "context.py"
SPEC = importlib.util.spec_from_file_location("finni_context", MODULE_PATH)
context = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(context)


class ContextTests(unittest.TestCase):
    def test_state_filters_unknown_values_and_never_executes_shell(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            marker = root / "executed"
            state = root / "ports.env"
            state.write_text(f"ROOT='{root}'\nPORT_BASE=12400\nSECRET=never-print-this\nNAME=$(touch {marker})\n")
            result = context.read_port_state(state, root)
            self.assertEqual(result["ports"]["backend"], 12400)
            self.assertEqual(result["ports"]["mission-control"], 12401)
            self.assertNotIn("SECRET", json.dumps(result))
            self.assertFalse(marker.exists())

    def test_same_basename_different_checkout_rejects_ports(self):
        with tempfile.TemporaryDirectory() as directory:
            state = Path(directory) / "ports.env"
            state.write_text("ROOT='/another/checkout/finni'\nBACKEND_PORT=8080\n")
            result = context.read_port_state(state, Path(directory) / "finni")
            self.assertEqual(result, {"status": "root_mismatch", "ports": {}})

    def test_missing_state_is_not_created(self):
        with tempfile.TemporaryDirectory() as directory:
            state = Path(directory) / "missing" / "ports.env"
            self.assertEqual(context.read_port_state(state, Path(directory))["status"], "missing")
            self.assertFalse(state.parent.exists())

    def test_out_of_range_port_is_not_used(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            state = root / "ports.env"
            state.write_text(f"ROOT='{root}'\nBACKEND_PORT=99999\nDEN_PORT=0\n")
            self.assertEqual(context.read_port_state(state, root)["ports"], {})

    def test_repository_detection_accepts_only_exact_finni_remote(self):
        self.assertTrue(context.is_finni_remote("git@github.com:Finni-Health/finni.git"))
        self.assertTrue(context.is_finni_remote("https://github.com/Finni-Health/finni"))
        self.assertFalse(context.is_finni_remote("https://github.com/another/finni"))
        self.assertFalse(context.is_finni_remote("https://github.com/Finni-Health/finni-other.git"))

    def test_static_context_does_not_probe_network_or_listeners(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory) / "finni"
            backend = root / "packages" / "backend"
            backend.mkdir(parents=True)
            (backend / "package.json").write_text("{}")
            state_dir = Path(directory) / "fin-state"
            with patch.object(context, "git_output", side_effect=[str(root), "git@github.com:Finni-Health/finni.git", "test-branch"]), patch.object(context, "backend_health") as health, patch.object(context, "listening_processes") as listeners:
                result = context.build_context(root, state_dir)
            health.assert_not_called()
            listeners.assert_not_called()
            self.assertEqual(result["port_state_status"], "missing")
            self.assertFalse(state_dir.exists())


if __name__ == "__main__":
    unittest.main()
