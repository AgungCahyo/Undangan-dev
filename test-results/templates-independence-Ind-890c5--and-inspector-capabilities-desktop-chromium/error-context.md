# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: templates-independence.spec.ts >> Independent Template Architecture & Multi-Viewport Responsiveness >> Visual Studio template switching preserves content while swapping independent components and inspector capabilities
- Location: tests/e2e/templates-independence.spec.ts:113:3

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: page.waitForSelector: Test timeout of 30000ms exceeded.
Call log:
  - waiting for locator('[data-inv-render-mode="editor"]') to be visible

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic [ref=e3]:
    - banner [ref=e4]:
      - generic [ref=e5]:
        - generic [ref=e6]:
          - link "Kembali ke Dashboard" [ref=e7] [cursor=pointer]:
            - /url: /dashboard
            - generic [ref=e10]: Dashboard
          - generic [aria-hidden] [ref=e11]: /
          - generic [ref=e12]:
            - heading "Nadia & Dimas Wedding" [level=1] [ref=e13]
            - status "Tersimpan otomatis" [ref=e14]: · Tersimpan otomatis
        - generic [ref=e15]:
          - button "Lihat" [ref=e16]
          - button "Tamu & RSVP" [ref=e20]
      - navigation "Langkah pembuatan undangan" [ref=e27]:
        - generic [ref=e28]:
          - tab "Template" [ref=e29]
          - tab "Isi Data" [selected] [ref=e34]:
            - generic [aria-hidden] [ref=e35]: "2"
          - tab "Foto" [ref=e37]:
            - generic [aria-hidden] [ref=e38]: "3"
          - tab "Personalisasi" [ref=e40]:
            - generic [aria-hidden] [ref=e41]: "4"
          - tab "Pratinjau" [ref=e43]:
            - generic [aria-hidden] [ref=e44]: "5"
          - tab "Publikasikan" [ref=e46]:
            - generic [aria-hidden] [ref=e47]: "6"
    - main [ref=e49]:
      - generic [ref=e51]:
        - generic [ref=e52]:
          - generic [ref=e53]:
            - heading "Lengkapi Data Undangan" [level=2] [ref=e54]
            - paragraph [ref=e55]: Ketuk tiap bagian untuk mengisi informasi pasangan, acara, hingga buku tamu.
          - button "Lihat Pratinjau" [ref=e57]
        - generic [ref=e61]:
          - generic [ref=e63]:
            - generic [ref=e64]: Kelengkapan pengisian data
            - generic [ref=e65]: 6 dari 7 bagian lengkap
          - generic [ref=e68]:
            - generic [ref=e69]:
              - button "Informasi Mempelai Nama pasangan, panggilan & tanggal pernikahan Lengkap" [expanded] [ref=e70]:
                - generic [ref=e75]:
                  - paragraph [ref=e76]: Informasi Mempelai
                  - paragraph [ref=e77]: Nama pasangan, panggilan & tanggal pernikahan
                - generic [ref=e78]: Lengkap
              - generic [ref=e83]:
                - generic [ref=e84]:
                  - generic [ref=e85]:
                    - generic [ref=e86]:
                      - generic [ref=e87]: Judul Undangan
                      - paragraph [ref=e88]: Muncul di judul tab browser dan tautan WhatsApp
                    - textbox "Judul Undangan" [ref=e89]:
                      - /placeholder: Mis. Rina & Bagas Wedding
                      - text: Nadia & Dimas Wedding
                  - generic [ref=e90]:
                    - generic [ref=e91]:
                      - generic [ref=e92]: Nama Pasangan di Sampul
                      - paragraph [ref=e93]: Tampil besar di sampul depan undangan
                    - textbox "Nama Pasangan di Sampul" [ref=e94]:
                      - /placeholder: Mis. Rina & Bagas
                      - text: Nadia & Dimas
                - generic [ref=e95]:
                  - generic [ref=e96]:
                    - generic [ref=e97]: Tanggal Utama Pernikahan
                    - textbox "Tanggal Utama Pernikahan" [ref=e99]: 2027-02-14
                  - generic [ref=e100]:
                    - generic [ref=e101]:
                      - generic [ref=e102]: Teks Tanggal yang Ditampilkan
                      - paragraph [ref=e103]: Otomatis terisi, boleh diubah sesuai selera
                    - textbox "Teks Tanggal yang Ditampilkan" [ref=e104]:
                      - /placeholder: Mis. 20 Juni 2027
                      - text: 14 Februari 2027
                - generic [ref=e105]:
                  - generic [ref=e106]:
                    - paragraph [ref=e107]: Mempelai Wanita
                    - generic [ref=e108]:
                      - generic [ref=e109]: Nama Lengkap
                      - textbox "Nama Lengkap" [ref=e111]:
                        - /placeholder: Mis. Rina Wulandari, S.Ds.
                        - text: Nadia Putri Larasati
                    - generic [ref=e112]:
                      - generic [ref=e113]:
                        - generic [ref=e114]: Nama Panggilan
                        - textbox "Nama Panggilan" [ref=e116]:
                          - /placeholder: Rina
                          - text: Nadia
                      - generic [ref=e117]:
                        - generic [ref=e118]: Inisial
                        - textbox "Inisial" [ref=e120]: "N"
                    - generic [ref=e121]:
                      - generic [ref=e122]:
                        - generic [ref=e123]: Tautan Instagram
                        - paragraph [ref=e124]: "Opsional, contoh: https://instagram.com/namaakun"
                      - textbox "Tautan Instagram" [ref=e125]:
                        - /placeholder: https://instagram.com/...
                  - generic [ref=e126]:
                    - paragraph [ref=e127]: Mempelai Pria
                    - generic [ref=e128]:
                      - generic [ref=e129]: Nama Lengkap
                      - textbox "Nama Lengkap" [ref=e131]:
                        - /placeholder: Mis. Bagas Pratama, S.T.
                        - text: Dimas Arya Pratama
                    - generic [ref=e132]:
                      - generic [ref=e133]:
                        - generic [ref=e134]: Nama Panggilan
                        - textbox "Nama Panggilan" [ref=e136]:
                          - /placeholder: Bagas
                          - text: Dimas
                      - generic [ref=e137]:
                        - generic [ref=e138]: Inisial
                        - textbox "Inisial" [ref=e140]: D
                    - generic [ref=e141]:
                      - generic [ref=e142]:
                        - generic [ref=e143]: Tautan Instagram
                        - paragraph [ref=e144]: "Opsional, contoh: https://instagram.com/namaakun"
                      - textbox "Tautan Instagram" [ref=e145]:
                        - /placeholder: https://instagram.com/...
            - button "Orang Tua Nama ayah & ibu kedua mempelai Lengkap" [ref=e147]:
              - generic [ref=e152]:
                - paragraph [ref=e153]: Orang Tua
                - paragraph [ref=e154]: Nama ayah & ibu kedua mempelai
              - generic [ref=e155]: Lengkap
            - button "Informasi Acara Akad, resepsi, waktu & lokasi Google Maps Lengkap" [ref=e160]:
              - generic [ref=e165]:
                - paragraph [ref=e166]: Informasi Acara
                - paragraph [ref=e167]: Akad, resepsi, waktu & lokasi Google Maps
              - generic [ref=e168]: Lengkap
            - button "Cerita Cinta Momen penting perjalanan hubungan Anda Lengkap" [ref=e173]:
              - generic [ref=e178]:
                - paragraph [ref=e179]: Cerita Cinta
                - paragraph [ref=e180]: Momen penting perjalanan hubungan Anda
              - generic [ref=e181]: Lengkap
            - button "5 Hadiah Digital Nomor rekening bank atau e-wallet Opsional" [ref=e186]:
              - generic [ref=e187]:
                - generic [ref=e188]: "5"
                - generic [ref=e189]:
                  - paragraph [ref=e190]: Hadiah Digital
                  - paragraph [ref=e191]: Nomor rekening bank atau e-wallet
              - generic [ref=e192]: Opsional
            - button "RSVP dan Ucapan Konfirmasi kehadiran & pesan doa tamu Lengkap" [ref=e197]:
              - generic [ref=e202]:
                - paragraph [ref=e203]: RSVP dan Ucapan
                - paragraph [ref=e204]: Konfirmasi kehadiran & pesan doa tamu
              - generic [ref=e205]: Lengkap
            - button "Kutipan & Penutup Kutipan pembuka & ucapan terima kasih Lengkap" [ref=e210]:
              - generic [ref=e215]:
                - paragraph [ref=e216]: Kutipan & Penutup
                - paragraph [ref=e217]: Kutipan pembuka & ucapan terima kasih
              - generic [ref=e218]: Lengkap
      - navigation "Navigasi antar langkah" [ref=e222]:
        - button "Kembali ke Template" [ref=e223]
        - button "Lanjut ke Foto" [ref=e227]
  - button "Open Next.js Dev Tools" [ref=e236] [cursor=pointer]
  - alert [ref=e240]
```

# Test source

```ts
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
  105 |     await expect(dialog).toBeVisible();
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
> 118 |     await page.waitForSelector('[data-inv-render-mode="editor"]');
      |                ^ Error: page.waitForSelector: Test timeout of 30000ms exceeded.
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