# End-to-end API check. Needs the API running and a freshly seeded database:
#   mysql -u root < database/schema.sql && mysql -u root < database/reference.sql
#   mysql -u root < database/mock_data.sql
#   mysql -u root < database/test/second_admin.sql
#   mysql -u root < database/test/second_admin.sql
#   python tests/api_smoke_test.py      (pip install requests)
import os
import random
import sys

import requests

B = os.environ.get("API", "http://127.0.0.1:8000/api")
fails = []


def check(name, cond, extra=""):
    print(("PASS " if cond else "FAIL ") + name + (" " + str(extra) if not cond else ""))
    if not cond:
        fails.append(name)


def S():
    return requests.Session()


def login(email, role):
    session = S()
    response = session.post(
        B + "/auth/login",
        json={"email": email, "password": "password123", "role": role},
    )
    return session, response


# --- auth
session, response = login("donor@fluidly.test", "donor")
s = session
check(
    "donor login",
    response.status_code == 200 and response.json()["user"]["role"] == "donor",
    response.text,
)
response = S().post(
    B + "/auth/login",
    json={"email": "donor@fluidly.test", "password": "nope", "role": "donor"},
)
check("bad password 401", response.status_code == 401)
response = S().post(
    B + "/auth/login",
    json={
        "email": "admin1@fluidly.test",
        "password": "password123",
        "role": "donor",
    },
)
check("admin cannot log in as donor", response.status_code == 403, response.text)
response = S().post(
    B + "/auth/login",
    json={
        "email": "donor@fluidly.test",
        "password": "password123",
        "role": "admin",
    },
)
check("donor cannot log in as admin", response.status_code == 403)
check("me unauthenticated null", S().get(B + "/auth/me").json()["user"] is None)
check("donor route needs login", S().get(B + "/donor/dashboard").status_code == 401)

# --- signup
em = f"test{random.randint(1000, 99999)}@fluidly.test"
su = {
    "name": "Test Person",
    "birthday": "2000-01-01",
    "sex": "Female",
    "email": em,
    "contact_number": "0917-123-4567",
    "bloodtype_id": 3,
    "password": "password123",
    "illness_history": "",
}
r = S().post(B + "/auth/signup", json=su)
check("signup 201", r.status_code == 201, r.text)
r = S().post(B + "/auth/signup", json=su)
check("duplicate signup 409", r.status_code == 409)
r = S().post(B + "/auth/signup", json={**su, "email": "x@y.z", "password": "short"})
check("short password 422", r.status_code == 422)
r = S().post(B + "/auth/signup", json={**su, "email": "b@c.d", "birthday": "2999-01-01"})
check("future birthday 422", r.status_code == 422)

# --- donor dashboard
r = s.get(B + "/donor/dashboard").json()
check(
    "dashboard compat",
    len(r["compatibility"]["can_donate_to"]) == 4 and len(r["compatibility"]["can_receive_from"]) == 2,
    r["compatibility"],
)  # O+ gives to 4, receives from O+,O-
check(
    "dashboard credits tier",
    r["credits"]["tier"]["name"] in ("Bronze", "Silver", "Gold", "Platinum") and r["credits"]["balance"] >= 0,
)
check("dashboard eligibility", "eligible" in r["eligibility"])
act = s.get(B + "/donor/activity").json()
check("activity past+upcoming", len(act["past"]) >= 1 and len(act["upcoming"]) >= 1)
# switch role
r = s.post(B + "/auth/role", json={"role": "patient"})
check("switch to patient", r.json()["user"]["role"] == "patient")
check("donor route blocked as patient", s.get(B + "/donor/dashboard").status_code == 403)
s.post(B + "/auth/role", json={"role": "donor"})

# --- drive signup
drives = s.get(B + "/drives?when=upcoming").json()["drives"]
d4 = [d for d in drives if d["location_name"].startswith("Taft")][0]
r = s.post(f"{B}/drives/{d4['drive_id']}/signup")
check("drive signup", r.status_code == 200, r.text)
r = s.delete(f"{B}/drives/{d4['drive_id']}/signup")
check("drive cancel", r.status_code == 200)

