/* =========================================
   API SHEETBEST
========================================= */

const API_DETAIL =
"https://api.sheetbest.com/sheets/1994dc40-f00c-486e-a715-4b2bd046c767";

const API_SUMMARY =
"https://api.sheetbest.com/sheets/62f6d701-7b0f-44db-be7c-bda4909eb7a9";

/* =========================================
   STORAGE
========================================= */

let sales = JSON.parse(localStorage.getItem("sales")) || [];

let saldo = JSON.parse(localStorage.getItem("saldo")) || {
    fazzpay: 0,
    kuota: 0,
    pulsa: 0
};

let saldoHistory = JSON.parse(localStorage.getItem("saldoHistory")) || [];

/* =========================================
   SAVE
========================================= */

function saveData(){
    localStorage.setItem("sales", JSON.stringify(sales));
    localStorage.setItem("saldo", JSON.stringify(saldo));
    localStorage.setItem("saldoHistory", JSON.stringify(saldoHistory));
}

/* =========================================
   FORMAT RUPIAH
========================================= */

function rupiah(n){
    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR"
    }).format(n || 0);
}

/* =========================================
   TRX ID
========================================= */

function generateTrxId(){
    return "TRX-" + Date.now() + "-" + Math.floor(Math.random() * 9999);
}

/* =========================================
   NAV PAGE
========================================= */

function show(id){
    document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
    document.getElementById(id).classList.add("active");
}

/* =========================================
   TAMBAH SALDO
========================================= */

function tambahSaldoForm(){

    const type = document.getElementById("saldoType").value;
    const nominal = Number(document.getElementById("saldoNominal").value);

    if(!nominal || nominal <= 0){
        alert("Nominal tidak valid");
        return;
    }

    saldo[type] += nominal;

    saldoHistory.push({
        waktu: new Date().toLocaleString(),
        jenis: type,
        nominal: nominal
    });

    saveData();
    document.getElementById("saldoNominal").value = "";
    render();
}

/* =========================================
   ADD SALE
========================================= */

function addSale(){

    const kategori = document.getElementById("kategori").value;
    const metode = document.getElementById("metode").value;
    const nama = document.getElementById("nama").value;

    const modal = Number(document.getElementById("modal").value);
    const jual = Number(document.getElementById("jual").value);
    const qty = Number(document.getElementById("qty").value);

    if(!kategori || !nama || !modal || !jual || !qty){
        alert("Lengkapi data");
        return;
    }

    const total_modal = modal * qty;
    const total_jual = jual * qty;
    const profit = (jual - modal) * qty;

    const trx_id = generateTrxId();

    /* =========================================
       CEK SALDO
    ========================================= */

    if(kategori === "elektrik"){

        if(metode === "kuota" && saldo.kuota < total_modal){
            alert("Saldo Kuota tidak cukup");
            return;
        }

        if(metode === "pulsa" && saldo.pulsa < total_modal){
            alert("Saldo Pulsa tidak cukup");
            return;
        }

        if(metode === "kuota") saldo.kuota -= total_modal;
        if(metode === "pulsa") saldo.pulsa -= total_modal;
    }

    if(kategori === "tf"){
        if(saldo.fazzpay < total_modal){
            alert("Saldo Fazzpay tidak cukup");
            return;
        }
        saldo.fazzpay -= total_modal;
    }

    const data = {
        trx_id,
        waktu: new Date().toLocaleString(),

        kategori,
        metode,
        nama,

        modal,
        jual,
        qty,

        total_modal,
        total_jual,
        profit,

        saldo_fazzpay: saldo.fazzpay,
        saldo_kuota: saldo.kuota,
        saldo_pulsa: saldo.pulsa
    };

    sales.push(data);
    saveData();

    kirimDetail(data);

    document.getElementById("nama").value = "";
    document.getElementById("modal").value = "";
    document.getElementById("jual").value = "";
    document.getElementById("qty").value = "1";

    render();
}

