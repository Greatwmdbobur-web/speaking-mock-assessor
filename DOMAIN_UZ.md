# AIspeak.uz domenini ulash

Bu ilovani `aispeak.uz` manzilida ishga tushirish uchun qadamlar.

## 1. Domenni sotib olish

`.uz` domenlari faqat akkreditatsiyalangan registratorlar orqali sotiladi (ro'yxat: [cctld.uz](https://cctld.uz)). Registrator saytida `aispeak.uz` bo'shligini tekshiring va sotib oling. Odatda pasport ma'lumotlari so'raladi va to'lov yillik bo'ladi.

## 2. Ilovani Vercel'ga joylash

1. [vercel.com](https://vercel.com) da GitHub orqali ro'yxatdan o'ting.
2. "Add New Project" ni bosib, `speaking-mock-assessor` repozitoriyasini tanlang.
3. "Environment Variables" bo'limiga `ANTHROPIC_API_KEY` ni qo'shing (kalitni [console.anthropic.com](https://console.anthropic.com) dan olasiz).
4. "Deploy" ni bosing. Ilova `...vercel.app` manzilida ochiladi.

## 3. Domenni Vercel'ga ulash

1. Vercel'da loyiha, keyin Settings, keyin Domains bo'limiga kiring va `aispeak.uz` hamda `www.aispeak.uz` ni qo'shing.
2. Vercel ko'rsatgan DNS yozuvlarini registrator panelida kiriting. Odatda:
   - `aispeak.uz` uchun `A` yozuvi, Vercel ko'rsatgan IP manzil bilan;
   - `www` uchun `CNAME` yozuvi, Vercel ko'rsatgan manzil bilan.
3. DNS yangilanishi bir necha daqiqadan 48 soatgacha davom etadi. Shundan keyin sayt `https://aispeak.uz` da ochiladi, SSL sertifikatini Vercel o'zi beradi.

## Eslatma

Ilova har bir baholashda Anthropic API'dan foydalanadi va bu pullik. Sayt ommaga ochilsa, xarajatni nazorat qilish uchun Anthropic Console'da oylik limit qo'ying.
