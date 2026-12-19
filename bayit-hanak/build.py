#!/usr/bin/env python3
"""Put a new version of the game in this folder: python3 bayit-hanak/build.py <game.html>
Builds world.bin (the finished shapes, so the game opens fast) with bake.py and adds the home-screen tags. Commit and push main to update the site."""
import pathlib, subprocess, sys
HEAD = """<meta name="theme-color" content="#4a3260">
<link rel="manifest" href="manifest.json">
<link rel="icon" type="image/png" href="icon-192.png">
<link rel="apple-touch-icon" href="icon-192.png">
<meta name="apple-mobile-web-app-title" content="הבית הענק">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
"""
here = pathlib.Path(__file__).resolve().parent
subprocess.run([sys.executable, str(here / "bake.py"), sys.argv[1], str(here)], check=True)
s = (here / "index.html").read_text(encoding="utf-8")
i = s.index("<style>")
(here / "index.html").write_text(s[:i] + HEAD + s[i:], encoding="utf-8")
