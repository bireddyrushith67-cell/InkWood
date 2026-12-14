#!/usr/bin/env python3
"""Builds the bundled sample library for Inkwood."""
import json
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "resources/seed/library.json"

UPDATED = 1765660800000  # 2026-12-13
CREATED = 1764115200000  # 2026-11-25


def entity(eid, etype, name, summary, description, tags, fields, n):
    return {
        "id": eid,
        "type": etype,
        "name": name,
        "summary": summary,
        "description": description.strip(),
        "tags": tags,
        "avatar": None,
        "fields": fields,
        "createdAt": CREATED + n * 60000,
        "updatedAt": UPDATED - n * 120000,
    }


entities = [
    entity(
        "elara", "character", "Elara Veyne",
        "A cartographer's apprentice who can draw roads that do not exist yet.",
        """Elara has spent nineteen years at the edge of other people's maps. She mixes ink better than she mixes at parties, and she has a bad habit of asking exactly the question everyone has agreed not to answer.

When the Starcompass wakes in her hands, Elara begins to suspect that the blank places on her mother's old charts are not empty at all. They are waiting.""",
        ["protagonist", "cartographer", "lantern guild"],
        {
            "role": "Cartographer's Apprentice",
            "age": "19",
            "pronouns": "she / her",
            "appearance": "Ink-stained cuffs, storm-grey eyes, a red scarf she never washes.",
            "personality": "Curious to a fault, stubborn in quiet ways, kinder than she lets on.",
            "motivation": "To finish the one map her father left incomplete.",
        }, 1,
    ),
    entity(
        "torin", "character", "Torin Veyne",
        "Elara's father. Archivist of the Lantern Guild, presumed lost on the Long Survey.",
        """Torin taught Elara that a coastline is only a rumour the sea agrees to repeat. Ten years ago he sailed south with the Guild's oldest survey and did not come back.

Maris keeps his coat on the hook by the door. Fen keeps his sextant under the bed. No one keeps his questions.""",
        ["family", "archivist", "lost"],
        {
            "role": "Archivist of the Lantern Guild",
            "age": "46",
            "pronouns": "he / him",
            "appearance": "Tall, salt-grey hair, a mapmaker's squint.",
            "personality": "Patient, distracted, incapable of leaving a blank corner blank.",
            "motivation": "To chart the roads beneath the Shattered Sea.",
        }, 2,
    ),
    entity(
        "maris", "character", "Maris Veyne",
        "Elara's mother. Keeper of the glass orchard in the Glasswood.",
        """Maris can grow a cutting from a tree that died a century ago. She does not believe in fate, but she does believe in soil, weather, and the stories you tell a plant while it takes root.

She recognised the Starcompass the moment Elara unwrapped it. She has not yet said so.""",
        ["family", "botanist", "glasswood"],
        {
            "role": "Keeper of the Glasswood Orchard",
            "age": "44",
            "pronouns": "she / her",
            "appearance": "Sun-lined, sure-handed, always a little moss under her nails.",
            "personality": "Warm, exacting, allergic to sentiment in front of witnesses.",
            "motivation": "To keep the Glasswood—and her children—alive.",
        }, 3,
    ),
    entity(
        "fen", "character", "Fen Veyne",
        "Elara's younger brother. A fourteen-year-old tinkerer with a talent for locks.",
        """Fen takes things apart to find out what they are for. This has cost the family three kettles, a clock, and most of their patience.

He has decided he is coming on the journey. He has also decided not to mention this yet.""",
        ["family", "tinkerer"],
        {
            "role": "Apprentice Tinkerer",
            "age": "14",
            "pronouns": "he / him",
            "appearance": "Freckles, bandaged fingers, pockets full of screws.",
            "personality": "Restless, funny, braver than he looks.",
            "motivation": "To build something that matters before he is grown.",
        }, 4,
    ),
    entity(
        "aldous", "character", "Aldous Veyne",
        "The Veyne patriarch. A retired admiral with a lantern-lit house and a long memory.",
        """Aldous keeps the family accounts in a ledger bound in sailcloth. He has not forgiven the sea for taking his son, and he has not forgiven himself for letting Torin go.

He would call the family a compass. Everyone else would call it a storm with dinner.""",
        ["family", "admiral", "house veyne"],
        {
            "role": "Retired Admiral of the Lantern Fleet",
            "age": "72",
            "pronouns": "he / him",
            "appearance": "White beard, brass-buttoned coat, hands like harbour rope.",
            "personality": "Proud, gruff, secretly superstitious.",
            "motivation": "To leave House Veyne standing when he is gone.",
        }, 5,
    ),
    entity(
        "seraphine", "character", "Seraphine Veyne",
        "Aldous's wife. An astronomer who taught Elara to read the stars as a second alphabet.",
        """Seraphine remembers the sky before the ash-fall. On clear nights she sets two cups of tea on the observatory step—one for herself, one for whoever needs to be quiet beside her.

She gave Elara her first notebook. She has never asked for it back.""",
        ["family", "astronomer"],
        {
            "role": "Astronomer Emerita",
            "age": "70",
            "pronouns": "she / her",
            "appearance": "Silver braids, star-chart shawls, a laugh like a struck bell.",
            "personality": "Gentle, wickedly observant, quietly certain.",
            "motivation": "To see the winter constellations named again.",
        }, 6,
    ),
    entity(
        "maelis", "character", "Maelis Ashgrove",
        "Torin's sister and an envoy to the Ashen Court. She keeps two sets of truths.",
        """Maelis was the first of the Veynes to cross the Cinderwaste and come back. The Court calls her the Salt-Spun. The Guild calls her a complication.

She calls herself a woman trying to keep her family out of a war it has already joined.""",
        ["family", "envoy", "ashgrove", "ashen court"],
        {
            "role": "Envoy to the Ashen Court",
            "age": "43",
            "pronouns": "she / her",
            "appearance": "Ash silk, a glass pin at her throat, eyes that give nothing away.",
            "personality": "Composed, strategic, a dangerous person to underestimate.",
            "motivation": "To broker a peace no one has admitted wanting.",
        }, 7,
    ),
    entity(
        "corvin", "character", "Corvin Ashgrove",
        "Maelis's husband. A salt merchant with a smile that closes three deals at once.",
        """Corvin has a ship, a warehouse, and several opinions about who should own the harbour. He married into the Veyne temper and learned to navigate it the way he navigates a squall: tack early, talk little, bring gifts.

He is the reason the family still eats in the same room at midwinter.""",
        ["family", "merchant", "ashgrove"],
        {
            "role": "Salt Merchant",
            "age": "47",
            "pronouns": "he / him",
            "appearance": "Broad, sun-browned, always one ring too many.",
            "personality": "Genial, calculating, generous when it suits him.",
            "motivation": "To turn a modest fortune into an unassailable one.",
        }, 8,
    ),
    entity(
        "rowan", "character", "Rowan Ashgrove",
        "Elara's cousin. A Glasswood ranger with a quiet fondness for impossible things.",
        """Rowan knows every deer path in the Glasswood and refuses to admit it. He carries a hunter's bow he rarely strings and a book of poetry he pretends is a hunting manual.

When Elara needs someone who can walk into the dark without needing a map, she asks Rowan.""",
        ["family", "ranger", "glasswood"],
        {
            "role": "Glasswood Ranger",
            "age": "22",
            "pronouns": "he / him",
            "appearance": "Tall, wind-burned, sap on his boots.",
            "personality": "Easygoing, watchful, steadier than he believes.",
            "motivation": "To protect the places maps cannot describe.",
        }, 9,
    ),
    entity(
        "kaelen", "character", "Kaelen Draek",
        "A rival scholar of the Ashen Court, carrying a crown that hears broken promises.",
        """Kaelen arrived at Saltmere with a black lacquer case, a letter of passage, and no intention of telling the truth about either.

He and Elara disagree about almost everything, beginning with whether a map should record the world as it is or as it should have been.""",
        ["rival", "scholar", "ashen court"],
        {
            "role": "Court Scholar",
            "age": "24",
            "pronouns": "he / him",
            "appearance": "Sable coat, ink-black nails, an earring shaped like a falling star.",
            "personality": "Sharp, elegant, more frightened than he looks.",
            "motivation": "To return the Hollow Crown to the place it fell.",
        }, 10,
    ),
    entity(
        "orla", "character", "Orla Thane",
        "High Cartographer of the Lantern Guild. Elara's mentor and the keeper of the Long Survey.",
        """Orla maps the world by walking it. She has cross-country boots, a surveyor's eye, and a temper that arrives precisely on time.

She has been waiting ten years for someone to ask the right question about Torin's last map. She had hoped it would not be Elara.""",
        ["mentor", "cartographer", "lantern guild"],
        {
            "role": "High Cartographer",
            "age": "61",
            "pronouns": "she / her",
            "appearance": "Cropped white hair, ink-stained fingers, a coat with forty pockets.",
            "personality": "Blunt, tireless, protective beneath the bluster.",
            "motivation": "To finish the Long Survey before her knees give out.",
        }, 11,
    ),
    entity(
        "emberfall", "location", "Emberfall Citadel",
        "The cliffside capital of the Emberfall Range, lit by ten thousand lanterns.",
        """Emberfall was built upward because there was no room to build out. Its streets switchback along the cliffs, connected by stair-lifts and rope bridges. At dusk the Lantern Spire lights first, then the windows answer one by one.

The Veyne house sits near the Hollow Gate, where the old road leaves the city and does not come back.""",
        ["capital", "mountains", "lantern guild"],
        {
            "region": "The Emberfall Range",
            "climate": "Thin air, long winters, sudden clear light",
            "danger": "Steep switchbacks and older grudges",
            "sights": "The Lantern Spire, the Hollow Gate, the winter market",
        }, 12,
    ),
    entity(
        "glasswood", "location", "The Glasswood",
        "A forest of translucent trees that remembers what it has witnessed.",
        """The trees of the Glasswood are not quite trees. Their sap runs clear, their leaves ring in the wind, and on certain evenings you can see old light moving inside the trunks.

The orchard at its heart belongs to the Veynes by an agreement nobody wrote down. The glass stags guard it anyway.""",
        ["forest", "glass", "veynes"],
        {
            "region": "The Western Weald",
            "climate": "Mild, misty, prone to glass storms",
            "danger": "Paths that rearrange after rain",
            "sights": "The Orchard of Echoes, the Chime Bridge",
        }, 13,
    ),
    entity(
        "highreach", "location", "Highreach Observatory",
        "A brass-and-stone observatory cut into the highest pass of the north.",
        """Highreach is less a building than a promise the mountain agreed to keep. Its great lens tilts toward the sea; its lower floors are a warren of map rooms, guest cells, and a kitchen that is always warm.

From the gallery, the world looks like a map that has not finished being drawn.""",
        ["observatory", "mountains", "lantern guild"],
        {
            "region": "The Highreach Peaks",
            "climate": "Ice, clear nights, thin bright air",
            "danger": "Falling ice and long silences",
            "sights": "The Great Lens, the Star Well, the map library",
        }, 14,
    ),
    entity(
        "saltmere", "location", "Saltmere Harbor",
        "A salt-eaten port of stilt houses, where the tide keeps its own secrets.",
        """Saltmere trades in salt, glass, and rumours. Its streets are planks, its roofs are tarred canvas, and its oldest bell hangs under nine feet of water in the bay that tried to swallow it.

Everyone in Saltmere has a story about the drowned bell ringing. No one agrees on what it means.""",
        ["harbor", "trade", "salt"],
        {
            "region": "Saltmire Bay",
            "climate": "Briny wind, sudden squalls, bright fog",
            "danger": "Tides that lie and stairs that move",
            "sights": "The Lantern Pier, the drowned bell, the night market",
        }, 15,
    ),
    entity(
        "cinderwaste", "location", "The Cinderwaste",
        "An ashen plain where a fallen star burned a hole in the map.",
        """Nothing grows in the Cinderwaste except glass. The ash is warm a hand's depth down, even in winter, and at night the ground ticks as it cools.

The Ashen Court built its halls around the crater. They say the crater is a door. They say it only opens outward.""",
        ["waste", "ash", "ashen court"],
        {
            "region": "The Southeast Marches",
            "climate": "Dry lightning, ashfall, hot ground",
            "danger": "Glass shards, false roads, the Court's hospitality",
            "sights": "The Fallen Star, the black roads, the Court of Ash",
        }, 16,
    ),
    entity(
        "lantern", "faction", "The Lantern Guild",
        "Cartographers, archivists, and keepers of the world's most honest maps.",
        """The Guild began as a handful of surveyors who agreed that a road is a promise. Its members walk every line they draw. Its archives in Emberfall hold the only complete survey of the Shattered Coast.

The Guild is old, respected, and quietly afraid of what the Long Survey will show.""",
        ["guild", "cartographers", "archives"],
        {
            "leader": "Orla Thane, High Cartographer",
            "base": "Emberfall Citadel",
            "ethos": "Never draw a road you have not walked.",
            "rivals": "The Ashen Court",
        }, 17,
    ),
    entity(
        "veyne", "faction", "House Veyne",
        "An old family of navigators, lantern-keepers, and stubborn survivors.",
        """House Veyne lit the first lantern on the Emberfall cliff and has never quite forgiven the city for growing around it. The family is wealthy in history and poor in ships.

Aldous holds the house together. Maelis holds it to the wider world. Elara, though she does not know it yet, holds its future.""",
        ["house", "navigators", "veyne"],
        {
            "leader": "Aldous Veyne",
            "base": "Emberfall Citadel",
            "ethos": "Hold the line. Keep the light.",
            "allies": "The Lantern Guild",
        }, 18,
    ),
    entity(
        "ashen", "faction", "The Ashen Court",
        "Exiles who trade in ash-glass, secrets, and promises people wish they had kept.",
        """The Court rose from the ash-fall and learned to make beauty out of what was burned. Its nobles wear glass that holds the last light of ruined cities. Its envoys remember every word you owe them.

They are patient. They have had forty years to practise.""",
        ["court", "exiles", "ash glass"],
        {
            "leader": "The Veiled Regent",
            "base": "The Cinderwaste",
            "ethos": "What the stars burned, we keep.",
            "rivals": "The Lantern Guild",
        }, 19,
    ),
    entity(
        "emberwings", "creature", "Emberwings",
        "Great coal-feathered birds that nest above Emberfall and remember faces.",
        """Emberwings are the size of a small horse and twice as proud. Their feathers shimmer with heat, and their calls sound like a struck anvil. The people of Emberfall leave offerings on the high ledges at midwinter.

A bonded emberwing will follow one person for life. It is not a gentle honour.""",
        ["birds", "embers", "bonded"],
        {
            "habitat": "The high ledges of the Emberfall Range",
            "traits": "Heat-shimmer feathers, long memory, one-person bonds",
            "temperament": "Proud, territorial, loyal to the point of ruin",
        }, 20,
    ),
    entity(
        "glassstags", "creature", "Glass Stags",
        "Translucent deer whose antlers chime with the memory of old light.",
        """No one hunts glass stags. Not because it is forbidden, but because a stag that dies out of season shatters into a sound like a child calling your name.

They follow the orchard's edge at dusk. Maris leaves the gate open for them.""",
        ["deer", "glasswood", "guardians"],
        {
            "habitat": "The Glasswood",
            "traits": "Clear bodies, chiming antlers, hold old light",
            "temperament": "Elusive, gentle, dangerous when startled",
        }, 21,
    ),
    entity(
        "starcompass", "item", "The Starcompass",
        "A brass compass without a needle that points toward places that want to be found.",
        """The Starcompass is older than the Guild and twice as secretive. Instead of north it finds wanting: the lost road, the buried door, the person who has been waiting. It grows warm before it answers and burns if it is lied to twice.

Seraphine's grandfather carried it on the first Long Survey. Torin carried it on the last. Now it has chosen Elara.""",
        ["artifact", "navigation", "veynes"],
        {
            "origin": "Forged from the first star-metal found on the coast",
            "powers": "Finds unmapped places; refuses lies; burns when misused",
            "keeper": "Elara Veyne",
        }, 22,
    ),
    entity(
        "hollowcrown", "item", "The Hollow Crown",
        "A circlet of black ash-glass that lets its wearer hear promises people have broken.",
        """The Crown was made from the first fallen star and has been borrowed, stolen, and sworn over ever since. It makes a ruler very good at knowing who will betray them, and very bad at being trusted.

Kaelen wears it in a lacquer box. He has not yet been brave enough to put it on.""",
        ["artifact", "ash glass", "court"],
        {
            "origin": "Cut from the Fallen Star in the Cinderwaste",
            "powers": "Hears broken oaths; reveals a lie by its weight",
            "keeper": "Kaelen Draek",
        }, 23,
    ),
    entity(
        "longthaw", "lore", "The Long Thaw",
        "The century the ice seas opened, drowning the old roads and the maps that remembered them.",
        """Before the Long Thaw, the coast was a single road from Saltmere to the southern isles. When the ice broke, the road went under, and with it the guildhalls, the bell towers, and the names of half the world.

Every map of the Shattered Coast begins with an apology to the places that were lost.""",
        ["history", "seas", "old roads"],
        {
            "era": "Three centuries before the Lantern Guild",
            "source": "The Salt Codex, first folio",
        }, 24,
    ),
    entity(
        "oath", "lore", "The Cartographer's Oath",
        "The vow spoken by every Lantern Guild surveyor before they draw their first line.",
        """*I will not draw a road I have not walked. I will not name a place I have not listened to. I will mark what I know and leave blank what I do not, so that the blank may be forgiven.*

The oath is short enough to remember and long enough to ruin a life. Torin added a line the Guild never approved: *I will come back to finish the map.*""",
        ["guild", "oath", "tradition"],
        {
            "era": "Since the founding of the Lantern Guild",
            "source": "Spoken over a blank sheet",
        }, 25,
    ),
    entity(
        "fallingstars", "event", "The Night of Falling Stars",
        "The night the sky broke over the southeast and left the Cinderwaste behind.",
        """Forty years ago, a rain of stars fell on the southeast plain. The ash buried three villages and the old survey road. When the smoke cleared, the Ashen Court had already begun to build.

The Guild burned its southeastern maps the same week. Officially, they were out of date.""",
        ["history", "ash", "disaster"],
        {
            "date": "13 Emberfall, forty years past",
            "outcome": "The Cinderwaste was made; the Ashen Court rose.",
            "participants": "The Lantern Guild, the first exiles, the old coastal towns",
        }, 26,
    ),
    entity(
        "lanternfair", "event", "The Lantern Fair",
        "A week of trade, stories, and old grudges held every autumn at Emberfall.",
        """For one week a year the switchbacks of Emberfall fill with merchants, cartographers, and people who have not seen one another since the last fair. Lanterns are lit at dusk and kept burning until the stories run out.

It is the only time the Guild opens its archives to outsiders, and the only time House Veyne opens all its doors.""",
        ["festival", "emberfall", "tradition"],
        {
            "date": "Each autumn equinox",
            "outcome": "Old alliances are renewed, and a few new ones made.",
            "participants": "The Lantern Guild, House Veyne, anyone with a story",
        }, 27,
    ),
]

