// ==========================================
// 1. DATABASE LOKAL (PENYIMPANAN OFFLINE)
// ==========================================
let dataTransaksi =
  JSON.parse(localStorage.getItem("keuangan_transaksi")) || [];

const defaultKeywords = {
  "Konsumsi & Jajan": [
    "makan",
    "kopi",
    "teh",
    "nasi",
    "ayam",
    "mie",
    "jajan",
    "roti",
    "minum",
    "bakso",
    "gorengan",
  ],
  "Transport & Parkir": [
    "parkir",
    "bensin",
    "pertalite",
    "pertamax",
    "gojek",
    "grab",
    "ojek",
    "tol",
    "servis",
    "tambal",
  ],
  "Belanja & Tagihan": [
    "listrik",
    "token",
    "kuota",
    "pulsa",
    "sabun",
    "galon",
    "air",
    "belanja",
    "indomaret",
    "alfamart",
  ],
};
let kamusKeyword =
  JSON.parse(localStorage.getItem("keuangan_keywords")) || defaultKeywords;

function simpanKeMemori() {
  localStorage.setItem("keuangan_transaksi", JSON.stringify(dataTransaksi));
}

// ==========================================
// 2. FUNGSI BANTUAN (FORMAT RUPIAH & TANGGAL)
// ==========================================
function formatRupiah(angka) {
  return "Rp " + Number(angka).toLocaleString("id-ID");
}

function getTanggalHariIni() {
  const sekarang = new Date();
  const offset = sekarang.getTimezoneOffset();
  const lokal = new Date(sekarang.getTime() - offset * 60 * 1000);
  return lokal.toISOString().split("T")[0];
}

document.getElementById("keluar-tgl").value = getTanggalHariIni();
document.getElementById("masuk-tgl").value = getTanggalHariIni();

// ==========================================
// 3. NAVIGASI TAB & TOMBOL CEPAT (+2rb, dll)
// ==========================================
const navButtons = document.querySelectorAll(".nav-item");
const tabPanels = document.querySelectorAll(".tab-panel");
const headerTitle = document.getElementById("header-title");

navButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    navButtons.forEach((b) => b.classList.remove("active"));
    tabPanels.forEach((p) => p.classList.remove("active"));

    btn.classList.add("active");
    const targetId = btn.getAttribute("data-target");
    document.getElementById(targetId).classList.add("active");
    headerTitle.textContent = btn.getAttribute("data-title");

    if (targetId === "tab-rekap") {
      hitungRekap("month");
    }
  });
});

const inputKeluarNominal = document.getElementById("keluar-nominal");
document.querySelectorAll(".chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    if (chip.getAttribute("data-reset")) {
      inputKeluarNominal.value = "";
    } else {
      const tambahan = Number(chip.getAttribute("data-add"));
      const nilaiSekarang = Number(inputKeluarNominal.value) || 0;
      inputKeluarNominal.value = nilaiSekarang + tambahan;
    }
  });
});

// ==========================================
// 4. SIMPAN & HAPUS TRANSAKSI
// ==========================================
document
  .getElementById("form-pengeluaran")
  .addEventListener("submit", function (e) {
    e.preventDefault();

    const transaksiBaru = {
      id: Date.now(),
      tipe: "keluar",
      nominal: Number(document.getElementById("keluar-nominal").value),
      keterangan: document.getElementById("keluar-ket").value.trim(),
      tanggal: document.getElementById("keluar-tgl").value,
    };

    dataTransaksi.push(transaksiBaru);
    simpanKeMemori();

    this.reset();
    document.getElementById("keluar-tgl").value = getTanggalHariIni();
    renderRiwayatTerakhir();
  });

document
  .getElementById("form-pemasukan")
  .addEventListener("submit", function (e) {
    e.preventDefault();

    const transaksiBaru = {
      id: Date.now(),
      tipe: "masuk",
      nominal: Number(document.getElementById("masuk-nominal").value),
      keterangan: document.getElementById("masuk-ket").value.trim(),
      tanggal: document.getElementById("masuk-tgl").value,
    };

    dataTransaksi.push(transaksiBaru);
    simpanKeMemori();

    alert("Pemasukan berhasil dicatat!");
    this.reset();
    document.getElementById("masuk-tgl").value = getTanggalHariIni();
  });

function renderRiwayatTerakhir() {
  const listEl = document.getElementById("list-terakhir");
  listEl.innerHTML = "";

  const pengeluaranTerakhir = dataTransaksi
    .filter((item) => item.tipe === "keluar")
    .sort((a, b) => b.id - a.id)
    .slice(0, 5);

  if (pengeluaranTerakhir.length === 0) {
    listEl.innerHTML =
      '<li class="small-text">Belum ada catatan pengeluaran.</li>';
    return;
  }

  pengeluaranTerakhir.forEach((item) => {
    const li = document.createElement("li");
    li.className = "transaksi-item";
    li.innerHTML = `
      <div class="item-info">
        <strong>${item.keterangan}</strong>
        <small>${item.tanggal}</small>
      </div>
      <div class="item-right">
        <span class="text-red"><b>${formatRupiah(item.nominal)}</b></span>
        <button class="btn-hapus" onclick="hapusTransaksi(${
          item.id
        })">X</button>
      </div>
    `;
    listEl.appendChild(li);
  });
}

