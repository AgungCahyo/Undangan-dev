# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: templates-independence.spec.ts >> Independent Template Architecture & Multi-Viewport Responsiveness >> distinct typography & interactive gallery lightbox work on desktop and mobile tap
- Location: tests/e2e/templates-independence.spec.ts:77:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('dialog', { name: /Photo gallery lightbox/i })
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByRole('dialog', { name: /Photo gallery lightbox/i }) with timeout 5000ms
  - waiting for getByRole('dialog', { name: /Photo gallery lightbox/i })

```

```yaml
- banner:
  - link "Semua Template":
    - /url: /templates
  - paragraph: Coastal Navy
  - link "Pakai":
    - /url: /dashboard?template=coastal-navy
- main:
  - blockquote: Two souls with but a single thought, two hearts that beat as one.
  - paragraph: Dua jiwa yang saling bertaut, melangkah bersama dalam kasih dan restu keluarga.
  - paragraph: John Keats
  - heading "The Couple" [level=2]
  - article:
    - text: Bride 01
    - img "Dina Kartika"
    - heading "Dina Kartika" [level=3]
    - paragraph: Putri dari
    - paragraph: Bp. Agus Kartika & Ibu Linda Susanti
  - article:
    - text: Groom 02
    - img "Kevin Santoso"
    - heading "Kevin Santoso" [level=3]
    - paragraph: Putra dari
    - paragraph: Bp. Daniel Santoso & Ibu Grace Tan
  - paragraph: 10 Juli 2027
  - timer "Hitung mundur menuju hari pernikahan": 197 Hari 11 Jam 14 Menit
  - heading "Jadwal Acara" [level=2]
  - article:
    - text: Sabtu 10 Juli 2027
    - heading "Pemberkatan & Resepsi" [level=3]
    - paragraph: Pemberkatan
    - paragraph: 09:00 WIB
    - paragraph: Resepsi
    - paragraph: 12:00 – 15:00 WIB
    - paragraph: Gedung Serbaguna Taman Anggrek
    - paragraph: Jl. Senopati No. 18, Kebayoran Baru, Jakarta Selatan
    - link "Buka Peta Lokasi":
      - /url: https://maps.google.com/?q=Senopati+Jakarta+Selatan
  - heading "Our Story" [level=2]
  - paragraph: Perjalanan singkat menuju hari bahagia
  - article:
    - text: Chapter 01
    - time: "2022"
    - heading "Pertemuan Pertama" [level=3]
    - paragraph: Berkenalan melalui komunitas fotografi di Yogyakarta.
  - article:
    - text: Chapter 02
    - time: "2026"
    - heading "Pertunangan" [level=3]
    - paragraph: Mengikat janji bersama keluarga besar di Jakarta.
  - heading "Moments" [level=2]
  - 'button "Buka foto 1: Dina & Kevin 1"':
    - img "Dina & Kevin 1"
    - text: Plate 01 Dina & Kevin 1
  - 'button "Buka foto 2: Dina & Kevin 2"':
    - img "Dina & Kevin 2"
    - text: Plate 02 Dina & Kevin 2
  - 'button "Buka foto 3: Dina & Kevin 3"':
    - img "Dina & Kevin 3"
    - text: Plate 03 Dina & Kevin 3
  - heading "RSVP" [level=2]
  - paragraph: Mohon konfirmasi kehadiran sebelum 1 Juli 2027
  - text: Kartu Konfirmasi Kehadiran Nama Lengkap
  - textbox "Nama Lengkap":
    - /placeholder: Nama Lengkap Anda
    - text: Tamu Kehormatan
  - group "Status Kehadiran":
    - text: Status Kehadiran
    - paragraph: Pemberkatan & Resepsi
    - paragraph: Sabtu, 10 Juli 2027
    - radiogroup "Pemberkatan & Resepsi":
      - radio "Hadir"
      - radio "Berhalangan"
  - text: Pesan (Opsional)
  - textbox "Pesan (Opsional)":
    - /placeholder: Pesan singkat untuk mempelai...
  - button "Kirim Konfirmasi"
  - heading "Ucapan & Doa" [level=2]
  - textbox "Nama untuk ucapan":
    - /placeholder: Nama Anda
    - text: Tamu Kehormatan
  - textbox "Ucapan":
    - /placeholder: Tulis ucapan & doa restu...
  - button "Kirim Ucapan" [disabled]
  - text: 0/300
  - paragraph: Belum ada ucapan.
  - heading "Tanda Kasih" [level=2]
  - paragraph: Doa restu Anda merupakan karunia yang sangat berarti bagi kami. Jika berkenan memberikan tanda kasih, dapat melalui rekening berikut.
  - button "Lihat Rekening"
  - paragraph: With love
  - paragraph: Kehadiran serta doa restu Anda merupakan kebahagiaan terbesar bagi kami.
  - text: DK
  - heading "Dina & Kevin" [level=2]
  - paragraph: Keluarga Besar Kartika & Santoso
