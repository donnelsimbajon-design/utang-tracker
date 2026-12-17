"""Fictional-data Android UI test. Run only on a disposable QA emulator."""
import os, re, subprocess, time, xml.etree.ElementTree as ET
from pathlib import Path
out=Path(os.environ["RUNNER_TEMP"])/"ledger-smoke"
out.mkdir(exist_ok=True)
package=os.environ.get("UTANG_QA_PACKAGE","com.donnelsimbajon.utangtracker.qa")
def adb(*args):
    return subprocess.check_output(["adb",*map(str,args)],timeout=30)
def dump():
    adb("shell","uiautomator","dump","/sdcard/utang-qa.xml")
    return ET.fromstring(adb("shell","cat","/sdcard/utang-qa.xml"))
def shot(name):
    (out/(name+".png")).write_bytes(adb("exec-out","screencap","-p"))
    (out/(name+".xml")).write_bytes(ET.tostring(dump(),encoding="utf-8"))
def visible(node):
    b=list(map(int,re.findall(r"\d+",node.get("bounds",""))))
    return len(b)==4 and b[2]>b[0] and b[3]>b[1]
def locate(root,label,editable=False):
    nodes=[n for n in root.iter("node") if visible(n) and (label.casefold() in (n.get("text","").casefold(),n.get("content-desc","").casefold()) or (label=="Utang" and n.get("content-desc","").startswith("Utang · "))) and (not editable or n.get("class")=="android.widget.EditText")]
    if not nodes:return None
    return next((n for n in nodes if n.get("clickable")=="true"),nodes[0])
def swipe(direction="down"):
    size=adb("shell","wm","size").decode()
    w,h=map(int,re.findall(r"(\d+)x(\d+)",size)[-1])
    a,b=(.76,.29) if direction=="down" else (.29,.76)
    adb("shell","input","swipe",w//2,int(h*a),w//2,int(h*b),450)
    time.sleep(.4)
def find(label,scroll=True,editable=False):
    for direction,count in [("down",1),("up",5),("down",14)] if scroll else [("down",4)]:
        for i in range(count):
            node=locate(dump(),label,editable)
            if node is not None:return node
            if scroll:swipe(direction)
            else:time.sleep(1)
    shot("missing-"+re.sub(r"[^a-zA-Z0-9]","_",label)[:50])
    raise AssertionError("Missing UI label: "+label)
def tap(label,scroll=True,editable=False):
    node=find(label,scroll,editable)
    x1,y1,x2,y2=map(int,re.findall(r"\d+",node.attrib["bounds"]))
    assert x2>x1 and y2>y1,label
    adb("shell","input","tap",(x1+x2)//2,(y1+y2)//2)
    time.sleep(.7)
def enter(label,value,clear=False):
    tap(label,editable=True)
    if clear:
        adb("shell","input","keyevent","KEYCODE_MOVE_END")
        adb("shell","input","keyevent",*(["KEYCODE_DEL"]*24))
    adb("shell","input","text",value.replace(" ","%s"))
    adb("shell","input","keyevent",4)
    time.sleep(.5)
def exists(label):
    find(label,False)
def money_seen(amount):
    # Intl formatting may use a currency prefix or nonbreaking spaces.
    for n in dump().iter("node"):
        if not visible(n):continue
        for v in (n.get("text",""),n.get("content-desc","")):
            if amount in v:return True
    return False
try:
    adb("shell","svc","wifi","disable")
    adb("shell","svc","data","disable")
    tap("Add first customer",False)
    enter("Customer name","QA Sample Customer")
    tap("Save customer")
    tap("OK",False)
    tap("Create first utang",False)
    enter("Description (optional)","QA Cash")
    enter("Cash amount (PHP)","1000")
    if locate(dump(),"Payment schedule") is not None:
        tap("Payment schedule")
    else:
        # The new dropdown may be below the current viewport.
        package_info=adb("shell","dumpsys","package",package).decode()
        m=re.search(r"\bversionCode=(\d+)\b",package_info)
        if m and int(m.group(1))>=36:tap("Payment schedule")
    tap("One-time")
    tap("Save utang")
    if locate(dump(),"Confirm utang") is not None:
        tap("Confirm and save",False)
    tap("OK",False)
    tap("Utang",False)
    tap("Record hulog")
    enter("Amount received (PHP)","150",True)
    tap("Review payment")
    exists("Confirm recorded hulog")
    assert money_seen("850.00"),"Confirmation preview incorrect"
    shot("payment-confirmation")
    tap("Save payment",False)
    exists("Digital resibo")
    assert money_seen("850.00"),"Expected remaining balance 850.00"
    shot("partial-payment-receipt")
    adb("shell","am","force-stop",package)
    adb("shell","am","start","-W","-n",package+"/.MainActivity")
    time.sleep(10)
    # Schema 9 reopens a committed but unacknowledged receipt. Older published QA builds go directly home.
    if locate(dump(),"Digital resibo") is not None:
        assert money_seen("850.00"),"Recovered receipt has wrong remaining balance"
        shot("recovered-unacknowledged-receipt")
        tap("Back to ledger",False)
    else:
        package_info=adb("shell","dumpsys","package",package).decode()
        version_match=re.search(r"\bversionCode=(\d+)\b",package_info)
        assert version_match and int(version_match.group(1))<30,"Schema 9 did not recover the unacknowledged receipt"
    exists("Business overview")
    assert money_seen("850.00"),"Balance did not persist after restart"
    shot("offline-reopened")
    tap("Customers",False)
    enter("Search customers","QA Sample")
    # The extra customer tools may push the matching row below the viewport.
    # Search the visible list instead of accepting an off-screen XML node.
    node=None
    for direction,count in [("up",5),("down",12)]:
        for _ in range(count):
            node=next((n for n in dump().iter("node") if visible(n) and n.get("clickable")=="true" and n.get("content-desc","").startswith("QA Sample Customer,")),None)
            if node is not None:break
            swipe(direction)
        if node is not None:break
    assert node is not None,"Customer row not reachable after searching"
    assert "850.00" in node.get("content-desc",""),"Customer row balance differs"
    shot("customer-search")
    x1,y1,x2,y2=map(int,re.findall(r"\d+",node.attrib["bounds"]))
    adb("shell","input","tap",(x1+x2)//2,(y1+y2)//2)
    time.sleep(1)
    package_info=adb("shell","dumpsys","package",package).decode()
    version_match=re.search(r"\bversionCode=(\d+)\b",package_info)
    exists("Edit today’s hulog" if version_match and int(version_match.group(1))>=37 else "Record hulog")
    find("Remaining balance")
    assert money_seen("850.00"),"Customer profile balance differs from receipt"
    shot("customer-profile")
    tap("Back to ledger",False)
    tap("Collections",False)
    tap("Collection center · 1")
    package_info=adb("shell","dumpsys","package",package).decode()
    m=re.search(r"\bversionCode=(\d+)\b",package_info)
    if m and int(m.group(1))>=36:tap("Collection status")
    tap("Partially paid")
    find("QA Sample Customer")
    find("Due now")
    assert money_seen("850.00"),"Partial-payment queue balance differs"
    shot("partial-collection-queue")
    print("Offline native smoke: customer, debt, partial payment, receipt, restart, search, profile and partial queue passed.")
finally:
    try:
        shot("last-screen")
    finally:
        adb("shell","svc","wifi","enable")
        adb("shell","svc","data","enable")
