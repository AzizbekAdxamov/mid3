# Data Insights App

Chat bilan maʼlumotlar tahlili va aqlli diagrammalar uchun to‘liq stack namunasi.

## Texnologiyalar
- Backend: Node.js, Express, TypeScript, Prisma, PostgreSQL, Groq SDK
- Frontend: Next.js 14 (App Router), React, Tailwind CSS, Recharts
- Seed: Prisma + @faker-js/faker bilan katta hajmli maʼlumotlar

## Backend o‘rnatish
```bash
cd backend
npm install
cp .env.example .env # DATABASE_URL va GROQ_API_KEY ni to‘ldiring
npx prisma migrate dev
npx prisma db seed
npm run dev
```

## Frontend o‘rnatish
```bash
cd frontend
npm install
npm run dev
```

## Ishlatish bo‘yicha misollar (barchasi o‘zbek tilida)
- "statistikani ko‘rsat"
- "oxirgi 2 haftadagi buyurtmalar"
- "top 10 ta xaridor"
- "category sales"
- "monthly trend"

Jarayon:
1. Agent dastlab matnli javob va jadvalni qaytaradi.
2. So‘ng "Diagramma ko‘rsatib beraymi? 'yes' yoki 'no' deb yozing." degan savol beradi.
3. Foydalanuvchi "yes" desa, diagramma ko‘rsatiladi; "no" desa, faqat jadval qoladi.

## Struktura
- `prisma/` — schema va seed
- `backend/` — Express + Prisma + Groq agent
- `frontend/` — Next.js chat UI, jadval va diagrammalar