# --- request: patient (new user) pays individual
p = S()
p.post(B + "/auth/login", json={"email": em, "password": "password123", "role": "patient"})
r = p.post(
    B + "/requests",
    json={"bloodtype_id": 3, "units_needed": 2, "location_id": 1, "payment_method": "individual"},
)
check("request created pending", r.status_code == 201 and r.json()["status"] == "pending", r.text)
rid = r.json()["request_id"]
r = p.post(
    B + "/requests",
    json={
        "bloodtype_id": 6,
        "units_needed": 9,
        "location_id": 2,
        "payment_method": "organization",
        "organization_name": "Pasig General",
    },
)
check(
    "request unavailable when no stock", r.status_code == 201 and r.json()["status"] == "unavailable", r.text
)
rid_un = r.json()["request_id"]
r = p.post(
    B + "/requests",
    json={"bloodtype_id": 3, "units_needed": 1, "location_id": 1, "payment_method": "credits"},
)
check("credits denied with 0 balance", r.status_code == 422, r.text)
r = p.post(
    B + "/requests",
    json={"bloodtype_id": 3, "units_needed": 1, "location_id": 1, "payment_method": "organization"},
)
check("org name required", r.status_code == 422)
check("my requests", len(p.get(B + "/requests").json()["requests"]) == 2)
other = S()
other.post(
    B + "/auth/login", json={"email": "maria@fluidly.test", "password": "password123", "role": "patient"}
)
check("other user cannot see request", other.get(f"{B}/requests/{rid}").status_code == 404)

# --- admin approve/release
a = S()
r = a.post(
    B + "/auth/login", json={"email": "admin1@fluidly.test", "password": "password123", "role": "admin"}
)
check("admin login", r.status_code == 200 and r.json()["user"]["location"]["location_id"] == 1, r.text)
sm = a.get(B + "/admin/summary").json()
check("summary shape", "stock" in sm and len(sm["stock"]["by_type"]) == 8 and sm["requests"]["pending"] >= 1)
before = sm["stock"]["total"]
reqs = a.get(B + "/admin/requests").json()["requests"]
check("admin sees open requests", any(x["request_id"] == rid for x in reqs))
a2 = S()
a2.post(B + "/auth/login", json={"email": "admin2@fluidly.test", "password": "password123", "role": "admin"})
check("other bank cannot approve", a2.post(f"{B}/admin/requests/{rid}/approve", json={}).status_code == 404)
r = a.post(f"{B}/admin/requests/{rid}/approve", json={"note": "Pick up at counter"})
check("approve", r.status_code == 200 and len(r.json()["bags"]) == 2, r.text)
check("stock reduced after reserve", a.get(B + "/admin/summary").json()["stock"]["total"] == before - 2)
det = p.get(f"{B}/requests/{rid}").json()["request"]
check(
    "tracking timeline",
    [t["status"] for t in det["timeline"]] == ["pending", "approved"] and len(det["bags"]) == 2,
    det["timeline"],
)
r = a.post(f"{B}/admin/requests/{rid}/release")
check("release", r.status_code == 200)
check(
    "fulfilled + paid",
    p.get(f"{B}/requests/{rid}").json()["request"]["status"] == "fulfilled"
    and p.get(f"{B}/requests/{rid}").json()["request"]["payment_status"] == "paid",
)
check("cannot cancel fulfilled", p.post(f"{B}/requests/{rid}/cancel").status_code == 409)
r = a2.post(f"{B}/admin/requests/{rid_un}/approve", json={})
check("approve fails without stock", r.status_code == 409, r.text)
r = a2.post(f"{B}/admin/requests/{rid_un}/reject", json={"note": "x"})
check("reject needs real reason", r.status_code == 422)
r = a2.post(f"{B}/admin/requests/{rid_un}/reject", json={"note": "No AB- in stock this week"})
check("reject", r.status_code == 200, r.text)

