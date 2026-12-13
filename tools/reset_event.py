"""
Reset eventu – zmaže všetky dáta teamov (postup aj názvy) vo Firestore
a odhlási všetky zariadenia (vrátia sa na obrazovku s heslom).
Po resete začínajú všetky teamy od nuly a pri prvom prihlásení si znova vyberajú názov.

Použitie (z priečinka projektu):
    python tools/reset_event.py            # ukáže, čo sa zmaže, a vypýta si potvrdenie
    python tools/reset_event.py --dry-run  # len ukáže aktuálny stav, nič nemaže
    python tools/reset_event.py --yes      # zmaže bez otázky
    python tools/reset_event.py --all      # zmaže dáta VŠETKÝCH eventov (aj testovacie)

Jednorazová príprava:
    1. pip install firebase-admin
    2. Firebase konzola → ⚙ Project settings → Service accounts → Generate new private key
    3. Stiahnutý súbor ulož ako tools/service-account.json
       (je v .gitignore – NIKDY ho nedávaj na GitHub, dáva plný prístup k databáze)
"""

import argparse
import re
import sys
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_KEY = ROOT / "tools" / "service-account.json"
CONFIG_JS = ROOT / "data" / "config.js"


def read_event_id() -> str:
    text = CONFIG_JS.read_text(encoding="utf-8")
    match = re.search(r'eventId\s*:\s*["\']([^"\']+)["\']', text)
    if not match:
        sys.exit(f"Nenašiel som eventId v {CONFIG_JS}")
    return match.group(1)


def connect(key_path: Path):
    try:
        import firebase_admin
        from firebase_admin import credentials, firestore
    except ImportError:
        sys.exit("Chýba knižnica firebase-admin. Nainštaluj ju: pip install firebase-admin")

    if not key_path.exists():
        sys.exit(
            f"Nenašiel som admin kľúč: {key_path}\n"
            "Firebase konzola → ⚙ Project settings → Service accounts → Generate new private key\n"
            "a súbor ulož ako tools/service-account.json"
        )
    firebase_admin.initialize_app(credentials.Certificate(str(key_path)))
    return firestore.client(), firestore


def describe_event(db, event_id: str) -> int:
    docs = list(db.collection("events").document(event_id).collection("progress").stream())
    print(f"\nEvent '{event_id}': {len(docs)} team(ov) s dátami")
    for doc in docs:
        data = doc.to_dict() or {}
        counts = data.get("counts") or {}
        name = data.get("teamName") or "(bez názvu)"
        print(f"  - {data.get('teamId', '?'):<12} {name:<30} úloh s postupom: {sum(1 for v in counts.values() if v)}")
    return len(docs)


def main():
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8")

    parser = argparse.ArgumentParser(description="Reset dát eventu vo Firestore")
    parser.add_argument("--yes", action="store_true", help="zmazať bez potvrdenia")
    parser.add_argument("--dry-run", action="store_true", help="nič nemazať, len ukázať stav")
    parser.add_argument("--all", action="store_true", help="zmazať všetky eventy, nielen aktuálny")
    parser.add_argument("--key", type=Path, default=DEFAULT_KEY, help="cesta k service-account JSON")
    args = parser.parse_args()

    db, firestore = connect(args.key)
    events = db.collection("events")

    if args.all:
        event_ids = [ref.id for ref in events.list_documents()]
        print(f"Eventy v databáze: {', '.join(event_ids) or '(žiadne)'}")
        for event_id in event_ids:
            describe_event(db, event_id)
        target, label = events, "VŠETKY eventy"
    else:
        event_id = read_event_id()
        describe_event(db, event_id)
        target, label = events.document(event_id), f"event '{event_id}'"

    if args.dry_run:
        print("\n--dry-run: nič som nezmazal.")
        return

    if not args.yes:
        answer = input(f"\nNaozaj zmazať {label}? Napíš 'reset' pre potvrdenie: ").strip().lower()
        if answer != "reset":
            print("Zrušené, nič som nezmazal.")
            return

    # najprv nový reset kód → všetky otvorené appky sa okamžite odhlásia,
    # až potom zmazanie dát (aby nikomu nepreblikla obrazovka s názvom teamu)
    db.collection("meta").document("reset").set(
        {"token": uuid.uuid4().hex, "resetAt": firestore.SERVER_TIMESTAMP}
    )
    db.recursive_delete(target)
    print(f"\nHotovo, vymazané: {label}. Všetci sú odhlásení a teamy začínajú od nuly.")


if __name__ == "__main__":
    main()