relations = [
    # Parentage
    ("aldous", "torin", "parent"), ("seraphine", "torin", "parent"),
    ("aldous", "maelis", "parent"), ("seraphine", "maelis", "parent"),
    ("torin", "elara", "parent"), ("maris", "elara", "parent"),
    ("torin", "fen", "parent"), ("maris", "fen", "parent"),
    ("maelis", "rowan", "parent"), ("corvin", "rowan", "parent"),
    # Partnership
    ("aldous", "seraphine", "spouse"), ("torin", "maris", "spouse"),
    ("maelis", "corvin", "spouse"),
    # Siblings
    ("torin", "maelis", "sibling"), ("elara", "fen", "sibling"),
    # Bonds of teaching and friendship
    ("orla", "elara", "mentor"), ("orla", "kaelen", "mentor"),
    ("elara", "rowan", "ally"), ("kaelen", "elara", "rival"),
    # Belonging
    ("torin", "lantern", "member"), ("elara", "lantern", "member"),
    ("orla", "lantern", "member"), ("fen", "lantern", "member"),
    ("aldous", "veyne", "member"), ("maris", "veyne", "member"),
    ("maelis", "ashen", "member"), ("kaelen", "ashen", "member"),
    ("lantern", "ashen", "enemy"), ("veyne", "lantern", "ally"),
    # Places
    ("lantern", "emberfall", "located"), ("veyne", "emberfall", "located"),
    ("ashen", "cinderwaste", "located"), ("orla", "highreach", "located"),
    ("maris", "glasswood", "located"), ("rowan", "glasswood", "located"),
    ("emberwings", "emberfall", "located"), ("glassstags", "glasswood", "located"),
    ("kaelen", "saltmere", "located"),
    # Bonds
    ("elara", "starcompass", "bond"), ("kaelen", "hollowcrown", "bond"),
    # Lore threads
    ("fallingstars", "cinderwaste", "custom", "scarred"),
    ("longthaw", "saltmere", "custom", "drowned the old city"),
    ("oath", "lantern", "custom", "guides"),
    ("emberwings", "elara", "custom", "watch over"),
]

