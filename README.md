# داما

لعبة داما (تركية) بالعربي للموبايل: ضد البوت بعشر مستويات، لاعبين على نفس الجهاز، ٢٢ درس تفاعلي، متابعة التدريب، وتحليل أي وضع من صورة لوحتك.

تشتغل بالمتصفح وبدون إنترنت بعد أول فتح. بدون مكتبات خارجية، وبدون إرسال أي بيانات.

## الملفات

| الملف | شغلته |
|---|---|
| `js/rules.js` | القوانين |
| `js/search.js` | محرك البحث |
| `js/levels.js` | المستويات العشرة |
| `js/brain.js`، `js/explain.js` | التحليل وأسباب الحركات |
| `js/lessons-data.js` | الدروس (مولد من `tests/build-lessons.js`) |
| `js/vision.js` | قراءة اللوحة من صورة |
| `sw.js` | العمل بدون إنترنت (مولد من `tests/build-sw.js`) |

## الاختبار

```sh
npm test                          # القوانين والدروس واللمس
node tests/tournament.js 10 14 2  # المستوى 10 ضد 9
python3 -m http.server 8123       # وبعدها:
node tests/e2e.cjs layout         # game two learn time layout offline tools
node tests/vision.test.cjs 60     # دقة قراءة الصور
```

بعد أي تعديل شغل `node tests/build-sw.js` عشان توصل النسخة الجديدة للموبايل.

الخطوط: Readex Pro و Lalezar، برخصة SIL OFL.
