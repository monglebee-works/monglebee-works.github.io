"""놀이터 장난감 픽셀 아이콘(/img/px/play-<장난감>.svg)을 글자 격자에서 만든다.  사용: python3 _build/play_icons.py
그림을 고치려면 아래 격자의 글자만 바꾸고 다시 돌린다. 글자 하나 = 한 칸, . = 빈칸. 색은 assets/site.css 팔레트.
"""
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
COLOR = {"K": "#131A35", "N": "#22305C", "H": "#E6BD55", "P": "#E290A6", "M": "#63B0AA",
         "S": "#A9D0DE", "T": "#CDD5DC", "C": "#F8F0DA"}

ICONS = {
    "useless": """
................
......KKKK......
....KKPPPPKK....
...KPPCCPPPPK...
...KPCPPPPPPK...
...KPPPPPPPPK...
...KKPPPPPPKK...
...KHKKKKKKHK...
..KHHHHHHHHHHK..
..KHHHHHHHHHHK..
..KKKKKKKKKKKK..
................
..C..........C..
.....C....C.....
................
................""",
    "hold": """
...........KKK..
............K...
...........KKK..
..KKKKKKK.......
..KTTTTTK...KK..
..KTSSSTK....K..
..KTSSSTK...KK..
..KTSSSTK.......
..KTSSSTK.......
..KTSSSTK.......
..KTSSSTK.......
..KTTTTTK.......
..KTTKTTK.......
..KKKKKKK.......
................
................""",
    "praise": """
................
..KKKKKKKKKKKK..
..KSSSSSSSSSSK..
..KSPPSSPPSSSK..
..KSPPPPPPSSSK..
..KSSPPPPSSSSK..
..KSSSPPSSSSSK..
..KSSSSSSSSSSK..
..KKKKKKKKKKKK..
..KTTTTTTTTHTK..
..KTTTTTTTTTTK..
..KTKKKKKKKTTK..
..KTKCCCCCKTTK..
..KTKKKKKKKTTK..
..KKKKKKKKKKKK..
................""",
    "words": """
................
.KKKKKKKKKKKKK..
.KCCCCCCCCCCCK..
.KCHHCCMMCPPCK..
.KCHHCCMMCPPCK..
.KCCCCCCCCCCCK..
.KCSSSSCCHHHCK..
.KCCCCCCCCCCCK..
.KKKKKCCKKKKKK..
.....KCK........
.....KK.........
................
..........KKKK..
..........KMMK..
..........KMMK..
..........KKKK..""",
    "once": """
................
...K......K.....
..KKKKKKKKKKKK..
..KPPPPPPPPPPK..
..KKKKKKKKKKKK..
..KCCCCCCCCCCK..
..KCCCCKKCCCCK..
..KCCCKKKCCCCK..
..KCCCCKKCCCCK..
..KCCCCKKCCCCK..
..KCCCCKKCCCCK..
..KCCCKKKKCCCK..
..KCCCCCCCCCCK..
..KKKKKKKKKKKK..
................
................""",
    "thumb": """
................
.......KK.......
......KHHK......
......KHHK......
.....KHHHK......
....KHHHHKKKKK..
.KKKKHHHHHHHHK..
.KSSKHHHHHKKKK..
.KSSKHHHHHHHHK..
.KSSKHHHHHKKKK..
.KSSKHHHHHHHHK..
.KSSKHHHHHKKK...
.KKKKHHHHHHHK...
....KKKKKKKK....
................
................""",
    "coin": """
................
.....KKKKKK.....
...KKHHHHHHKK...
..KHHCHHHHHHHK..
..KHCHHKKHHHHK..
.KHHHHKHHKHHHHK.
.KHHHHKHHHHHHHK.
.KHHHHKHHHHHHHK.
.KHHHHKHHKHHHHK.
.KHHHHHKKHHHHHK.
..KHHHHHHHHHHK..
..KHHHHHHHHHHK..
...KKHHHHHHKK...
.....KKKKKK.....
................
................""",
    "backward-clock": """
................
.....KKKKKK.....
...KKHHHHHHKK...
..KHHHHHHHHHHK..
..KHHHHHCHHHHK..
.KHHHHHHCHHHHHK.
.KHHHHHHCHHHHHK.
.KHHCCCCCHHHHHK.
.KHHHHHHHHHHHHK.
.KHHHHHHHHHHHHK.
..KHHHHHHHHHHK..
..KHHHHHHHHHHK..
...KKHHHHHHKK...
.....KKKKKK.....
................
................""",
}


def svg(grid):
    rows = grid.strip("\n").split("\n")
    out = []
    for y, row in enumerate(rows):
        x = 0
        while x < len(row):
            c = row[x]
            n = 1
            while x + n < len(row) and row[x + n] == c:
                n += 1
            if c != ".":
                out.append(f'<rect x="{x}" y="{y}" width="{n}" height="1" fill="{COLOR[c]}"/>')
            x += n
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">'
            + "".join(out) + "</svg>\n")


if __name__ == "__main__":
    for name, grid in ICONS.items():
        rows = grid.strip("\n").split("\n")
        assert len(rows) == 16 and all(len(r) == 16 for r in rows), name  # 16×16 격자인지 확인
        (ROOT / "img" / "px" / f"play-{name}.svg").write_text(svg(grid), encoding="utf-8")
    print(f"아이콘 {len(ICONS)}개 만듦: img/px/play-*.svg")