rel_objs = []
for i, r in enumerate(relations, 1):
    obj = {
        "id": f"r{i}",
        "from": r[0],
        "to": r[1],
        "kind": r[2],
    }
    if len(r) > 3:
        obj["label"] = r[3]
    rel_objs.append(obj)

ch1 = """The wind off the Emberfall Range always smelled of cold iron and warm bread. Elara Veyne had learned to read it the way other people read the morning sky—by the taste of it, the weight. Today it promised snow by noon and, somewhere beneath the snow, trouble.

Highreach Observatory stood where the world ran out of road. Its great brass lens leaned into the valley like a listening ear, and from the gallery where Elara worked, the Shattered Sea was only a rumour of light at the edge of everything.

She had been copying the same coastline for three days. It was an old survey, older than her father, and it disagreed with her.

*The bay is wrong,* she thought, not for the first time. *The bay has moved.*

---

The Starcompass lay in its velvet cradle, a disc of tarnished brass no wider than a teacup. It had no needle. It had no markings except a ring of tiny, unfamiliar stars, and a scratch near the rim that looked like a signature.

Orla Thane set it on the map without ceremony.

"Tell me what you see," the High Cartographer said.

"I see a compass that doesn't work."

"That is because you are looking at it like a sailor." Orla tapped the blank space south of Saltmere. "Look at it like a cartographer. What is missing?"

The brass grew warm under Elara's thumb. On the vellum, a line appeared—thin as a hair, dark as a decision—running from Saltmere Harbor into the empty sea.

The old woman went very still.

"Where does it go?" Elara asked.

"That," Orla said, "is the question your father died asking."

---

By evening the snow had come. Elara was alone in the west gallery when the compass spoke again.

It did not point. It pulled. There was a place southeast of the Cinderwaste where the blank sea should have been, and the compass wanted her to look at it. Wanted, not pointed. She had never known brass to want anything.

Then, faint through the stone, a bell began to toll.

Highreach had no bell.

Somewhere below, in a harbour twelve leagues away, a bell that had not rung in forty years was calling her name.
"""

