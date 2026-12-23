"""Check the published scores against the per-example outputs without running inference."""
from pathlib import Path
import json
import statistics
from ocr import errors

root = Path(__file__).parent
assert errors("one two", "one too") == (1, 1)
assert errors("abc", "") == (3, 1)
for name, n in [("results", 24), ("stress", 6)]:
    versions = json.loads((root/f"{name}.json").read_text())
    assert len(versions) == 3
    for v in versions:
        rows = v["samples"]
        assert len(rows) == n
        assert [r["reference"] for r in rows] == [r["reference"] for r in versions[0]["samples"]]
        for r in rows:
            assert errors(r["reference"],r["output"]) == (r["char_errors"],r["word_errors"])
        assert v["exact"] == sum(r["output"] == r["reference"] for r in rows)
        assert v["median_s"] == statistics.median(r["seconds"] for r in rows)
        assert v["CER"] == sum(r["char_errors"] for r in rows)/sum(len(r["reference"]) for r in rows)
        assert v["WER"] == sum(r["word_errors"] for r in rows)/sum(len(r["reference"].split()) for r in rows)
    print(name, n, "slips × 3 versions PASS")
report = json.loads((root/"veilsight.json").read_text())
rows = report["runs"]
assert len(rows) == report["pages"] == 60
assert sum(r["detected"] for r in rows) == 247
assert report["detection_recall"] == 247 / sum(r["gt"] for r in rows)
assert report["redaction_precision"] == sum(r["tp_redactions"] for r in rows)/sum(r["redactions"] for r in rows)
assert report["client_ms_p50"] == statistics.median(r["clientMs"] for r in rows if r["clientMs"] is not None)
print("VeilSight recall, precision and latency PASS")