# --- messages
r = p.post(f"{B}/requests/{rid}/messages", json={"body": "Thank you!"})
check("patient message", r.status_code == 201)
r = a.post(f"{B}/admin/requests/{rid}/release")
r = a.post(f"{B}/requests/{rid}/messages", json={"body": "You are welcome."})
check("admin message", r.status_code == 201, r.text)
m = p.get(f"{B}/requests/{rid}/messages").json()["messages"]
check(
    "thread order+mine",
    [x["sender_role"] for x in m] == ["requester", "admin"] and m[0]["mine"] and not m[1]["mine"],
)

# --- credits: juan (donor) pays with credits, then admin cancels -> refund
reward_before = s.get(B + "/donor/credits").json()
check("reward catalogue available", len(reward_before["rewards"]) == 7)
reward = reward_before["rewards"][0]
claim = s.post(B + "/donor/reward-claims", json={"reward_id": reward["reward_id"], "location_id": 1})
check("donor claims reward", claim.status_code == 200 and claim.json()["claim_code"].startswith("FLD-"), claim.text)
claim_code = claim.json().get("claim_code", "")
reward_after = s.get(B + "/donor/credits").json()
check("reward claim deducts credits", reward_after["credits"]["balance"] == reward_before["credits"]["balance"] - reward["points_cost"])
check("claim appears in donor history", any(c["claim_code"] == claim_code and c["status"] == "open" for c in reward_after["claims"]))
admin_claims = a.get(B + "/admin/reward-claims").json()["claims"]
owned_claim = next((c for c in admin_claims if c["claim_code"] == claim_code), None)
check("admin sees bank reward claim", owned_claim is not None)
claim_id = owned_claim["claim_id"] if owned_claim else 0
check("other bank cannot see claim", claim_id > 0 and a2.post(f"{B}/admin/reward-claims/{claim_id}/fulfill").status_code == 404)
check("admin marks reward handed over", claim_id > 0 and a.post(f"{B}/admin/reward-claims/{claim_id}/fulfill").status_code == 200)
check("fulfilled claim cannot be used twice", claim_id > 0 and a.post(f"{B}/admin/reward-claims/{claim_id}/fulfill").status_code == 409)
refund_claim = s.post(B + "/donor/reward-claims", json={"reward_id": reward["reward_id"], "location_id": 1})
refund_code = refund_claim.json().get("claim_code", "")
refund_row = next((c for c in a.get(B + "/admin/reward-claims").json()["claims"] if c["claim_code"] == refund_code), None)
refund_id = refund_row["claim_id"] if refund_row else 0
check("admin cancels reward claim", refund_claim.status_code == 200 and refund_id > 0 and a.post(f"{B}/admin/reward-claims/{refund_id}/cancel").status_code == 200)
check("cancelled claim refunds credits", s.get(B + "/donor/credits").json()["credits"]["balance"] == reward_before["credits"]["balance"] - reward["points_cost"])
cr0 = s.get(B + "/donor/credits").json()["credits"]["balance"]
r = s.post(
    B + "/requests",
    json={"bloodtype_id": 1, "units_needed": 1, "location_id": 1, "payment_method": "credits"},
)
check("donor credit request", r.status_code == 201, r.text)
cid = r.json()["request_id"]
r = a.post(f"{B}/admin/requests/{cid}/approve", json={})
check("approve credit request", r.status_code == 200, r.text)
cr1 = s.get(B + "/donor/credits").json()["credits"]["balance"]
check("credits deducted", cr1 == cr0 - 100, (cr0, cr1))
r = a.post(f"{B}/admin/requests/{cid}/cancel", json={"note": "Test"})
check("admin cancel approved", r.status_code == 200, r.text)
cr2 = s.get(B + "/donor/credits").json()["credits"]["balance"]
check("credits refunded", cr2 == cr0, (cr0, cr2))
check("units back available", a.get(B + "/admin/summary").json()["stock"]["total"] == before - 2)