/* =========================================
   KIRIM DETAIL SHEETBEST
========================================= */

function kirimDetail(data){

    fetch(API_DETAIL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
    })
    .then(res => res.json())
    .then(res => console.log("DETAIL OK", res))
    .catch(err => console.log("DETAIL ERROR", err));
}

/* =========================================
   TOTAL
========================================= */

function getTotalModal(){
    return sales.reduce((a,b) => a + (b.total_modal || 0), 0);
}

function getTotalOmset(){
    return sales.reduce((a,b) => a + (b.total_jual || 0), 0);
}

function getTotalProfit(){
    return sales.reduce((a,b) => a + (b.profit || 0), 0);
}

/* =========================================
   CLOSE STORE
========================================= */

function closeStore(){

    if(sales.length === 0){
        alert("Belum ada transaksi");
        return;
    }

    const summary = {
        tanggal: new Date().toLocaleString(),
        total_penjualan: sales.length,
        total_modal: getTotalModal(),
        total_harga_jual: getTotalOmset(),
        total_profit: getTotalProfit(),

        saldo_fazzpay: saldo.fazzpay,
        saldo_kuota: saldo.kuota,
        saldo_pulsa: saldo.pulsa
    };

    fetch(API_SUMMARY, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(summary)
    })
    .then(res => {
        if(res.ok){
            alert("Summary terkirim");

            sales = [];
            saveData();
            render();
        }
    })
    .catch(err => console.log(err));
}

/* =========================================
   DELETE SALE
========================================= */

function hapusPenjualan(index){
    sales.splice(index, 1);
    saveData();
    render();
}

/* =========================================
   RENDER DASHBOARD
========================================= */

function renderDashboard(){

    document.getElementById("fazz").innerText = rupiah(saldo.fazzpay);
    document.getElementById("kuota").innerText = rupiah(saldo.kuota);
    document.getElementById("pulsa").innerText = rupiah(saldo.pulsa);

    document.getElementById("totalSales").innerText = sales.length;
    document.getElementById("dashboardModal").innerText = rupiah(getTotalModal());
    document.getElementById("dashboardProfit").innerText = rupiah(getTotalProfit());
    document.getElementById("dashboardOmset").innerText = rupiah(getTotalOmset());
}

/* =========================================
   RENDER SALES
========================================= */

function renderSales(){

    const list = document.getElementById("salesList");
    let html = "";

    sales.forEach((item,i) => {

        html += `
        <div class="item">
            <b>${item.nama}</b><br>
            ${item.kategori}<br>
            Qty: ${item.qty}<br>
            Modal: ${rupiah(item.modal)}<br>
            Jual: ${rupiah(item.jual)}<br>
            Profit: ${rupiah(item.profit)}<br><br>

            <button onclick="hapusPenjualan(${i})">Hapus</button>
        </div>`;
    });

    list.innerHTML = html || "<div class='item'>Belum ada transaksi</div>";

    document.getElementById("salesCount").innerText = sales.length;
    document.getElementById("totalModal").innerText = rupiah(getTotalModal());
    document.getElementById("totalProfit").innerText = rupiah(getTotalProfit());
    document.getElementById("totalOmset").innerText = rupiah(getTotalOmset());
}

/* =========================================
   RENDER SALDO HISTORY
========================================= */

function renderSaldoHistory(){

    const el = document.getElementById("saldoHistoryList");
    let html = "";

    saldoHistory.slice().reverse().forEach(i => {
        html += `
        <div class="item">
            <b>${i.jenis.toUpperCase()}</b><br>
            ${i.waktu}<br>
            + ${rupiah(i.nominal)}
        </div>`;
    });

    el.innerHTML = html || "<div class='item'>Belum ada riwayat</div>";
}

/* =========================================
   RENDER ALL
========================================= */

function render(){
    renderDashboard();
    renderSales();
    renderSaldoHistory();
}

/* =========================================
   INIT
========================================= */

render();