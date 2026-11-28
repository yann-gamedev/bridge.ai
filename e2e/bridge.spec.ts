import { expect, test } from "@playwright/test";

const CANARY_SECRETS = ["sk-tf-e2emocksecret9f2c", "sk-labs-e2emocksecret7a1b"];

test("alur lengkap: kirim pesan -> stream -> stop -> ganti model -> ulangi model lain -> isi kuota -> hapus chat", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Mau bahas apa?" })).toBeVisible();

  const composer = page.getByRole("textbox", { name: "Pesan" });
  const sendBtn = page.getByRole("button", { name: "Kirim" });

  // 1. Kirim pesan pertama dan verifikasi streaming + usage + auto-title.
  await composer.fill("Jelaskan cara kerja Bridge secara singkat sekali");
  await sendBtn.click();

  await expect(page.getByText("Halo! Ini balasan mock dari deepseek-v4.1-flash.")).toBeVisible();
  await expect(page.getByText(/30 tok · .* dtk · 105 kuota/)).toBeVisible();
  await expect(page).toHaveURL(/\/chat\/.+/);
  const chatUrl = page.url();

  // 2. Stream lambat lalu Stop di tengah aliran.
  await composer.fill("[SLOW_STREAM] tes hentikan streaming");
  await sendBtn.click();

  const stopBtn = page.getByRole("button", { name: "Stop (Esc)" });
  await expect(stopBtn).toBeVisible();
  await expect(page.getByText("Mulai mengalir")).toBeVisible();
  await stopBtn.click();
  await expect(page.getByText(/Dihentikan/)).toBeVisible();

  // 3. Ganti provider/model di header (ke LABS / labs-pro), lalu ulangi balasan pertama dengan model lain.
  const labsRadio = page.getByRole("radio", { name: /LABS/ });
  await labsRadio.click();
  await expect(labsRadio).toHaveAttribute("aria-checked", "true");

  const firstReply = page.getByRole("article", { name: /Balasan deepseek-v4\.1-flash-1017-mod/ }).first();
  await firstReply.getByRole("button", { name: "Ulangi dengan model lain" }).click();
  await page.getByRole("menu").getByRole("radio", { name: /labs-pro/ }).click();

  await expect(page.getByText("Balasan ulang dari model labs-pro berhasil.")).toBeVisible();
  await expect(page.getByRole("article", { name: "Balasan labs-pro" })).toBeVisible();

  // Muat ulang halaman untuk memastikan SQLite menyimpan perubahan.
  await page.reload();
  await expect(page).toHaveURL(chatUrl);
  await expect(page.getByText("Balasan ulang dari model labs-pro berhasil.")).toBeVisible();

  // 4. Buka modal API Keys & Kuota, tes koneksi & isi kuota awal TokenFlow.
  await page.getByRole("button", { name: /API Keys/ }).click();
  const dialog = page.getByRole("dialog", { name: "API Keys & Kuota" });
  await expect(dialog).toBeVisible();

  await dialog.getByRole("button", { name: "Tes koneksi TokenFlow" }).click();
  await expect(dialog.getByText("Koneksi berhasil.")).toBeVisible();

  const tokenflowSection = dialog.locator("section", { hasText: "TokenFlow" });
  await tokenflowSection.getByLabel("Kuota awal (token)").fill("500000");
  await tokenflowSection.getByLabel("Tanggal mulai (UTC)").fill("2026-11-01");
  await tokenflowSection.getByLabel("Kedaluwarsa (UTC)").fill("2026-12-15");
  await tokenflowSection.getByRole("button", { name: "Simpan" }).click();
  await expect(tokenflowSection.getByText("Kuota tersimpan.")).toBeVisible();
  await expect(tokenflowSection.getByText(/Sisa .* dari 500K token/)).toBeVisible();

  await dialog.getByRole("button", { name: "Tutup" }).click();
  await expect(dialog).toBeHidden();

  // Sisa kuota tampil di model picker header.
  await expect(page.getByRole("radio", { name: /TokenFlow/ })).toContainText("tok");

  // 5. Pastikan tidak ada API key yang bocor di HTML atau endpoint API.
  const html = await page.content();
  for (const secret of CANARY_SECRETS) {
    expect(html).not.toContain(secret);
  }
  for (const endpoint of ["/api/providers", "/api/credits", "/api/usage", "/api/chats"]) {
    const res = await request.get(endpoint);
    expect(res.ok()).toBe(true);
    const body = await res.text();
    for (const secret of CANARY_SECRETS) {
      expect(body).not.toContain(secret);
    }
  }

  // 6. Hapus chat lewat menu ⋯ di sidebar.
  const activeItemMenu = page.getByRole("button", { name: /Menu untuk Jelaskan cara kerja Bridge/ });
  await activeItemMenu.click({ force: true });
  await page.getByRole("menuitem", { name: "Hapus" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("complementary", { name: "Sidebar" }).getByText("Belum ada percakapan.")).toBeVisible();
});
