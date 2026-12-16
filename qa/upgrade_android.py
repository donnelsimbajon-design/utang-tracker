"""Upgrade test on an EMPTY disposable emulator only. Never uninstalls or clears a ledger."""
import os, re, subprocess, sys, time, xml.etree.ElementTree as ET
from pathlib import Path
OUT=Path(os.environ["RUNNER_TEMP"])/"upgrade-evidence"
OUT.mkdir(exist_ok=True)
PKG="com.donnelsimbajon.utangtracker.qa"
def adb(*args):
    return subprocess.check_output(["adb",*map(str,args)],timeout=90)
def dump():
    adb("shell","uiautomator","dump","/sdcard/utang-upgrade.xml")
    return ET.fromstring(adb("shell","cat","/sdcard/utang-upgrade.xml"))
def visible(n):
    b=list(map(int,re.findall(r"\d+",n.get("bounds",""))))
    return len(b)==4 and b[2]>b[0] and b[3]>b[1]
def labels(root):
    return [v for n in root.iter("node") if visible(n) for v in (n.get("text",""),n.get("content-desc",""))]
def find(predicate):
    for _ in range(8):
        root=dump()
        for n in root.iter("node"):
            if visible(n) and predicate(n):return n
        time.sleep(1)
    raise AssertionError("Expected visible control not found")
def tap(predicate):
    n=find(predicate)
    x1,y1,x2,y2=map(int,re.findall(r"\d+",n.attrib["bounds"]))
    adb("shell","input","tap",(x1+x2)//2,(y1+y2)//2)
    time.sleep(1)
def exact(label):
    return lambda n: label.casefold() in (n.get("text","").casefold(),n.get("content-desc","").casefold())
def shot(name):
    (OUT/(name+".png")).write_bytes(adb("exec-out","screencap","-p"))
    (OUT/(name+".xml")).write_bytes(ET.tostring(dump(),encoding="utf-8"))
def launch():
    adb("shell","am","start","-W","-n",PKG+"/.MainActivity")
    time.sleep(10)
def version(expected):
    info=adb("shell","dumpsys","package",PKG).decode()
    assert re.search(r"\bversionCode="+str(expected)+r"\b",info), "Wrong installed version"
    (OUT/("package-"+str(expected)+".txt")).write_text("\n".join(x.strip() for x in info.splitlines() if "versionCode=" in x or "versionName=" in x))
try:
    assert PKG not in adb("shell","pm","list","packages",PKG).decode(),"Refusing to test on an existing installation"
    assert b"Success" in adb("install","inputs/baseline.apk")
    version(int(os.environ.get('UTANG_BASELINE_CODE','24')))
    launch()
    tap(exact("Get started"))
    find(exact("Business overview"))
    subprocess.run([sys.executable,sys.argv[1]],check=True)
    adb("shell","svc","wifi","disable")
    adb("shell","svc","data","disable")
    adb("shell","am","force-stop",PKG)
    launch()
    find(exact("Business overview"))
    assert any("850.00" in x for x in labels(dump())),"Baseline balance differs"
    shot("before-upgrade")
    adb("shell","am","force-stop",PKG)
    # -r preserves the existing app sandbox and key. No downgrade, clear, or uninstall.
    assert b"Success" in adb("install","-r","inputs/candidate.apk"),"Android refused update"
    version(int(os.environ.get('UTANG_CANDIDATE_CODE','26')))
    launch()
    find(exact("Business overview"))
    home=labels(dump())
    assert not any("Welcome to Utang Tracker" in x for x in home),"Welcome state lost"
    assert "Total outstanding ₱850.00" in home,"Encrypted ledger did not reopen with the original balance"
    assert "₱150.00" in home,"Recorded collection missing after upgrade"
    shot("after-upgrade")
    # Dashboard contains a separate, non-clickable "Customers" metric.
    # Use the bottom-navigation accessibility node, not the metric text.
    tap(lambda n:n.get("content-desc")=="Customers" and n.get("clickable")=="true")
    tap(lambda n:n.get("class")=="android.widget.EditText" and n.get("content-desc")=="Search customers")
    adb("shell","input","text","QA%sSample")
    adb("shell","input","keyevent",4)
    time.sleep(1)
    tap(lambda n:n.get("content-desc","").startswith("QA Sample Customer,"))
    find(exact("Edit today’s hulog" if os.environ.get("UTANG_CANDIDATE_CODE")=="37" else "Record hulog"))
    assert any("850.00" in x for x in labels(dump())),"Customer balance lost"
    shot("after-upgrade-profile")
    print("PASS: in-place upgrade; original fictional customer, PHP850 balance and welcome state preserved.")
finally:
    try:
        shot("last-screen")
    finally:
        adb("shell","svc","wifi","enable")
        adb("shell","svc","data","enable")