ch2 = """Saltmere Harbor smelled of tar, fried fish, and the kind of luck that keeps a plank from rotting. Elara arrived at low tide, when the stilt houses leaned together like old women trading secrets.

Fen was waiting on the pier with a bag over his shoulder and a lockpick behind his ear.

"I'm not going back," he said, before she could speak.

"You're fourteen."

"I'm nearly fifteen, and you're nearly in trouble. Those are practically the same thing."

She should have sent him home. She would remember that later, when the bells were ringing and the ash-glass was warm and nothing could be sent home again.

---

Kaelen Draek found her at the Lantern Pier, where the tide was doing its best to drown the moon.

He had a lacquer case under one arm and the sort of smile that had been practised in front of a mirror. "Elara Veyne," he said. "The Guild's youngest apprentice. I expected someone taller."

"And you're the Court's errand boy," she said. "I expected someone with better boots."

The smile did not move. "I have a passage south. You have a compass. The sea is wide and the autumn is short. Shall we be enemies in comfort, or awkward allies in a leaky boat?"

Behind him, the harbour bell hung beneath nine feet of water, silent and patient.

---

They left at dawn on a salt-crusted sloop called the *Marrow*. Kaelen's case sat between them like a third passenger. When Elara asked what was inside, he said, "A family heirloom," and looked at the horizon as if it had personally offended him.

The compass warmed against her ribs. Fen was asleep in the bow, his pick still behind his ear. The Cinderwaste was a smudge of grey on the southern horizon, and there was a storm coming that had not decided yet what kind of storm it wanted to be.

"Your father drew the first map of the ash roads," Kaelen said at last. "Did you know that?"

The world tipped, very slightly, and then steadied.

"No," Elara said. "But I'm beginning to."
"""

