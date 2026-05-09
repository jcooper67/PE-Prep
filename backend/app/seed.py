"""Run with: python -m app.seed"""
from app.database import SessionLocal, engine
from app.models import Question
from app.models.user import User
from app.services.auth_service import hash_password
import app.models  # noqa: F401 — ensure all models are registered

DEFAULT_USER = {
    "email": "admin@example.com",
    "username": "admin",
    "password": "admin123",
}

SEED_QUESTIONS = [
    {
        "topic": "beams",
        "subtopic": "flexural capacity",
        "difficulty": "medium",
        "stem": (
            "A W16x40 steel beam (A992) spans **20 ft** simply supported with a uniformly "
            "distributed dead load of **1.5 kip/ft** and live load of **2.0 kip/ft**. "
            "The beam has full lateral support. Using **LRFD**, what is the controlling "
            "factored moment demand M\u1d64?\n\n"
            "Use load combination: **1.2D + 1.6L**"
        ),
        "option_a": "75.0 kip-ft",
        "option_b": "94.0 kip-ft",
        "option_c": "250.0 kip-ft",
        "option_d": "312.5 kip-ft",
        "correct_ans": "C",
        "explanation": (
            "**Step 1:** Factored load w\u1d64 = 1.2(1.5) + 1.6(2.0) = 1.8 + 3.2 = **5.0 kip/ft**\n\n"
            "**Step 2:** M\u1d64 = w\u1d64L\u00b2/8 = 5.0 \u00d7 (20)\u00b2 / 8 = 5.0 \u00d7 400 / 8 = **250.0 kip-ft**\n\n"
            "**Reference:** ASCE 7-22 \u00a72.3.1, AISC 360-22 Chapter F"
        ),
        "image_path": None,
        "reference": "ASCE 7-22 \u00a72.3.1 / AISC 360-22 Ch. F",
    },
    {
        "topic": "connections",
        "subtopic": "bolt shear",
        "difficulty": "medium",
        "stem": (
            "A bolted lap splice uses **four 3/4\" A325-N bolts** in single shear. "
            "The plates are A36 steel. What is the **design shear strength** (LRFD) "
            "of the bolt group?\n\n"
            "Given: \u03c6r\u2099 per bolt (single shear, A325-N, 3/4\") = **15.9 kips**"
        ),
        "option_a": "47.7 kips",
        "option_b": "63.6 kips",
        "option_c": "79.5 kips",
        "option_d": "95.4 kips",
        "correct_ans": "B",
        "explanation": (
            "**Design strength** = n \u00d7 \u03c6r\u2099 = 4 \u00d7 15.9 = **63.6 kips**\n\n"
            "Always check all limit states (bearing, gross/net section) in addition to bolt shear. "
            "Bolt shear controls here.\n\n"
            "**Reference:** AISC 360-22 \u00a7J3.6"
        ),
        "image_path": None,
        "reference": "AISC 360-22 \u00a7J3.6",
    },
    {
        "topic": "seismic",
        "subtopic": "seismic weight",
        "difficulty": "easy",
        "stem": (
            "For seismic design under ASCE 7-22, which of the following loads "
            "are included in the **effective seismic weight W**?\n\n"
            "I. 100% of dead load\n"
            "II. 25% of floor live load in storage areas\n"
            "III. A partition load of at least 10 psf where partitions are present\n"
            "IV. 100% of roof live load"
        ),
        "option_a": "I only",
        "option_b": "I and IV only",
        "option_c": "I, II, and III",
        "option_d": "I, II, III, and IV",
        "correct_ans": "C",
        "explanation": (
            "Per ASCE 7-22 \u00a712.7.2, the effective seismic weight W includes:\n\n"
            "- **100% of dead load** (always)\n"
            "- **25% of floor live load** in storage areas\n"
            "- **Partition load** \u2265 10 psf where applicable\n"
            "- **20% of flat roof snow load** where Sf > 30 psf\n\n"
            "Roof **live** load (Item IV) is **not** included in W.\n\n"
            "**Reference:** ASCE 7-22 \u00a712.7.2"
        ),
        "image_path": None,
        "reference": "ASCE 7-22 \u00a712.7.2",
    },
    {
        "topic": "foundations",
        "subtopic": "bearing capacity",
        "difficulty": "hard",
        "stem": (
            "A **5 ft \u00d7 5 ft** square spread footing is **2 ft thick** and its base sits "
            "**4 ft below final grade**. The footing supports a column with a service "
            "(unfactored) load of **P = 65 kips**.\n\n"
            "Given:\n"
            "- Soil unit weight \u03b3 = 110 pcf\n"
            "- Concrete unit weight \u03b3\u209c = 150 pcf\n"
            "- Allowable gross bearing pressure q\u2090 = 3,000 psf\n\n"
            "What is the **gross bearing pressure** at the footing base, "
            "and does it satisfy q\u2090?\n\n"
            "*(See diagram for footing geometry)*"
        ),
        "option_a": "q = 2,600 psf \u2014 OK",
        "option_b": "q = 2,900 psf \u2014 OK",
        "option_c": "q = 3,120 psf \u2014 NG",
        "option_d": "q = 3,520 psf \u2014 NG",
        "correct_ans": "C",
        "explanation": (
            "The gross bearing pressure includes **all downward loads** at the footing base: "
            "column load, footing self-weight, and the weight of soil sitting on top of the footing.\n\n"
            "**Step 1 \u2014 Footing area**\n\n"
            "A = 5 \u00d7 5 = **25 ft\u00b2**\n\n"
            "**Step 2 \u2014 Footing self-weight**\n\n"
            "W\u1da0 = \u03b3\u209c \u00d7 t \u00d7 A = 0.150 \u00d7 2 \u00d7 25 = **7.5 kips**\n\n"
            "**Step 3 \u2014 Weight of soil above footing**\n\n"
            "Depth of soil above footing top = D\u1da0 \u2212 t = 4 \u2212 2 = 2 ft\n\n"
            "W\u209b\u2092\u1d35\u2097 = \u03b3 \u00d7 2 ft \u00d7 A = 0.110 \u00d7 2 \u00d7 25 = **5.5 kips**\n\n"
            "**Step 4 \u2014 Total service load at footing base**\n\n"
            "Q = P + W\u1da0 + W\u209b\u2092\u1d35\u2097 = 65 + 7.5 + 5.5 = **78 kips**\n\n"
            "**Step 5 \u2014 Gross bearing pressure**\n\n"
            "q = Q / A = 78,000 lb / 25 ft\u00b2 = **3,120 psf**\n\n"
            "**3,120 psf > 3,000 psf \u2192 NG** \u2014 the footing is undersized.\n\n"
            "> **Common mistake \u2192 Option B:** Students who include the footing weight but "
            "forget the 2 ft of soil above the footing get (65 + 7.5) \u00d7 1,000 / 25 = "
            "2,900 psf and incorrectly conclude the footing is adequate.\n\n"
            "**Reference:** IBC 2021 \u00a71806.2"
        ),
        "image_path": "footing_diagram_1.png",
        "reference": "IBC 2021 \u00a71806",
    },
    {
        "topic": "columns",
        "subtopic": "effective length",
        "difficulty": "medium",
        "stem": (
            "A steel column in a **braced frame** has a height of **14 ft**. "
            "The base is **pinned** and the top is **fixed**. "
            "Referring to AISC Table C-A-7.2, what is the **recommended design value** "
            "of the effective length factor K and the resulting KL?\n\n"
            "*(See diagram for boundary conditions)*"
        ),
        "option_a": "K = 1.0, KL = 14.0 ft",
        "option_b": "K = 0.80, KL = 11.2 ft",
        "option_c": "K = 0.70, KL = 9.8 ft",
        "option_d": "K = 0.65, KL = 9.1 ft",
        "correct_ans": "B",
        "explanation": (
            "For a braced-frame column **pinned at base, fixed at top** (Case d in AISC Table C-A-7.2):\n\n"
            "- Theoretical K = 0.70\n"
            "- **Recommended design K = 0.80** (accounts for imperfect fixity in real structures)\n\n"
            "KL = 0.80 \u00d7 14 = **11.2 ft**\n\n"
            "Note: K < 1.0 only applies in **braced** frames. Unbraced frames always have K \u2265 1.0.\n\n"
            "**Reference:** AISC 360-22 Commentary Table C-A-7.2"
        ),
        "image_path": "column_kfactor_1.png",
        "reference": "AISC 360-22 Commentary Table C-A-7.2",
    },
]


def seed():
    from app.database import Base
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        # Seed default admin user
        if not db.query(User).filter(User.email == DEFAULT_USER["email"]).first():
            db.add(User(
                email=DEFAULT_USER["email"],
                username=DEFAULT_USER["username"],
                hashed_pw=hash_password(DEFAULT_USER["password"]),
            ))
            db.commit()
            print(f"Created default user: {DEFAULT_USER['email']} / {DEFAULT_USER['password']}")

        # Seed questions
        existing = db.query(Question).count()
        if existing > 0:
            print(f"Database already has {existing} questions. Skipping seed.")
            return

        for data in SEED_QUESTIONS:
            db.add(Question(**data))
        db.commit()
        print(f"Seeded {len(SEED_QUESTIONS)} questions successfully.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
