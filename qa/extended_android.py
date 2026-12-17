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
from datetime import date, datetime, timedelta, timezone
def has_text(value):
    return any(value in (n.get("text",""),n.get("content-desc","")) for n in dump().iter("node"))
def restart():
    adb("shell","am","force-stop",package)
    adb("shell","am","start","-W","-n",package+"/.MainActivity")
    time.sleep(10)
    exists("Business overview")
def select_customer_result(name,expected_balance=None):
    # A matching row may be below the fold at 130% font scale. Keep searching
    # the real rendered list; never bypass a missing customer or balance.
    for direction,count in [("up",4),("down",10)]:
        for _ in range(count):
            root=dump()
            node=next((n for n in root.iter("node") if visible(n) and n.get("clickable")=="true" and n.get("content-desc","").startswith(name+",")),None)
            if node is not None:
                if expected_balance is not None:
                    assert expected_balance in node.get("content-desc",""),"Customer row has incorrect balance: "+node.get("content-desc","")
                x1,y1,x2,y2=map(int,re.findall(r"\d+",node.attrib["bounds"]))
                adb("shell","input","tap",(x1+x2)//2,(y1+y2)//2)
                time.sleep(1)
                find("Remaining balance")
                return
            swipe(direction)
    shot("missing-customer-result-"+re.sub(r"[^a-zA-Z0-9]","_",name)[:50])
    raise AssertionError("Customer search result not reachable: "+name)
def open_customer(name,expected_balance=None):
    tap("Customers",False)
    enter("Search customers",name,True)
    select_customer_result(name,expected_balance)
def expect(label):
    find(label)
    shot("assert-"+re.sub(r"[^a-zA-Z0-9]","_",label)[:65])
# Establish existing baseline first, on this exact APK.
subprocess.run(["python3","tests/android_ledger_smoke.py"],check=True)
try:
    adb("shell","svc","wifi","disable")
    adb("shell","svc","data","disable")
    restart()
    today=(datetime.fromtimestamp(int(adb("shell","date","+%s").decode().strip()),timezone.utc)+timedelta(hours=8)).date()
    start=(today-timedelta(days=2)).isoformat()
    package_info=adb("shell","dumpsys","package",package).decode()
    version_match=re.search(r"\bversionCode=(\d+)\b",package_info)
    phase40=bool(version_match and int(version_match.group(1))>=36)
    tap("Customers",False)
    tap("+ Add customer")
    enter("Customer name","QA Daily Customer")
    if phase40:
        enter("Contact (optional)","09171234567")
        tap("Choose Butuan barangay")
        tap("Search barangays",False,True)
        adb("shell","input","text","Libertad")
        tap("Select barangay Libertad",False)
        expect("Barangay: Libertad")
        enter("Purok / Sitio (optional)","Purok 1")
        enter("Street / House number (optional)","Sample Street")
    tap("Save customer")
    tap("OK",False)
    open_customer("QA Daily Customer")
    if phase40:expect("Purok 1 · Sample Street")
    tap("Add utang",False)
    enter("Description (optional)","QA Daily Item")
    tap("Item")
    enter("Item name","QA Rice")
    enter("Unit price (PHP)","1000")
    tap("Add item")
    enter("Utang date",start,True)
    if phase40:tap("Payment schedule")
    tap("Daily")
    enter("Payment per period (PHP)","100")
    enter("First due date",start,True)
    tap("Save utang")
    if locate(dump(),"Confirm utang") is not None:
        tap("Confirm and save",False)
    tap("OK",False)
    tap("Collections",False)
    tap("Collection center · 2")
    if phase40:tap("Collection status")
    tap("Overdue")
    enter("Search customers","QA Daily",True)
    expect("QA Daily Customer")
    expect("Overdue ₱200.00")
    expect("Today ₱100.00")
    if phase40:tap("Collection action")
    tap("Record hulog")
    enter("Amount received (PHP)","150",True)
    expect("Applied to previous unpaid · ₱150.00")
    expect("Applied to today · ₱0.00")
    expect("Still due now · ₱150.00")
    expect("Due tomorrow if no other payment is recorded · ₱250.00")
    tap("Review payment")
    exists("Confirm recorded hulog")
    assert money_seen("850.00")
    tap("Cancel",False)
    # A cancelled confirmation must not create a payment.
    tap("Back to ledger",False)
    restart()
    open_customer("QA Daily Customer")
    assert money_seen("1,000.00"),"Cancelled payment changed balance"
    tap("Record hulog")
    enter("Amount received (PHP)","150",True)
    tap("Review payment")
    tap("Save payment",False)
    exists("Digital resibo")
    assert money_seen("850.00")
    shot("daily-catchup-receipt")
    tap("Back to ledger",False)
    restart()
    open_customer("QA Daily Customer")
    assert money_seen("850.00"),"Catch-up did not persist"
    if phase40:
        expect("Scheduled today · ₱100.00")
        expect("Kulang today · ₱100.00 · Previous unpaid ₱50.00")
        if int(version_match.group(1))>=37:
            tap("Edit today’s hulog")
            enter("Amount received (PHP)","300",True)
        else:
            tap("Record hulog")
            tap("Fill payment amount (optional)")
            tap("All due now")
        expect("Still due now · ₱0.00")
        tap("Back to ledger",False)
        restart()
        open_customer("QA Daily Customer")
        assert money_seen("850.00"),"Cancelled quick-pay form changed balance"
    # Promise for today, without changing any money or installment date.
    if phase40:tap("More actions")
    tap("Record collection visit")
    tap("Promised to pay")
    enter("Promised payment date",today.isoformat(),True)
    tap("Save visit")
    expect("Visit history")
    restart()
    open_customer("QA Daily Customer")
    assert money_seen("850.00"),"Visit changed balance"
    expect("Follow-up · "+today.isoformat())
    tap("Back to ledger",False)
    tap("Collections",False)
    tap("Collection center · 2")
    if phase40:tap("Collection status")
    tap("Promised today")
    expect("QA Daily Customer")
    expect("Today ₱100.00")
    expect("Overdue ₱50.00")
    shot("promise-queue")
    # System dark mode and increased font scale on the same device; inspect actual captures.
    adb("shell","cmd","uimode","night","yes")
    adb("shell","settings","put","system","font_scale","1.3")
    restart()
    shot("dark-large-home")
    open_customer("QA Daily Customer","850.00")
    find("₱850.00")
    shot("dark-large-profile")
    # Return to normal font before the additional v34 navigation and full payment test.
    adb("shell","settings","put","system","font_scale","1.0")
    adb("shell","cmd","uimode","night","no")
    restart()
    package_info=adb("shell","dumpsys","package",package).decode()
    version_match=re.search(r"\bversionCode=(\d+)\b",package_info)
    if os.environ.get("PARENT_UX_EXTRA_QA")=="1" and version_match and int(version_match.group(1))>=34:
        if int(version_match.group(1))>=35:
            tap("Notifications",False)
            expect("Notifications")
            expect("All due now · 2")
            shot("phase39-alert-center")
            tap("Notification settings")
            expect("Collection reminders")
            adb("shell","pm","grant",package,"android.permission.POST_NOTIFICATIONS")
            tap("Enable collection reminders")
            tap("Payment saved & fully paid alerts")
            tap("Save reminder settings")
            expect("Collection reminders")
            tap("Back to ledger",False)
            restart()
        tap("More tools",False)
        expect("Settings & tools")
        if phase40:
            expect("Daily tools")
            expect("Protection & preferences")
            tap("Advanced & help")
            expect("Check ledger consistency")
        tap("Back to ledger",False)
        tap("Record a payment")
        enter("Search customers","QA Daily Customer",True)
        select_customer_result("QA Daily Customer","850.00")
        if int(version_match.group(1))>=37:
            tap("Edit today’s hulog")
            enter("Amount received (PHP)","1000",True)
            tap("Review edit")
            exists("Confirm edited hulog")
        else:
            tap("Record hulog")
            enter("Amount received (PHP)","850",True)
            tap("Review payment")
            exists("Confirm recorded hulog")
        tap("Save payment",False)
        exists("Digital resibo")
        find("₱0.00")
        shot("full-payment-receipt")
        if int(version_match.group(1))>=35:
            delivered=False
            for _ in range(10):
                state=adb("shell","dumpsys","notification","--noredact").decode(errors="replace")
                if any(package in block and "Utang fully paid" in block for block in state.split("NotificationRecord(")):
                    delivered=True
                    break
                time.sleep(2)
            assert delivered,"No fully paid phone alert found for this app"
            shot("phase39-payment-alert")
        tap("Done — back to ledger")
        restart()
        open_customer("QA Daily Customer","0.00")
        find("₱0.00")
        shot("fully-paid-after-restart")
        if phase40:
            restart()
            tap("Utang",False)
            tap("Utang status")
            tap("Paid")
            expect("QA Daily Item")
            restart()
            tap("Customers",False)
            tap("Customer tools")
            tap("Bulk customer entry")
            expect("Bulk customer entry")
            tap("Choose Butuan barangay")
            tap("Search barangays",False,True)
            adb("shell","input","text","Libertad")
            tap("Select barangay Libertad",False)
            expect("Fill missing barangays with Libertad")
            restart()
            tap("View collection charts")
            tap("Chart period")
            tap("Yearly")
            expect("Collection charts")
            tap("Chart type")
            tap("Line chart")
            shot("phase40-home-line-chart")
            restart()
            open_customer("QA Daily Customer","0.00")
            tap("Add utang")
            enter("Description (optional)","QA Interest Weekdays")
            enter("Cash amount (PHP)","1000")
            tap("Loan interest")
            tap("With interest")
            enter("Interest for whole term (%)","10")
            expect("Principal · ₱1,000.00")
            expect("Agreed interest · ₱100.00")
            tap("Payment schedule")
            tap("Daily")
            tap("Collection days")
            tap("Monday to Friday")
            enter("Payment per period (PHP)","100")
            expect("Scheduled balance: ₱1,100.00")
            tap("Save utang")
            exists("Confirm utang")
            assert money_seen("1,100.00")
            tap("Confirm and save",False)
            tap("OK",False)
            restart()
            open_customer("QA Daily Customer","1,100.00")
            find("₱1,100.00")
            shot("phase40-interest-persisted")
    print("Extended native acceptance passed: daily item, catch-up, cancellation, persisted receipt, promised-date queue, dark/large-text navigation.")
finally:
    try:
        shot("extended-last-screen")
    finally:
        adb("shell","cmd","uimode","night","no")
        adb("shell","settings","put","system","font_scale","1.0")
        adb("shell","svc","wifi","enable")
        adb("shell","svc","data","enable")