ch3 = """The Glasswood did not welcome visitors. It tolerated them, the way an old cat tolerates weather.

Maris Veyne was waiting at the orchard gate, gloves on, shears in hand, as if her daughter had gone out for bread and come back with a legend.

"You found it," she said.

"You knew it was there."

"I knew the compass was looking for something." Maris cut a dead branch and did not look up. "I hoped it would take longer."

The orchard was full of old light. It moved under the bark of the glass trees, slow and amber, like something remembering a summer. Elara used to think it was a trick of the sap. Now she was not sure anything in the Glasswood was a trick.

---

Rowan met them at the Chime Bridge, bow unstrung, poetry book tucked under his arm.

"Your brother is in the boat," he said.

"Your cousin is a menace," Elara said.

"That too." He looked at Kaelen, at the lacquer case, at the compass in her hand. "You're going to the Cinderwaste."

"Are you going to try to stop me?"

"No." Rowan stepped aside. "I'm going to come with you, and then I'm going to say I told you so. In that order."

The trees chimed above them, a sound like a hundred small bells. For a moment Elara could see her father standing at the far end of the bridge—brown coat, grey hair, one hand raised—and then the light moved, and he was only glass.

"Your father walked this way," Maris said quietly. "He said the wood remembered him. I told him not to trust what a tree remembers."

She pressed something into Elara's hand: the missing corner of Torin's last map. It was warm from her pocket, and it smelled of ink and rain.

"Finish it," her mother said. "Then come back, and tell me what he found."

---

They left the Glasswood at dusk. On the ridge, Elara looked back once. The orchard light was a constellation under the trees, and her mother was a small dark figure at the gate, not waving.

The Starcompass turned in her palm. South, southeast, toward the ash. Fen was already sketching something in his notebook. Kaelen was watching her with a scholar's hunger, and Rowan was quoting poetry at the stars.

Elara Veyne opened her father's map, and for the first time in ten years, the blank spaces looked like answers.
"""

