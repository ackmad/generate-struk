/**
 * RECEIPT GENERATOR LOGIC (Neo-Brutalism Edition)
 * - Strict Money Mode
 * - Auto Calculate Subtotals
 * - IDR Currency Formatting with Neo Styling Hooks
 * - Mobile Zoom Modal Logic
 */

// --- STATE MANAGEMENT ---
const state = {
    items: [],
    visibility: {
        header: true,
        trans: true,
        items: true,
        summary: true,
        footer: true,
        barcode: true
    }
};

// --- DOM ELEMENTS ---
const form = document.getElementById('invoiceForm');
const itemsContainer = document.getElementById('itemsContainer');
const btnAddItem = document.getElementById('btnAddItem');
const btnDownload = document.getElementById('btnDownload');
const btnToday = document.getElementById('btnToday');
const barcodeInput = document.getElementById('barcodeValue');

// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    // Add default items
    addDefaultItems();

    // Set default date
    setTodayDate();

    // Attach global listeners
    form.addEventListener('input', handleInput);

    // Button Listeners
    if (btnAddItem) btnAddItem.addEventListener('click', () => addItem());
    if (btnDownload) btnDownload.addEventListener('click', downloadPNG);
    if (btnToday) btnToday.addEventListener('click', setTodayDate);

    // Visibility Toggles (Updated Class)
    document.querySelectorAll('.btn-icon-eye').forEach(btn => {
        btn.addEventListener('click', toggleVisibility);
    });

    // MODAL LOGIC FOR MOBILE ZOOM
    const btnZoom = document.getElementById('btnZoomPreview');
    const btnCloseModal = document.getElementById('btnCloseModal');
    const modal = document.getElementById('previewModal');

    if (btnZoom && modal) {
        btnZoom.addEventListener('click', () => {
            // Clone receipt to modal to avoid moving the original DOM
            const receipt = document.getElementById('receiptPreview');
            if (receipt) {
                const receiptClone = receipt.cloneNode(true);
                // Reset transform on clone so it behaves naturally in modal
                // The modal wrapper handles scaling
                const container = document.getElementById('modalReceiptContainer');
                container.innerHTML = '';
                container.appendChild(receiptClone);
                modal.classList.remove('hidden');
            }
        });
    }

    if (btnCloseModal && modal) {
        btnCloseModal.addEventListener('click', () => {
            modal.classList.add('hidden');
        });
    }

    if (modal) {
        modal.addEventListener('click', (e) => {
            // Close if clicked on overlay background
            if (e.target === modal) modal.classList.add('hidden');
        });
    }

    // Initial render
    updatePreview();
    updateBarcode();
});

// --- CORE FUNCTIONS ---

function handleInput(e) {
    if (e.target.closest('.item-row')) {
        updateItemsFromDOM();
    }
    if (e.target.id === 'barcodeValue') {
        updateBarcode();
    }
    updatePreview();
}

function toggleVisibility(e) {
    const btn = e.currentTarget;
    const targetId = btn.dataset.target;
    const targetEl = document.getElementById(targetId);
    if (targetEl) {
        targetEl.classList.toggle('hidden');
        btn.classList.toggle('active');
    }
}

function updateItemsFromDOM() {
    state.items = [];
    const rows = itemsContainer.querySelectorAll('.item-row');
    rows.forEach(row => {
        const qty = parseFloat(row.querySelector('.i-qty').value) || 0;
        const name = row.querySelector('.i-name').value;
        const val = parseFloat(row.querySelector('.i-val').value) || 0;

        state.items.push({ qty, name, val });
    });
}

function addItem(data = { qty: '1', name: '', val: '' }) {
    const div = document.createElement('div');
    div.className = 'item-row';
    // Mobile-Optimized Structure: Name on top, Qty|Price on bottom
    div.innerHTML = `
        <div style="margin-bottom:8px;">
            <input type="text" class="i-name neo-input" placeholder="Nama Barang" value="${data.name}" style="width:100%;">
        </div>
        <div class="item-edit-row">
            <input type="number" class="i-qty neo-input" placeholder="Qty" value="${data.qty}" style="width:80px;">
            <input type="number" class="i-val neo-input" placeholder="Harga (@)" value="${data.val}" style="flex:1;">
        </div>
        <button type="button" class="btn-delete-brutal" onclick="this.closest('.item-row').remove(); updateItemsFromDOM(); updatePreview();">HAPUS</button>
    `;
    itemsContainer.appendChild(div);
    updateItemsFromDOM();
}

function addDefaultItems() {
    addItem({ qty: '2', name: 'NASI GORENG SPESIAL', val: '25000' });
    addItem({ qty: '1', name: 'ES TEH MANIS', val: '5000' });
}

function setTodayDate() {
    const date = new Date();
    document.getElementById('invoiceDate').valueAsDate = date;
    updatePreview();
}

