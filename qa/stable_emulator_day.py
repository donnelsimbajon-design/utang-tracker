"""Set a predictable same-day window only on a disposable GitHub Actions emulator."""
import os, subprocess, time
from datetime import datetime, timedelta, timezone

def adb(*args):
    return subprocess.check_output(["adb",*args],timeout=45).decode().strip()

def set_qa_clock(value):
    assert os.environ.get("GITHUB_ACTIONS")=="true","CI-only clock control"
    assert adb("get-serialno").startswith("emulator-"),"Refusing to change physical device clock"
    adb("root")
    adb("wait-for-device")
    try:
        assert adb("shell","id","-u")=="0","Clock control needs a disposable rootable emulator"
        adb("shell","settings","put","global","auto_time","0")
        adb("shell","date","-u",value.strftime("%m%d%H%M%Y.%S"))
        assert abs(int(adb("shell","date","+%s"))-int(value.timestamp()))<15,"Emulator clock adjustment failed"
    finally:
        adb("unroot")
        adb("wait-for-device")
    print("QA emulator clock:",adb("shell","date","-u"))

if __name__=="__main__":
    # Philippine noon gives same-day tests twelve hours before local midnight.
    day=(datetime.now(timezone.utc)+timedelta(hours=8)).date()
    set_qa_clock(datetime(day.year,day.month,day.day,4,tzinfo=timezone.utc))