book = {
    "id": "emberwing-chronicles",
    "title": "The Emberwing Chronicles",
    "subtitle": "Book One of the Shattered Coast",
    "author": "Wren Halloway",
    "genre": "Epic Fantasy",
    "cover": 0,
    "goalWords": 5000,
    "createdAt": CREATED,
    "updatedAt": UPDATED,
    "chapters": [
        {
            "id": "ch1",
            "title": "The Cartographer's Apprentice",
            "content": ch1,
            "createdAt": CREATED,
            "updatedAt": UPDATED - 3600000,
        },
        {
            "id": "ch2",
            "title": "A Debt of Salt",
            "content": ch2,
            "createdAt": CREATED + 86400000,
            "updatedAt": UPDATED - 7200000,
        },
        {
            "id": "ch3",
            "title": "The Glasswood Remembers",
            "content": ch3,
            "createdAt": CREATED + 172800000,
            "updatedAt": UPDATED - 10800000,
        },
    ],
    "entities": entities,
    "relations": rel_objs,
    "maps": [
        {
            "id": "shattered-coast",
            "name": "The Shattered Coast",
            "image": "/api/assets/emberwing-map.svg",
            "createdAt": CREATED,
            "updatedAt": UPDATED,
            "pins": [
                {
                    "id": "pin-highreach",
                    "entityId": "highreach",
                    "x": 0.7,
                    "y": 0.24,
                    "label": None,
                    "note": "A lens of ice, trained on the dark.",
                },
                {
                    "id": "pin-emberfall",
                    "entityId": "emberfall",
                    "x": 0.52,
                    "y": 0.36,
                    "label": None,
                    "note": "Ten thousand lanterns; one long memory.",
                },
                {
                    "id": "pin-glasswood",
                    "entityId": "glasswood",
                    "x": 0.33,
                    "y": 0.56,
                    "label": None,
                    "note": "The orchard keeps its own maps.",
                },
                {
                    "id": "pin-saltmere",
                    "entityId": "saltmere",
                    "x": 0.286,
                    "y": 0.77,
                    "label": None,
                    "note": "The drowned bell is still down there.",
                },
                {
                    "id": "pin-cinderwaste",
                    "entityId": "cinderwaste",
                    "x": 0.74,
                    "y": 0.68,
                    "label": None,
                    "note": "The ash is warm a hand's depth down.",
                },
            ],
        }
    ],
    "graphPositions": {},
}

library = {"version": 1, "books": [book]}
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(library, indent=2))
print(f"wrote {OUT} ({OUT.stat().st_size/1024:.1f} KB, {len(entities)} entries, {len(rel_objs)} relations)")
