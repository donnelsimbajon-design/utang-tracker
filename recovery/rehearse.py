"""Only on disposable CI emulators, with fictional records. No real key or database copied."""
import json, hashlib, sys
from android_ui import *
APK="qa-output/utang-tracker-QA.apk"
PASS="QAfictionalRecovery2026"
WRONG="QAwrongRecovery2026"
DST="/sdcard/Download/"
TRANSFER=Path("recovery-transfer")
def wait_text(part,seconds=600,scroll=False):
    deadline=time.monotonic()+seconds
    while time.monotonic()<deadline:
        root=dump()
        for node in root.iter("node"):
            if visible(node) and any(part.casefold() in node.get(k,"").casefold() for k in ("text","content-desc")):return node
        if scroll:swipe("down")
        time.sleep(1)
    shot("missing-"+re.sub(r"[^a-zA-Z0-9]","_",part)[:50])
    raise AssertionError("Expected UI: "+part)
def touch_node(node):
    x1,y1,x2,y2=map(int,re.findall(r"\d+",node.attrib["bounds"]))
    assert x2>x1 and y2>y1
    adb("shell","input","tap",(x1+x2)//2,(y1+y2)//2)
    time.sleep(1)
def restart():
    adb("shell","am","force-stop",package)
    adb("shell","am","start","-W","-n",package+"/.MainActivity")
    time.sleep(10)
    exists("Business overview")
def fresh():
    assert package not in adb("shell","pm","list","packages",package).decode(),"Refusing existing installation"
    assert b"Success" in adb("install",APK)
    adb("shell","am","start","-W","-n",package+"/.MainActivity")
    time.sleep(20)
    tap("Get started",False)
    exists("Business overview")
    exists("Add first customer")
    assert money_seen("0.00")
def backup():
    restart()
    tap("Settings and tools",False)
    tap("Backup & sync")
    find("Backup & sync")
def share_export():
    enter("Backup passphrase",PASS)
    enter("Repeat passphrase",PASS)
    tap("Encrypt & share backup")
    # Wait for the actual Android chooser, not a guessed delay. Export uses the native AES implementation.
    deadline=time.monotonic()+600
    while time.monotonic()<deadline:
        activity=adb("shell","dumpsys","activity","activities").decode()
        root=dump()
        if any(visible(n) and 'Wrong passphrase or damaged backup file.' in n.get('text','') for n in root.iter('node')):
            shot('backup-self-check-failed')
            raise AssertionError('New encrypted backup failed its own authenticated decryption; no export permitted.')
        if re.search(r"(?:mResumedActivity|topResumedActivity).*?(?:ChooserActivity|IntentResolver)",activity,re.I):break
        time.sleep(2)
    else:
        shot("chooser-not-open")
        raise AssertionError("Android share chooser did not open")
    shot("encrypted-share-chooser")
    # Root is used ONLY on the disposable emulator to collect the already encrypted share file.
    # Do not access the database, SecureStore, passphrase or plaintext.
    adb("root")
    adb("wait-for-device")
    assert adb("shell","id","-u").strip()==b"0","Test emulator root unavailable"
    cache="/data/user/0/"+package+"/cache"
    paths=adb("shell","find",cache,"-maxdepth","1","-name","utang-backup-*.utang","-type","f").decode().splitlines()
    assert len(paths)==1,"Expected exactly one newly encrypted export"
    TRANSFER.mkdir(exist_ok=True)
    dest=TRANSFER/"qa-recovery.utang"
    adb("pull",paths[0],dest)
    data=json.loads(dest.read_text())
    assert data["format"]=="utang-encrypted" and data["version"]==1 and data["rounds"]==600000
    assert set(data)=={"format","version","kdf","rounds","salt","ciphertext"}
    assert len(data["ciphertext"])>40
    (TRANSFER/"SHA256SUMS").write_text(hashlib.sha256(dest.read_bytes()).hexdigest()+"  qa-recovery.utang\n")
    adb("unroot")
    adb("wait-for-device")
    adb("shell","input","keyevent",4)
    wait_text("Choose the copy saved outside this app",seconds=180,scroll=True)
def select_file(filename,passphrase,mode):
    if locate(dump(),"Backup action") is not None:
        tap("Backup action")
    else:
        info=adb("shell","dumpsys","package",package).decode()
        m=re.search(r"\bversionCode=(\d+)\b",info)
        if m and int(m.group(1))>=36:tap("Backup action")
    tap(mode)
    enter("Backup passphrase",passphrase,True)
    tap("Choose backup file")
    # DocumentsUI picker: select Downloads via navigation drawer. Files are pushed as ordinary external documents.
    for _ in range(3):
        root=dump()
        node=locate(root,filename)
        if node is not None:
            touch_node(node);return
        drawer=next((n for n in root.iter("node") if visible(n) and n.get("content-desc","") in ("Show roots","Open navigation drawer")),None)
        if drawer is not None:touch_node(drawer)
        node=locate(dump(),"Downloads")
        if node is not None:touch_node(node)
        time.sleep(1)
    tap(filename,False)
def push(path,name):
    adb("shell","mkdir","-p",DST)
    adb("push",path,DST+name)
    adb("shell","am","broadcast","-a","android.intent.action.MEDIA_SCANNER_SCAN_FILE","-d","file://"+DST+name)
def candidate37():
    info=adb('shell','dumpsys','package',package).decode()
    m=re.search(r'\bversionCode=(\d+)\b',info)
    return bool(m and int(m.group(1))>=37)
def verify_preview():
    wait_text("Selected backup",scroll=True)
    if candidate37():
        find("3 customers · 2 debts")
        find("3 payment records · 22 total rows")
        find("Outstanding ₱1,650.00")
    else:
        find("2 customers · 2 debts")
        find("2 payment records · 19 total rows")
        find("Outstanding ₱1,700.00")
def source():
    fresh()
    subprocess.run([sys.executable,"qa/extended_android.py"],check=True)
    if candidate37():
        restart()
        tap("Customers",False)
        enter("Search customers","QA Sample",True)
        touch_node(wait_text("QA Sample Customer,",scroll=True))
        tap("Edit today’s hulog")
        enter("Amount received (PHP)","200",True)
        tap("Review edit")
        tap("Save payment",False)
        exists("Digital resibo")
        assert money_seen("800.00")
        tap("Done — back to ledger")
        restart()
        tap("Customers",False)
        tap("+ Add customer")
        enter("Customer name","Recovery Archived QA")
        tap("Save customer")
        tap("OK",False)
        tap("Customers",False)
        enter("Search customers","Recovery Archived QA",True)
        tap("Delete customer")
        tap("Delete",False)
        tap("OK",False)
        find("No customers found")
        shot("source-archive-and-edited-receipt")
    backup()
    share_export()
    push(TRANSFER/"qa-recovery.utang","qa-recovery.utang")
    select_file("qa-recovery.utang",PASS,"Verify")
    wait_text("Selected copy verified against your current ledger.",scroll=True)
    verify_preview()
    shot("source-verified-external")
    print("PASS source: native encrypted export and external file verified against the original ledger.")
def receiver():
    fresh()
    original=TRANSFER/"qa-recovery.utang"
    expected=(TRANSFER/"SHA256SUMS").read_text().split()[0]
    assert hashlib.sha256(original.read_bytes()).hexdigest()==expected
    push(original,"qa-recovery.utang")
    bad=json.loads(original.read_text())
    # Change ciphertext itself while retaining valid envelope shape.
    s=bad["ciphertext"]; i=len(s)//2
    bad["ciphertext"]=s[:i]+("B" if s[i]=="A" else "A")+s[i+1:]
    corrupted=Path(os.environ["RUNNER_TEMP"])/"qa-corrupt.utang"
    corrupted.write_text(json.dumps(bad,separators=(",",":")))
    push(corrupted,"qa-corrupt.utang")
    backup()
    select_file("qa-recovery.utang",WRONG,"Restore")
    wait_text("Wrong passphrase or damaged backup file.",scroll=True)
    shot("wrong-passphrase-rejected")
    select_file("qa-corrupt.utang",PASS,"Restore")
    wait_text("Wrong passphrase or damaged backup file.",scroll=True)
    shot("tampered-file-rejected")
    restart()
    exists("Add first customer")
    assert money_seen("0.00"),"Failed restore changed empty ledger"
    backup()
    select_file("qa-recovery.utang",PASS,"Restore")
    verify_preview()
    tap("Confirm restore")
    tap("Restore",False)
    wait_text("Ledger restored",seconds=120)
    tap("OK",False)
    restart()
    assert money_seen("1,650.00" if candidate37() else "1,700.00"),"Restored total differs"
    shot("receiver-dashboard")
    info=adb("shell","dumpsys","package",package).decode()
    m=re.search(r"\bversionCode=(\d+)\b",info)
    if m and int(m.group(1))>=36:
        tap("Customers",False)
        enter("Search customers","QA Daily Customer",True)
        customer=next((n for n in dump().iter("node") if visible(n) and n.get("content-desc","").startswith("QA Daily Customer,")),None)
        assert customer is not None and "850.00" in customer.get("content-desc",""),"Restored customer balance not found"
        touch_node(customer)
        find("Purok 1 · Sample Street")
        find("Remaining balance")
        assert money_seen("850.00"),"Restored customer balance differs"
        shot("receiver-customer-address-and-balance")
    if candidate37():
        restart()
        tap("Customers",False)
        enter("Search customers","Recovery Archived QA",True)
        find("No customers found")
        tap("Show deleted customers")
        wait_text("Recovery Archived QA,",scroll=True)
        shot("receiver-archived-customer")
        restart()
        tap("Customers",False)
        enter("Search customers","QA Sample",True)
        customer=wait_text("QA Sample Customer,",scroll=True)
        assert "800.00" in customer.get("content-desc",""),"Edited payment did not restore"
        touch_node(customer)
        find("Remaining balance")
        assert money_seen("800.00")
        shot("receiver-edited-payment-balance")
    backup()
    select_file("qa-recovery.utang",PASS,"Verify")
    wait_text("Selected copy verified against your current ledger.",scroll=True)
    verify_preview()
    shot("receiver-canonical-match")
    info=adb("shell","dumpsys","package",package).decode()
    m=re.search(r"\bversionCode=(\d+)\b",info)
    if m and int(m.group(1))>=36:tap("Backup action")
    tap("Restore")
    wait_text("Existing records detected. Restore unavailable.",scroll=True)
    node=find("Choose backup file")
    assert node.get("enabled")=="false","Nonempty restore control should be disabled"
    shot("nonempty-restore-blocked")
    print("PASS receiver: wrong passphrase and tampering rejected; restored original logical fingerprint and balance on separate fresh emulator; nonempty restore refused.")
if __name__=="__main__":
    assert sys.argv[1] in ("source","receiver")
    try:
        (source if sys.argv[1]=="source" else receiver)()
    finally:
        shot("recovery-last-screen")
