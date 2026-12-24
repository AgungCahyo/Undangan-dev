# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: floating-elements.spec.ts >> Floating Elements in Visual Studio Editor & Preview >> floating music widget renders inside editor canvas for corner positions, avoids collision, clicks open Properties, and toggles respect config
- Location: tests/e2e/floating-elements.spec.ts:117:3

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
  19  | function rectsOverlap(
  20  |   a: { left: number; top: number; right: number; bottom: number },
  21  |   b: { left: number; top: number; right: number; bottom: number }
  22  | ) {
  23  |   return !(a.right <= b.left + 1 || a.left >= b.right - 1 || a.bottom <= b.top + 1 || a.top >= b.bottom - 1);
  24  | }
  25  | 
  26  | async function openGlobalTab(page: Page, tabName: "Sampul" | "Tema" | "Musik" | "Lainnya") {
  27  |   await expect(async () => {
  28  |     const tabBtn = page.getByRole("tab", { name: tabName, exact: true }).last();
  29  |     if (!(await tabBtn.isVisible())) {
  30  |       await page.getByRole("button", { name: /Sampul, Tema & Global/i }).click();
  31  |     }
  32  |     await expect(tabBtn).toBeVisible({ timeout: 1000 });
  33  |     await tabBtn.click();
  34  |   }).toPass({ timeout: 10000 });
  35  | }
  36  | 
  37  | async function checkEditorFloatingGeometry(page: Page, expectedBar: string, expectedMusic?: string) {
  38  |   return page.evaluate(
  39  |     ({ barId, musicId }) => {
  40  |       const layer = document.querySelector('[data-inv-editor-floating-layer="true"]');
  41  |       const scope = document.querySelector("[data-inv-scope]");
  42  |       const barWrap = document.querySelector(`[data-kn-template-component="${barId}"]`);
  43  |       const barToolbar = barWrap?.querySelector('[role="toolbar"]') as HTMLElement | null;
  44  |       const musicWrap = musicId
  45  |         ? (document.querySelector(`[data-kn-template-component="${musicId}"]`) as HTMLElement | null)
  46  |         : null;
  47  | 
  48  |       const scopeRect = scope?.getBoundingClientRect() ?? null;
  49  |       const barRect = barToolbar?.getBoundingClientRect() ?? null;
  50  |       const musicRect = musicWrap?.getBoundingClientRect() ?? null;
  51  | 
  52  |       const barComputedPos = barWrap ? window.getComputedStyle(barWrap).position : null;
  53  |       const musicComputedPos = musicWrap ? window.getComputedStyle(musicWrap).position : null;
  54  | 
  55  |       return {
  56  |         hasLayer: Boolean(layer),
  57  |         domAudioCount: document.querySelectorAll("audio").length,
  58  |         barComputedPos,
  59  |         musicComputedPos,
  60  |         scopeRect: scopeRect
  61  |           ? { left: scopeRect.left, right: scopeRect.right, top: scopeRect.top, bottom: scopeRect.bottom, width: scopeRect.width }
  62  |           : null,
  63  |         barRect: barRect
  64  |           ? { left: barRect.left, right: barRect.right, top: barRect.top, bottom: barRect.bottom, width: barRect.width, height: barRect.height }
  65  |           : null,
  66  |         musicRect: musicRect
  67  |           ? { left: musicRect.left, right: musicRect.right, top: musicRect.top, bottom: musicRect.bottom, width: musicRect.width, height: musicRect.height }
  68  |           : null,
  69  |         barVisible: Boolean(barRect && barRect.width > 0 && barRect.height > 0 && window.getComputedStyle(barToolbar!).opacity !== "0"),
  70  |         musicVisible: Boolean(musicRect && musicRect.width > 0 && musicRect.height > 0),
  71  |       };
  72  |     },
  73  |     { barId: expectedBar, musicId: expectedMusic ?? null }
  74  |   );
  75  | }
  76  | 
  77  | test.describe("Floating Elements in Visual Studio Editor & Preview", () => {
  78  |   test.use({ viewport: { width: 1366, height: 860 } });
  79  | 
  80  |   test("all 7 templates show scoped floating bar inside editor canvas across Desktop, Tablet, and Mobile simulated viewports", async ({ page }) => {
  81  |     await page.goto("/e2e/studio", { waitUntil: "networkidle" });
  82  |     await page.waitForSelector('[data-inv-render-mode="editor"]');
  83  | 
  84  |     // Enable PhotoBooth & ThemeSwitch so the floating bar contains multiple real controls
  85  |     await openGlobalTab(page, "Lainnya");
  86  |     await page.getByLabel("PhotoBooth Tamu").check();
  87  |     await page.getByLabel("Izinkan Tamu Ganti Tema").check();
  88  | 
  89  |     // Switch to Tema tab to switch between all 6 templates, and keep canvas on "Isi" body view
  90  |     await openGlobalTab(page, "Tema");
  91  |     await page.getByRole("button", { name: /^Isi$/i }).first().click();
  92  | 
  93  |     for (const tpl of TEMPLATES) {
  94  |       await page.getByRole("button", { name: tpl.label }).first().click();
  95  |       await expect(page.locator(`[data-kn-template="${tpl.id}"]`)).toBeVisible();
  96  | 
  97  |       for (const vp of VIEWPORT_BUTTONS) {
  98  |         await page.getByRole("button", { name: vp.roleName }).click();
  99  |         await page.waitForTimeout(180);
  100 | 
  101 |         const g = await checkEditorFloatingGeometry(page, tpl.bar);
  102 |         expect(g.hasLayer, `${tpl.id} ${vp.key}: missing editor floating layer`).toBe(true);
  103 |         expect(g.domAudioCount, `${tpl.id} ${vp.key}: audio element must not mount in editor`).toBe(0);
  104 |         expect(g.barComputedPos, `${tpl.id} ${vp.key}: bar must be scoped absolute inside canvas`).toBe("absolute");
  105 |         expect(g.barVisible, `${tpl.id} ${vp.key}: floating bar must be visible`).toBe(true);
  106 |         expect(g.scopeRect, `${tpl.id} ${vp.key}: missing scopeRect`).not.toBeNull();
  107 |         expect(g.barRect, `${tpl.id} ${vp.key}: missing barRect`).not.toBeNull();
  108 |         expect(g.barRect!.left, `${tpl.id} ${vp.key}: bar escaped left canvas edge`).toBeGreaterThanOrEqual(g.scopeRect!.left - 1);
  109 |         expect(g.barRect!.right, `${tpl.id} ${vp.key}: bar escaped right canvas edge`).toBeLessThanOrEqual(g.scopeRect!.right + 1);
  110 |       }
  111 | 
  112 |       // Reset to Desktop before next template switch
  113 |       await page.getByRole("button", { name: "Tampilan Desktop" }).click();
  114 |     }
  115 |   });
  116 | 
  117 |   test("floating music widget renders inside editor canvas for corner positions, avoids collision, clicks open Properties, and toggles respect config", async ({ page }) => {
  118 |     await page.goto("/e2e/studio", { waitUntil: "networkidle" });
> 119 |     await page.waitForSelector('[data-inv-render-mode="editor"]');
      |                ^ Error: page.waitForSelector: Test timeout of 30000ms exceeded.
  120 | 
  121 |     // Click floating bar music button directly -> opens Musik tab in Properties!
  122 |     const editorBar = page.locator('[data-kn-floating-role="bar"] [role="toolbar"]');
  123 |     await expect(editorBar).toBeVisible();
  124 |     await expect(async () => {
  125 |       await editorBar.getByRole("button", { name: /Putar |Jeda /i }).click();
  126 |       await expect(page.getByText("Musik Undangan")).toBeVisible({ timeout: 1000 });
  127 |     }).toPass({ timeout: 10000 });
  128 | 
  129 |     // Switch to Fitur tab, enable PhotoBooth & ThemeSwitch, verify buttons appear in FloatingBar
  130 |     await openGlobalTab(page, "Lainnya");
  131 |     await page.getByLabel("PhotoBooth Tamu").check();
  132 |     await page.getByLabel("Izinkan Tamu Ganti Tema").check();
  133 |     await expect(editorBar.getByRole("button", { name: /Buka Photo Booth/i })).toBeVisible();
  134 |     await expect(editorBar.getByRole("button", { name: /Pilih tema warna/i })).toBeVisible();
  135 | 
  136 |     // Disable FloatingBar -> disappears cleanly from editor canvas
  137 |     const floatingBarToggle = page.getByLabel("Tombol Menu Bawah");
  138 |     await floatingBarToggle.uncheck();
  139 |     await expect(page.locator('[data-kn-floating-role="bar"]')).toHaveCount(0);
  140 | 
  141 |     // Fallback standalone music widget should appear automatically when FloatingBar is off!
  142 |     const activeTpl = await page.locator("[data-kn-template]").first().getAttribute("data-kn-template");
  143 |     const tplMeta = TEMPLATES.find((t) => t.id === activeTpl) ?? TEMPLATES[0];
  144 |     await expect(page.locator(`[data-kn-template-component="${tplMeta.music}"]`)).toBeVisible();
  145 | 
  146 |     // Re-enable FloatingBar -> reappears immediately
  147 |     await floatingBarToggle.check();
  148 |     await expect(editorBar).toBeVisible();
  149 | 
  150 |     // Switch to Musik tab and test bottom-right Editorial Card across Desktop/Tablet/Mobile
  151 |     await openGlobalTab(page, "Musik");
  152 |     await page.getByRole("button", { name: /Pengaturan musik lainnya/i }).click();
  153 |     await page.getByRole("button", { name: /Kanan Bawah/i }).click();
  154 |     await page.getByRole("button", { name: /Editorial Card/i }).click();
  155 |     await page.waitForTimeout(150);
  156 | 
  157 |     for (const vp of VIEWPORT_BUTTONS) {
  158 |       await page.getByRole("button", { name: vp.roleName }).click();
  159 |       await page.waitForTimeout(180);
  160 | 
  161 |       const g = await checkEditorFloatingGeometry(page, tplMeta.bar, tplMeta.music);
  162 |       expect(g.domAudioCount, `${vp.key}: zero audio in editor`).toBe(0);
  163 |       expect(g.musicComputedPos, `${vp.key}: music widget must be scoped absolute`).toBe("absolute");
  164 |       expect(g.musicVisible, `${vp.key}: music widget must be visible`).toBe(true);
  165 |       expect(g.barVisible, `${vp.key}: floating bar must be visible`).toBe(true);
  166 |       expect(g.musicRect!.left, `${vp.key}: music widget escaped left edge`).toBeGreaterThanOrEqual(g.scopeRect!.left - 1);
  167 |       expect(g.musicRect!.right, `${vp.key}: music widget escaped right edge`).toBeLessThanOrEqual(g.scopeRect!.right + 1);
  168 |       expect(rectsOverlap(g.barRect!, g.musicRect!), `${vp.key}: music widget overlaps floating bar`).toBe(false);
  169 |     }
  170 | 
  171 |     // Verify top-right position renders cleanly inside canvas too
  172 |     await page.getByRole("button", { name: "Tampilan Desktop" }).click();
  173 |     await page.getByRole("button", { name: /Kanan Atas/i }).click();
  174 |     await page.waitForTimeout(150);
  175 |     const topGeo = await checkEditorFloatingGeometry(page, tplMeta.bar, tplMeta.music);
  176 |     expect(topGeo.musicVisible).toBe(true);
  177 |     expect(topGeo.musicRect!.right).toBeLessThanOrEqual(topGeo.scopeRect!.right + 1);
  178 |     expect(rectsOverlap(topGeo.barRect!, topGeo.musicRect!)).toBe(false);
  179 | 
  180 |     // Verify clicking music widget keeps audio off and stays in Musik tab
  181 |     await page.locator('[data-kn-floating-role="music"] button').first().click();
  182 |     expect(await page.locator("audio").count()).toBe(0);
  183 |   });
  184 | 
  185 |   test("real mobile 320px and tablet 768px preview routes have visible floating bar inside viewport without overflow", async ({ page }) => {
  186 |     for (const size of [
  187 |       { width: 320, height: 640 },
  188 |       { width: 768, height: 1024 },
  189 |       { width: 1440, height: 900 },
  190 |     ]) {
  191 |       await page.setViewportSize(size);
  192 |       await page.goto("/templates/editorial-gold", { waitUntil: "networkidle" });
  193 |       const coverBtn = page.locator("[data-inv-cover] button");
  194 |       if (await coverBtn.count()) {
  195 |         await coverBtn.click();
  196 |         await expect(page.locator("[data-inv-cover]")).toHaveCount(0);
  197 |       }
  198 |       await page.waitForTimeout(1100);
  199 |       const toolbar = page.locator('[data-kn-template-component="editorial-floating-bar"] [role="toolbar"]');
  200 |       await expect(toolbar).toBeVisible();
  201 |       const box = await toolbar.boundingBox();
  202 |       expect(box).not.toBeNull();
  203 |       expect(box!.x).toBeGreaterThanOrEqual(0);
  204 |       expect(box!.x + box!.width).toBeLessThanOrEqual(size.width + 1);
  205 |     }
  206 |   });
  207 | });
  208 | 
```