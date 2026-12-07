# HELI Oʻzbekiston — heliuzbekistan.uz

Statik sayt + GitHub orqali ishlaydigan admin panel. Server ham, baza ham kerak emas.

## Qanday ishlaydi

```
data/*.json  ──►  src/build.mjs  ──►  _site/ (tayyor HTML)  ──►  GitHub Pages
     ▲                                     (GitHub Actions har push’da)
     │
 /admin/  (brauzerda, GitHub token bilan — har “Saqlash” = bitta commit)
```

- **Mahsulotlar, turkumlar, kontaktlar** — `data/products.json`, `data/categories.json`, `data/site.json`.
- **Sahifalar** har bir mahsulot va turkum uchun 3 tilda (uz `/`, ru `/ru/`, en `/en/`) oldindan
  HTML qilib yaratiladi — Google ularni to‘liq o‘qiydi (title, description, hreflang, JSON-LD, sitemap.xml).
- **Admin panel** — `https://www.heliuzbekistan.uz/admin/`. Rasm yuklansa, brauzerning o‘zida
  WebP’ga siqiladi va `assets/uploads/` ga GitHub orqali saqlanadi. Saqlangandan so‘ng
  GitHub Actions saytni 1–2 daqiqada qayta yig‘adi.

## Admin panelga kirish (bir marta sozlash)

1. GitHub → Settings → Developer settings → **Fine-grained tokens** → *Generate new token*
   (<https://github.com/settings/personal-access-tokens/new>).
2. *Repository access*: **Only select repositories → HELI**.
3. *Permissions*: **Contents — Read and write**, **Actions — Read-only**.
4. Tokenni `/admin/` sahifasiga qo‘ying. Token faqat o‘sha brauzerda saqlanadi.

Admin panelda:
- holat: **Omborda bor / Yo‘lda / Buyurtma asosida / Sotuvda yo‘q** (+ ixtiyoriy soni);
- **Saytda ko‘rinsin** — mahsulotni o‘chirmasdan yashirish;
- ⭐ — bosh sahifadagi “Mashhur” ro‘yxati;
- bir nechta mahsulotni belgilab, holatini birdan o‘zgartirish;
- yangi mahsulot qo‘shish, nusxa olish, o‘chirish; rasmlar (drag & drop, Ctrl+V, tartiblash);
- turkumlar, telefon/manzil/ijtimoiy tarmoqlar, saytning tepasidagi e’lon.

### Ombor (pozitsiyalar)

Admin → **Ombor**: omborda turgan har bir aniq texnika alohida qator — model, modifikatsiya,
yuk ko‘tarish (kg), ko‘tarish balandligi (mm), machta, jihozlar (side shift, litiy batareya …),
soni, holati (**Omborda / Yo‘lda + kutilgan sana / Band qilingan**), ixtiyoriy narx, izoh va haqiqiy rasm.
Ma’lumot `data/stock.json` da saqlanadi.

- Saytdagi **“Omborda bor”** sahifasi (`/in-stock/`) va mahsulot sahifasidagi “Omborda mavjud
  konfiguratsiyalar” jadvali shu ro‘yxatdan yig‘iladi; “Narx so‘rash” formaga aniq konfiguratsiya yoziladi.
- Pozitsiyasi bor modelning holati va soni avtomatik hisoblanadi (mahsulotdagi qo‘lda holat e’tiborga olinmaydi).
- “Band qilingan” va 0 donali qatorlar saytda ko‘rinmaydi. Sotilganda “−” ni bosing.

## Lokal ishlatish

```bash
npm run dev        # build + http://localhost:4173
```

Lokal serverda admin panel **demo rejimida** ham ochiladi (GitHub’ga hech narsa yozmaydi).

## GitHub Pages sozlamasi

Settings → Pages → **Source: GitHub Actions**. Domen: `www.heliuzbekistan.uz` (CNAME fayli ham bor).

## Google

- `sitemap.xml` va `robots.txt` avtomatik yaratiladi.
- Google Search Console → Sitemaps → `https://www.heliuzbekistan.uz/sitemap.xml` ni yuboring.
- Eski manzillar (`product.html?id=…`, `catalog-item.html?type=…`, `about.html` …) yangi sahifalarga yo‘naltiriladi.