function updateBarcode() {
    if (!barcodeInput) return;
    const val = barcodeInput.value || 'STRUK';
    try {
        JsBarcode("#barcodeSVG", val, {
            format: "CODE128", displayValue: false, height: 40, margin: 0, width: 2, background: "transparent", lineColor: "#000"
        });
        document.getElementById('rBarcodeText').textContent = val;
    } catch (e) { }
}

// --- PREVIEW RENDERER (INDONESIAN FORMAT) ---

function updatePreview() {
    // 1. Header
    syncText('shopName', 'rShopName', 'NAMA TOKO');
    syncText('shopAddress1', 'rShopAdd1', 'Alamat Toko');
    syncText('shopAddress2', 'rShopAdd2', 'Kontak Toko');

    // 2. Trans Info
    const invNum = document.getElementById('invoiceNumber').value || '#INV';
    const custName = document.getElementById('customerName').value || 'Pelanggan';
    document.getElementById('rTransDetails').textContent = `${invNum} | ${custName}`;

    // Date
    const dVal = document.getElementById('invoiceDate').value;
    if (dVal) {
        const dObj = new Date(dVal);
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        document.getElementById('rDate').textContent = dObj.toLocaleDateString('id-ID', options).toUpperCase();
    }

    // 3. Items Rendering
    const listContainer = document.getElementById('rItemsList');
    listContainer.innerHTML = '';

    let subtotal = 0;

    state.items.forEach(item => {
        const lineTotal = item.qty * item.val;
        subtotal += lineTotal;

        const div = document.createElement('div');
        div.style.marginBottom = '8px';
        div.style.fontFamily = 'VT323, monospace';
        div.innerHTML = `
            <div style="font-weight:bold; text-transform:uppercase; margin-bottom:2px;">${item.name}</div>
            <div style="display:flex; justify-content:space-between; border-bottom:1px dashed #eee; padding-bottom:2px;">
                <span>${item.qty} x ${formatCurrency(item.val)}</span>
                <span>${formatCurrency(lineTotal)}</span>
            </div>
        `;
        listContainer.appendChild(div);
    });

    // 4. Financials
    document.getElementById('rSubtotal').textContent = formatCurrency(subtotal);

    // Tax Logic
    const taxPercent = parseFloat(document.getElementById('taxPercent').value) || 0;
    const discount = parseFloat(document.getElementById('discountValue').value) || 0;

    let taxAmount = 0;
    if (taxPercent > 0) {
        taxAmount = (subtotal - discount) * (taxPercent / 100);
        if (taxAmount < 0) taxAmount = 0;
    }

    const finalTotal = subtotal - discount + taxAmount;

    document.getElementById('rTotal').textContent = formatCurrency(finalTotal);

    // Extras Render
    const extraContainer = document.getElementById('rExtraCostsContainer');
    extraContainer.innerHTML = '';

    if (discount > 0) {
        extraContainer.innerHTML += `
            <div class="summary-row">
                <span>DISKON:</span>
                <span>-${formatCurrency(discount)}</span>
            </div>
         `;
    }
    if (taxAmount > 0) {
        extraContainer.innerHTML += `
            <div class="summary-row">
                <span>PPN (${taxPercent}%):</span>
                <span>${formatCurrency(taxAmount)}</span>
            </div>
         `;
    }

    // Payment & Cashier
    const payMethod = document.getElementById('paymentMethod').value;
    document.getElementById('rPaymentMethod').textContent = payMethod;

    syncText('cashierName', 'rCashier', 'KASIR');
    syncText('footerMessage', 'rFooterMsg', '');
}

function syncText(inputId, targetId, defaultText) {
    const el = document.getElementById(inputId);
    const target = document.getElementById(targetId);
    if (el && target) {
        target.textContent = el.value || defaultText;
    }
}

function formatCurrency(num) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(num).replace('Rp', 'Rp ');
}

// --- DOWNLOAD ---
function downloadPNG() {
    const element = document.getElementById('receiptPreview');
    const btn = document.getElementById('btnDownload');
    const originalText = btn.innerText;
    btn.innerText = 'MEMPROSES...';
    btn.disabled = true;

    document.fonts.ready.then(() => {
        html2canvas(element, {
            scale: 3,
            backgroundColor: '#ffffff',
            useCORS: true,
            logging: false
        }).then(canvas => {
            const link = document.createElement('a');
            link.download = `Struk-${Date.now()}.png`;
            link.href = canvas.toDataURL('image/png');
            link.click();
            btn.innerText = originalText;
            btn.disabled = false;
        }).catch(err => {
            console.error(err);
            btn.innerText = 'GAGAL';
            setTimeout(() => { btn.innerText = originalText; btn.disabled = false; }, 2000);
        });
    });
}