window.hapusTransaksi = function (id) {
  if (confirm("Hapus catatan ini?")) {
    dataTransaksi = dataTransaksi.filter((item) => item.id !== id);
    simpanKeMemori();
    renderRiwayatTerakhir();
  }
};

// ==========================================
// 5. LOGIKA REKAP, FILTER TANGGAL & AUTO-KATEGORI
// ==========================================
let modeFilterAktif = "month";

document.querySelectorAll(".filter-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document
      .querySelectorAll(".filter-btn")
      .forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    modeFilterAktif = btn.getAttribute("data-range");
    const customBox = document.getElementById("custom-date-box");

    if (modeFilterAktif === "custom") {
      customBox.classList.remove("hidden");
    } else {
      customBox.classList.add("hidden");
      hitungRekap(modeFilterAktif);
    }
  });
});

document.getElementById("btn-terapkan-tgl").addEventListener("click", () => {
  hitungRekap("custom");
});

function hitungRekap(mode) {
  const hariIni = getTanggalHariIni();
  let tglMulai = hariIni;
  let tglAkhir = hariIni;

  if (mode === "today") {
    tglMulai = hariIni;
    tglAkhir = hariIni;
  } else if (mode === "7days") {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    tglMulai = d.toISOString().split("T")[0];
  } else if (mode === "month") {
    tglMulai = hariIni.slice(0, 7) + "-01";
  } else if (mode === "custom") {
    tglMulai = document.getElementById("tgl-mulai").value || hariIni;
    tglAkhir = document.getElementById("tgl-akhir").value || hariIni;
  }

  const transaksiTerfilter = dataTransaksi.filter(
    (t) => t.tanggal >= tglMulai && t.tanggal <= tglAkhir
  );

  let totalMasuk = 0;
  let totalKeluar = 0;

  transaksiTerfilter.forEach((t) => {
    if (t.tipe === "masuk") totalMasuk += t.nominal;
    if (t.tipe === "keluar") totalKeluar += t.nominal;
  });

  const selisih = totalMasuk - totalKeluar;

  document.getElementById("rekap-masuk").textContent = formatRupiah(totalMasuk);
  document.getElementById("rekap-keluar").textContent =
    formatRupiah(totalKeluar);
  document.getElementById("rekap-selisih").textContent = formatRupiah(selisih);

  const statusBox = document.getElementById("status-box");
  const statusLabel = document.getElementById("status-label");
  statusBox.className = "status-box";

  if (selisih >= 0) {
    statusBox.classList.add("surplus");
    statusLabel.textContent = "SURPLUS (JOS JIS CIK)";
  } else {
    statusBox.classList.add("defisit");
    statusLabel.textContent = "DEFISIT (BOROS BLOK)";
  }

  const jumlahHari = Math.max(
    1,
    Math.round(
      (new Date(tglAkhir) - new Date(tglMulai)) / (1000 * 60 * 60 * 24)
    ) + 1
  );
  const rataHarian = Math.round(totalKeluar / jumlahHari);
  const batasHarian = Math.round(totalMasuk / jumlahHari);

  document.getElementById("rata-harian").textContent = formatRupiah(rataHarian);
  document.getElementById("batas-harian").textContent =
    formatRupiah(batasHarian);

  const pesanEl = document.getElementById("insight-pesan");
  if (totalMasuk === 0) {
    pesanEl.textContent =
      "Catat pemasukan dulu biar ketahuan batas aman harianmu.";
  } else if (rataHarian > batasHarian) {
    pesanEl.textContent = `⚠️ Pengeluaranmu over ${formatRupiah(
      rataHarian - batasHarian
    )}/hari dari pemasukan!`;
  } else {
    pesanEl.textContent = `✅ Masih aman! Rata-rata jajanmu di bawah batas harian.`;
  }

  renderAutoKategori(
    transaksiTerfilter.filter((t) => t.tipe === "keluar"),
    totalKeluar
  );
}

function tebakKategori(keterangan) {
  const teks = keterangan.toLowerCase();
  for (const [namaKategori, daftarKata] of Object.entries(kamusKeyword)) {
    if (daftarKata.some((kata) => teks.includes(kata))) {
      return namaKategori;
    }
  }
  return "Lain-lain";
}