- contentinfo:
  - paragraph: © 2026 Dina & Kevin
  - paragraph: Presented with KalaNikah
- toolbar "Kontrol undangan":
  - button "Pause auto scroll" [pressed]
  - button "Jeda Serenade Klasik" [pressed]
  - button "Buka Photo Booth"
- alert
- dialog "Pratinjau foto galeri":
  - button "Tutup galeri"
  - img "Dina & Kevin 1"
  - button "Sebelumnya"
  - text: 01 / 03
  - button "Berikutnya"
```

# Test source

```ts
  5   |     id: "botanical-sage",
  6   |     coupleRole: "botanical-couple-grid",
  7   |     displayLabel: "Botanical Sage",
  8   |   },
  9   |   {
  10  |     id: "editorial-gold",
  11  |     coupleRole: "editorial-plate",
  12  |     displayLabel: "Editorial Gold",
  13  |   },
  14  |   {
  15  |     id: "minimal-ivory",
  16  |     coupleRole: "modern-couple-grid",
  17  |     displayLabel: "Minimal Ivory",
  18  |   },
  19  |   {
  20  |     id: "rose-terracotta",
  21  |     coupleRole: "romantic-couple-grid",
  22  |     displayLabel: "Rose Gold",
  23  |   },
  24  |   {
  25  |     id: "coastal-navy",
  26  |     coupleRole: "gala-couple-grid",
  27  |     displayLabel: "Coastal Navy",
  28  |   },
  29  |   {
  30  |     id: "classic-burgundy",
  31  |     coupleRole: "luxury-couple-grid",
  32  |     displayLabel: "Classic Burgundy",
  33  |   },
  34  |   {
  35  |     id: "classic-signature",
  36  |     coupleRole: "signature-couple-grid",
  37  |     displayLabel: "Classic Signature",
  38  |   },
  39  | ] as const;
  40  | 
  41  | const VIEWPORTS = [
  42  |   { name: "mobile", width: 375, height: 812 },
  43  |   { name: "tablet", width: 820, height: 1024 },
  44  |   { name: "desktop", width: 1280, height: 800 },
  45  | ] as const;
  46  | 
  47  | test.describe("Independent Template Architecture & Multi-Viewport Responsiveness", () => {
  48  |   for (const vp of VIEWPORTS) {
  49  |     test(`renders all 7 independent templates without horizontal overflow at ${vp.name} (${vp.width}x${vp.height})`, async ({
  50  |       page,
  51  |     }) => {
  52  |       await page.setViewportSize({ width: vp.width, height: vp.height });
  53  | 
  54  |       for (const tpl of TEMPLATES) {
  55  |         await page.goto(`/templates/${tpl.id}`);
  56  |         await page.waitForSelector(`[data-kn-template="${tpl.id}"]`);
  57  | 
  58  |         const cover = page.locator("[data-inv-cover]");
  59  |         await expect(cover).toBeVisible();
  60  |         await cover.locator("button").first().click();
  61  |         await expect(cover).toHaveCount(0);
  62  | 
  63  |         await expect(page.locator(`[data-kn-role="${tpl.coupleRole}"]`).first()).toBeVisible();
  64  | 
  65  |         const layoutMetrics = await page.evaluate(() => ({
  66  |           scrollWidth: document.documentElement.scrollWidth,
  67  |           innerWidth: window.innerWidth,
  68  |         }));
  69  |         expect(
  70  |           layoutMetrics.scrollWidth,
  71  |           `Horizontal overflow detected on ${tpl.id} at ${vp.name}`
  72  |         ).toBeLessThanOrEqual(layoutMetrics.innerWidth + 1);
  73  |       }
  74  |     });
  75  |   }
  76  | 
  77  |   test("distinct typography & interactive gallery lightbox work on desktop and mobile tap", async ({
  78  |     page,
  79  |   }) => {
  80  |     await page.setViewportSize({ width: 375, height: 812 });
  81  | 
  82  |     const displayFonts = new Map<string, string>();
  83  |     for (const slug of ["botanical-sage", "minimal-ivory", "coastal-navy"] as const) {
  84  |       await page.goto(`/templates/${slug}`);
  85  |       await page.locator("[data-inv-cover] button").first().click();
  86  |       await expect(page.locator("[data-inv-cover]")).toHaveCount(0);
  87  | 
  88  |       const font = await page.evaluate(() => {
  89  |         const heading = document.querySelector("#couple h2, #couple h3, h1, h2");
  90  |         return heading ? window.getComputedStyle(heading).fontFamily : "";
  91  |       });
  92  |       displayFonts.set(slug, font);
  93  |     }
  94  | 
  95  |     expect(displayFonts.get("minimal-ivory")).not.toEqual(displayFonts.get("botanical-sage"));
  96  |     expect(displayFonts.get("coastal-navy")).not.toEqual(displayFonts.get("minimal-ivory"));
  97  | 
  98  |     // Test interactive touch/click gallery lightbox on Coastal Navy
  99  |     const gallerySection = page.locator("#gallery");
  100 |     await gallerySection.scrollIntoViewIfNeeded();
  101 |     const firstPhotoBtn = gallerySection.locator("button").first();
  102 |     await firstPhotoBtn.click();
  103 | 
  104 |     const dialog = page.getByRole("dialog", { name: /Photo gallery lightbox/i });
> 105 |     await expect(dialog).toBeVisible();
      |                          ^ Error: expect(locator).toBeVisible() failed
  106 |     await expect(dialog.getByText("01 /")).toBeVisible();
  107 |     await dialog.getByRole("button", { name: /Next/i }).click();
  108 |     await expect(dialog.getByText("02 /")).toBeVisible();
  109 |     await dialog.getByRole("button", { name: /Tutup galeri/i }).click();
  110 |     await expect(dialog).toHaveCount(0);
  111 |   });
  112 | 
  113 |   test("Visual Studio template switching preserves content while swapping independent components and inspector capabilities", async ({
  114 |     page,
  115 |   }) => {
  116 |     await page.setViewportSize({ width: 1366, height: 860 });
  117 |     await page.goto("/e2e/studio", { waitUntil: "networkidle" });
  118 |     await page.waitForSelector('[data-inv-render-mode="editor"]');
  119 | 
  120 |     // Open Tema tab in Global Inspector (retry cleanly if initial click landed during hydration)
  121 |     await expect(async () => {
  122 |       await page.getByRole("button", { name: /Sampul, Tema & Global/i }).click();
  123 |       await expect(page.getByRole("button", { name: "Tema", exact: true })).toBeVisible({
  124 |         timeout: 1000,
  125 |       });
  126 |     }).toPass({ timeout: 10000 });
  127 |     await page.getByRole("button", { name: "Tema", exact: true }).click();
  128 |     await page.getByRole("button", { name: /^Isi$/i }).click();
  129 | 
  130 |     // Switch through Botanical Sage -> Minimal Ivory -> Coastal Navy -> Classic Burgundy
  131 |     await page.getByRole("button", { name: /Minimal Ivory/i }).click();
  132 |     await expect(page.locator('[data-kn-template="minimal-ivory"]')).toBeVisible();
  133 |     await expect(page.locator('[data-kn-role="modern-couple-grid"]')).toBeVisible();
  134 |     await expect(page.getByText(/Nadia (Putri )?Larasati/i)).toBeVisible();
  135 |     await expect(page.getByText(/Dimas (Arya )?Pratama/i)).toBeVisible();
  136 | 
  137 |     await page.getByRole("button", { name: /Coastal Navy/i }).click();
  138 |     await expect(page.locator('[data-kn-template="coastal-navy"]')).toBeVisible();
  139 |     await expect(page.locator('[data-kn-role="gala-couple-grid"]')).toBeVisible();
  140 | 
  141 |     // Switch to Sampul tab and verify active template capabilities badge updates
  142 |     await page.getByRole("button", { name: "Sampul", exact: true }).nth(1).click();
  143 |     const capBox = page.getByTestId("active-template-capabilities");
  144 |     await expect(capBox).toHaveAttribute("data-template-id", "coastal-navy");
  145 |     await expect(capBox.getByText("Coastal Navy")).toBeVisible();
  146 |   });
  147 | });
  148 | 
```