# --- admin donation flow
r = a.post(
    B + "/admin/donors",
    json={
        "name": "Walk In",
        "birthday": "1995-05-05",
        "sex": "Male",
        "bloodtype_id": 8,
        "contact_number": "0917-000-1111",
        "email": "",
    },
)
check("register walk-in donor", r.status_code == 201, r.text)
wid = r.json()["donor"]["donor_id"]
r = a.post(
    B + "/admin/donors",
    json={
        "name": "Walk In",
        "birthday": "1995-05-05",
        "sex": "Male",
        "bloodtype_id": 8,
        "contact_number": "0917-000-1111",
    },
)
check("duplicate donor 409", r.status_code == 409)
r = a.post(B + "/admin/donations", json={"donor_id": wid, "units_donated": 1, "test_result": "passed"})
check(
    "record donation",
    r.status_code == 201 and len(r.json()["bags"]) == 1 and r.json()["credits"]["points"] == 100,
    r.text,
)
r = a.post(B + "/admin/donations", json={"donor_id": wid, "units_donated": 1, "test_result": "passed"})
check("too soon 409", r.status_code == 409, r.text)
r = a.post(B + "/admin/donations", json={"donor_id": 5, "units_donated": 1, "test_result": "passed"})
check("paolo not eligible (donated 12d ago)", r.status_code == 409)
bea = [d for d in a2.get(B + "/admin/donors?q=Joy").json()["donors"]][0]
r = a2.post(
    B + "/admin/donations",
    json={
        "donor_id": bea["donor_id"],
        "units_donated": 1,
        "test_result": "failed",
        "notes": "Low hemoglobin",
    },
)
check(
    "failed test stores no bag, no credits",
    r.status_code == 201 and r.json()["bags"] == [] and r.json()["credits"] is None,
    r.text,
)
check("donation records", len(a.get(B + "/admin/donations?q=Walk").json()["donations"]) == 1)
inv = a.get(B + "/admin/inventory?q=L1-").json()["units"]
check("inventory list", len(inv) > 0 and "days_left" in inv[0])
r = a.post(f"{B}/admin/inventory/{inv[0]['bag_number']}/discard")
check("discard", r.status_code == 200)
r = a2.post(f"{B}/admin/inventory/{inv[0]['bag_number']}/discard")
check("cross-bank discard 404", r.status_code == 404)
# --- drives & news admin
r = a.post(
    B + "/admin/drives",
    json={
        "title": "Test Drive",
        "venue": "Hall",
        "drive_date": "2027-01-10",
        "start_time": "09:00",
        "end_time": "08:00",
    },
)
check("drive end<start 422", r.status_code == 422)
r = a.post(
    B + "/admin/drives",
    json={
        "title": "Test Drive",
        "venue": "Hall",
        "drive_date": "2027-01-10",
        "start_time": "09:00",
        "end_time": "12:00",
        "slots": "",
    },
)
check("create drive", r.status_code == 201, r.text)
did = r.json()["drive_id"]
r = a.put(
    f"{B}/admin/drives/{did}",
    json={
        "title": "Test Drive 2",
        "venue": "Hall",
        "drive_date": "2027-01-10",
        "start_time": "09:00",
        "end_time": "12:00",
        "slots": 5,
    },
)
check("update drive", r.status_code == 200, r.text)
r = a.delete(f"{B}/admin/drives/{did}")
check("delete drive", r.status_code == 200)
r = a.post(
    B + "/admin/news",
    json={"title": "Hello", "summary": "Hi there", "body": "Some body text here", "category": "news"},
)
check("create news", r.status_code == 201, r.text)
a.delete(f"{B}/admin/news/{r.json()['news_id']}")
check("patient cannot hit admin", p.get(B + "/admin/summary").status_code == 403)
print("\nFAILED:", fails if fails else "none")
sys.exit(1 if fails else 0)