// ============================================================
// [REVISI UTAMA ADA DI FUNGSI DI BAWAH INI]
// ============================================================
function renderAutoKategori(daftarKeluar, totalKeluar) {
  const container = document.getElementById("kategori-list");
  container.innerHTML = "";

  if (totalKeluar === 0) {
    container.innerHTML =
      '<p class="small-text">Belum ada pengeluaran di rentang waktu ini.</p>';
    return;
  }

  // [REVISI] Sekarang tiap kategori nyimpen { total, items[] }, bukan cuma angka total
  const hasilGrup = {};
  daftarKeluar.forEach((item) => {
    const kat = tebakKategori(item.keterangan);
    if (!hasilGrup[kat]) {
      hasilGrup[kat] = { total: 0, items: [] };
    }
    hasilGrup[kat].total += item.nominal;
    hasilGrup[kat].items.push(item);
  });

  // [REVISI] Urutkan berdasarkan data.total
  const terurut = Object.entries(hasilGrup).sort(
    (a, b) => b[1].total - a[1].total
  );

  terurut.forEach(([namaKat, data]) => {
    const persen = Math.round((data.total / totalKeluar) * 100);
    const div = document.createElement("div");
    div.className = "kategori-item";

    // [BARU] Urutkan rincian item di dalam kategori dari yang terbaru
    const itemTerurut = data.items.sort((a, b) => b.id - a.id);

    // [BARU] Bikin baris <li> untuk tiap item pengeluaran
    const listRincianHTML = itemTerurut
      .map(
        (i) => `
      <li class="rincian-item">
        <span>${i.keterangan} <span class="rincian-tgl">(${i.tanggal.slice(
          5
        )})</span></span>
        <strong>${formatRupiah(i.nominal)}</strong>
      </li>
    `
      )
      .join("");

    // [REVISI] Tambah panah indikator (▼) dan daftar <ul class="rincian-list hidden">
    div.innerHTML = `
      <div class="kategori-header">
        <div class="kategori-top">
          <span>${namaKat} (${persen}%) <span class="panah-indikator">▼</span></span>
          <span>${formatRupiah(data.total)}</span>
        </div>
        <div class="progress-bg">
          <div class="progress-fill" style="width: ${persen}%"></div>
        </div>
      </div>
      <ul class="rincian-list hidden">
        ${listRincianHTML}
      </ul>
    `;

    // [BARU] Pasang sensor klik pada judul kategori buat buka-tutup rincian
    const headerEl = div.querySelector(".kategori-header");
    const listEl = div.querySelector(".rincian-list");
    const panahEl = div.querySelector(".panah-indikator");

    headerEl.addEventListener("click", () => {
      const sedangTertutup = listEl.classList.contains("hidden");
      listEl.classList.toggle("hidden");
      panahEl.textContent = sedangTertutup ? "▲" : "▼";
    });

    container.appendChild(div);
  });
}

// Fitur Tambah Kata Kunci Baru
document.getElementById("btn-atur-keyword").addEventListener("click", () => {
  document.getElementById("box-keyword").classList.toggle("hidden");
});
document.getElementById("btn-batal-kw").addEventListener("click", () => {
  document.getElementById("box-keyword").classList.add("hidden");
});
document.getElementById("btn-simpan-kw").addEventListener("click", () => {
  const kata = document
    .getElementById("new-keyword")
    .value.trim()
    .toLowerCase();
  const kat = document.getElementById("select-kategori").value;

  if (kata) {
    kamusKeyword[kat].push(kata);
    localStorage.setItem("keuangan_keywords", JSON.stringify(kamusKeyword));
    document.getElementById("new-keyword").value = "";
    document.getElementById("box-keyword").classList.add("hidden");
    hitungRekap(modeFilterAktif);
  }
});

// ==========================================
// 6. EXPORT KE EXCEL (CSV) UNTUK BACKUP
// ==========================================
document.getElementById("btn-export").addEventListener("click", () => {
  if (dataTransaksi.length === 0) {
    alert("Belum ada data untuk di-export.");
    return;
  }

  let csvContent = "Tanggal,Tipe,Keterangan,Nominal\n";
  dataTransaksi.forEach((t) => {
    csvContent += `${t.tanggal},${t.tipe},"${t.keterangan}",${t.nominal}\n`;
  });

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `Rekap_Keuangan_${getTanggalHariIni()}.csv`;
  link.click();
});

renderRiwayatTerakhir();

// ==========================================
// 7. SAKLAR MODE GELAP (DARK MODE)
// ==========================================
const btnTheme = document.getElementById("btn-theme");

// Cek apakah sebelumnya user sudah menyalakan mode gelap
if (localStorage.getItem("keuangan_tema") === "dark") {
  document.body.classList.add("dark-mode");
  btnTheme.textContent = "☀️";
}

btnTheme.addEventListener("click", () => {
  document.body.classList.toggle("dark-mode");
  const sedangGelap = document.body.classList.contains("dark-mode");

  // Ganti ikon tombol & simpan pilihan ke memori HP
  btnTheme.textContent = sedangGelap ? "☀️" : "🌙";
  localStorage.setItem("keuangan_tema", sedangGelap ? "dark" : "light");
});
