# Online Shoe Business Launch Guide (Kaam 1 + Kaam 2)

Yeh complete step-by-step guide aapke online shoes business ko zero se live launch karne ke liye banayi gayi hai — **apni Nike-style website** aur **Amazon / Daraz / Shopify** dono ke liye.

---

## Step 0: Apne Dost ke Sath Deal & Product Data Setup (Sabse Zaroori)
Website ya Amazon par products lagane se pehle apne dost se yeh 4 cheezein clear kar lein:
1. **Permission:** Unki website ki pictures use karne aur unke shoes online resell/dropship karne ki clear ijazat.
2. **Wholesale Price Sheet:** Har shoe ka article code (SKU), wholesale rate, aur available sizes (`39` se `45`).
3. **Stock Update System:** Rozana ya haftay mein 2 bar WhatsApp par stock update taake out-of-stock shoe ka order na aye.
4. **High-Quality Photos:** Har shoe ki kam az kam 3–4 clear pictures (side profile, front, top, aur sole).

---

## KAAM 1: Apni Nike-Style Professional Website Launch Karna

Aapki website `stride-shoes/` folder mein mukammal tayar hai (`index.html`, `styles.css`, `app.js`).

### 1.1 Store ko Apne Brand Name & WhatsApp se Customize Karein
1. Website open karein aur top right mein **Seller Admin Panel** par click karein.
2. **Store Settings** tab par jayein:
   - **Store / Brand Name:** Apna pasandida brand name dalein (maslan `KICKSVAULT`, `STRIDE PK`, etc.).
   - **WhatsApp Number:** Apna number country code ke sath dalein (e.g., `923001234567`).
   - **Hero Headline:** Apni tagline set karein aur **Save Store Settings** click karein.

### 1.2 Apne Dost ke Shoes Upload Karein (2 Tarike)
- **Tarika A (Aik-Aik Shoe):** `Seller Admin -> + Upload Shoe` mein jayein, dost ki shoe photos select karein (ya unki website ka direct image URL paste karein), selling price (apna profit margin add kar ke) dalein, sizes tick karein aur **Publish Shoe to Store** click karein.
- **Tarika B (Bulk CSV Upload):** `marketplace/product-import-template.csv` file ko Excel/Google Sheets mein kholein, apne dost ke saare shoes ki list dalein, save karein, aur `Seller Admin -> Amazon / Shopify CSV -> Import Shoes from CSV` se aik sath upload kar dein.

### 1.3 Website ko Internet par FREE Live Karna
Jab aap apni website ko sab customers ke liye online karna chahein:
1. **Netlify Drop (Sabse Asan — 30 Seconds):**
   - `https://app.netlify.com/drop` kholein.
   - Pura `stride-shoes` folder drag-and-drop kar dein.
   - Aapko foran live link mil jayega (e.g., `yourstore.netlify.app`).
2. **Apna Custom Domain (`.com` ya `.pk`):**
   - Namecheap, GoDaddy, ya PKNIC se domain khareed kar Netlify/Vercel DNS se connect kar lein.
3. **Note for Multi-Device Database:**
   - Abhi jo demo version hai usmein uploaded shoes aapke browser ke IndexedDB mein save hote hain (testing aur CSV export ke liye perfect).
   - Jab aap live customers ko traffic bhejna shuru karein, to hum 10 minute mein **Firebase / Supabase** (ya Shopify) connect kar sakte hain taake jo bhi shoe aap upload karein woh duniya ke har customer ke mobile par foran show ho!

---

## KAAM 2: Amazon / Daraz / Shopify Par Store Banane ka Tariqa

Aapne jo shoes apni website ke Seller Admin mein upload kiye hain, unhe dobara type karne ki zaroorat nahi!
Bas **`Seller Admin -> Amazon / Shopify CSV`** tab kholein aur apni pasand ka CSV download kar lein.

### 2.1 Amazon Seller Central (International Market — USD)
1. **Account Setup:** `sell.amazon.com` par Seller account banayein (Individual plan: $0.99 per sale, ya Professional plan: $39.99/month). Pakistan se Amazon par sell karna officially supported hai (CNIC, bank statement/Payoneer, utility bill chahiye hota hai).
2. **Brand / GTIN Exemption:**
   - Agar aapke dost ke shoes non-branded / local brand hain, to Amazon par **GTIN Exemption** apply karein (free hota hai, barcode khareedne ki zaroorat nahi padti).
   - Agar apna brand banana hai to trademark + **Amazon Brand Registry** karein.
3. **Amazon Photo Rules (Bohot Zaroori):**
   - Main product image ka background **100% Pure White (`#FFFFFF`)** hona chahiye.
   - Minimum resolution **1000 × 1000 pixels** (zoom enable hone ke liye).
   - Photo par koi text, price tag, ya watermark na ho. (Background remove karne ke liye `remove.bg` ya Canva use kar sakte hain.)
4. **Catalog Upload:**
   - Seller Central mein `Catalog -> Add Products via Upload` par jayein aur humari export ki hui **`amazon-catalog.csv`** (ya `marketplace/amazon-seller-template.csv`) use karein.

### 2.2 Daraz Seller Center (Pakistan Market — Tez Sales ke Liye Best)
1. `sellercenter.daraz.pk` par CNIC aur bank account / JazzCash ke sath free account banayein.
2. `Seller Admin -> Export Daraz CSV` se apna sheet download karein aur bulk upload kar dein.
3. Har size (`EU 40`, `41`, `42`, `43`, `44`) ko proper variation mein dalein taake returns kam hon.

### 2.3 Shopify (Alternative Managed Store)
- Agar aap fully hosted e-commerce chahte hain jismein built-in payment gateways aur inventory sync ho, to `shopify.com` par store bana kar humari **Export Shopify CSV** file direct `Products -> Import` mein upload kar dein — 1 minute mein saare shoes live ho jayenge!

---

## Profit Margin Formula (Loss se Bachne ke Liye)
Har shoe ki selling price hamesha is formula se set karein:

```
Selling Price = Dost ka Wholesale Rate + Packaging Box + Delivery/Courier + Ad Cost + Aapka Profit (25%–40%)
```

**Example (Pakistan COD):**
- Dost ka shoe rate: Rs. 5,000
- Courier (TCS/PostEx/Trax) + Box: Rs. 450
- Marketing / Return buffer: Rs. 850
- Aapka Net Profit: Rs. 2,200
- **Website Selling Price:** **Rs. 8,500**
