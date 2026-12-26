# ניאון ביי (Neon Bay)

משחק עולם פתוח תלת־ממדי בדפדפן: עיר חוף עם רכבים, בניינים שנכנסים אליהם, קניון, בית על הים, אופנועי ים וסירת מנוע.

- לשחק: https://arielshary100-sys.github.io/City-game/neon-bay/
- להריץ במחשב: `python3 -m http.server` בתוך התיקייה, ואז לפתוח את http://localhost:8000 (פתיחה ישירה של הקובץ לא תעבוד, כי המשחק טוען קבצים).

## מבנה

- `index.html` כפתורים ומסך פתיחה, `game.js` לוגיקה, מצלמה ומשימות
- `city.js` העיר, `shops.js` + `inside.js` + `furniture.js` פנים הבניינים
- `mall.js` הקניון, `beach.js` בית הגולשת, הבקתה והסירות
- `models.js` + `ppl/` אנשים, `cars.js` + `car/` רכבים, `photo.js` + `tex.js` + `t/` מרקמים

## קרדיטים

- [three.js](https://threejs.org) r170, רישיון MIT (`lib/`)
- התמונות נוצרו ב־Gemini
