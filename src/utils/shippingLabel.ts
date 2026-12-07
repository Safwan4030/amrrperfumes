import { Order } from '../types';
import { formatOrderId } from './helpers';

const CODE128_PATTERNS: string[] = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
  '114131', '311141', '411131', '211412', '211214', '211232', '2331112'
];

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function generateCode128BSvg(rawText: string, height = 44): string {
  const sanitized = (rawText || 'AMRR')
    .split('')
    .map((ch) => {
      const code = ch.charCodeAt(0);
      return code >= 32 && code <= 126 ? ch : '-';
    })
    .join('')
    .slice(0, 32);

  const codes: number[] = [104]; // Start Code B
  let checksum = 104;

  for (let i = 0; i < sanitized.length; i++) {
    const val = sanitized.charCodeAt(i) - 32;
    codes.push(val);
    checksum += val * (i + 1);
  }

  codes.push(checksum % 103);
  codes.push(106); // Stop pattern

  const quietZone = 8;
  let x = quietZone;
  const rects: string[] = [];

  for (const code of codes) {
    const pattern = CODE128_PATTERNS[code] || CODE128_PATTERNS[0];
    for (let i = 0; i < pattern.length; i++) {
      const width = Number(pattern[i]);
      const isBar = i % 2 === 0;
      if (isBar) {
        rects.push(`<rect x="${x}" y="0" width="${width}" height="${height}" fill="#000"/>`);
      }
      x += width;
    }
  }

  const totalWidth = x + quietZone;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidth} ${height}" preserveAspectRatio="none" style="width:100%;height:${height}px;display:block;shape-rendering:crispEdges;">${rects.join('')}</svg>`;
}

export interface A6LabelData {
  orderIdFormatted: string;
  awbOrRef: string;
  hasRealAwb: boolean;
  barcodeSvg: string;
  paymentBadge: string;
  isCod: boolean;
  totalAmountFormatted: string;
  createdDate: string;
  pickupWarehouse: string;
  customerName: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  items: { name: string; size: string; qty: number }[];
  totalQty: number;
  weightGrams: number;
  giftWrapped: boolean;
  giftMessage: string;
}

export function buildA6LabelData(order: Order, fallbackPickupWarehouse = 'amrrparfumes'): A6LabelData {
  const orderIdFormatted = formatOrderId(order.id);
  const hasRealAwb = Boolean(order.awbNumber && order.awbNumber.trim());
  const awbOrRef = hasRealAwb ? order.awbNumber!.trim() : orderIdFormatted;
  const isCod = String(order.paymentMethod || '').toLowerCase().includes('cod');
  const totalAmountNum = Number(order.totalAmount) || 0;
  const totalAmountFormatted = `&#8377;${totalAmountNum.toLocaleString('en-IN')}`;
  const items = (order.items || []).map((item) => ({
    name: item.product?.name || 'AMRR Perfume',
    size: item.selectedSize || '50 ml',
    qty: Number(item.quantity) || 1
  }));
  const totalQty = items.reduce((sum, i) => sum + i.qty, 0) || 1;
  const weightGrams = Math.max(500, totalQty * 450);

  return {
    orderIdFormatted,
    awbOrRef,
    hasRealAwb,
    barcodeSvg: generateCode128BSvg(awbOrRef, 42),
    paymentBadge: isCod ? `COD • COLLECT ${totalAmountFormatted}` : 'PREPAID',
    isCod,
    totalAmountFormatted,
    createdDate: order.createdAt || '',
    pickupWarehouse: order.delhiveryPickupLocation?.trim() || fallbackPickupWarehouse || 'amrrparfumes',
    customerName: order.shippingDetails?.fullName || 'Customer',
    address: order.shippingDetails?.address || '',
    city: order.shippingDetails?.city || '',
    state: order.shippingDetails?.state || '',
    pincode: order.shippingDetails?.pincode || '',
    phone: order.shippingDetails?.phone || '',
    items,
    totalQty,
    weightGrams,
    giftWrapped: Boolean(order.giftWrapped),
    giftMessage: order.giftMessage || ''
  };
}

export function buildA6ShippingLabelHtml(orders: Order[], fallbackPickupWarehouse = 'amrrparfumes'): string {
  const sheets = orders.map((order, idx) => {
    const d = buildA6LabelData(order, fallbackPickupWarehouse);
    const itemsRows = d.items
      .map(
        (item) => `
          <tr>
            <td class="item-name">${escapeHtml(item.name)}</td>
            <td class="item-size">${escapeHtml(item.size)}</td>
            <td class="item-qty">${item.qty}</td>
          </tr>
        `
      )
      .join('');

    return `
      <section class="a6-sheet ${idx < orders.length - 1 ? 'page-break' : ''}">
        <!-- Top Brand + Courier + Payment Header -->
        <div class="top-bar">
          <div class="brand-col">
            <div class="brand-name">AMRR PERFUMES</div>
            <div class="brand-sub">EXTRAIT DE PARFUM</div>
          </div>
          <div class="courier-col">
            <div class="courier-tag">DELHIVERY EXPRESS</div>
            <div class="pay-badge ${d.isCod ? 'pay-cod' : 'pay-prepaid'}">${d.paymentBadge}</div>
          </div>
        </div>

        <!-- Scannable AWB / Order Barcode -->
        <div class="barcode-box">
          <div class="barcode-label">${d.hasRealAwb ? 'DELHIVERY AWB' : 'ORDER REFERENCE (AWB PENDING)'}</div>
          <div class="barcode-svg">${d.barcodeSvg}</div>
          <div class="barcode-text">${escapeHtml(d.awbOrRef)}</div>
        </div>

        <!-- Routing Pincode & Destination Strip -->
        <div class="routing-strip">
          <div class="pin-box">
            <span class="meta-label">DEST PINCODE</span>
            <span class="pin-value">${escapeHtml(d.pincode || '—')}</span>
          </div>
          <div class="dest-box">
            <span class="meta-label">ROUTING CITY / STATE</span>
            <span class="dest-value">${escapeHtml([d.city, d.state].filter(Boolean).join(', ') || 'India')}</span>
          </div>
        </div>

        <!-- Ship To Recipient Block -->
        <div class="deliver-box">
          <div class="section-label">DELIVER TO:</div>
          <div class="recipient-name">${escapeHtml(d.customerName)}</div>
          <div class="recipient-address">${escapeHtml(d.address)}</div>
          <div class="recipient-city">
            ${escapeHtml([d.city, d.state].filter(Boolean).join(', '))}${d.pincode ? ` - <strong>${escapeHtml(d.pincode)}</strong>` : ''}
          </div>
          <div class="recipient-phone">Phone: <strong>${escapeHtml(d.phone || '—')}</strong></div>
        </div>

        <!-- Items & Package Specs -->
        <div class="items-box">
          <div class="items-head">
            <span>ORDER: <strong>${escapeHtml(d.orderIdFormatted)}</strong></span>
            <span>DATE: ${escapeHtml(d.createdDate)}</span>
          </div>
          <table class="items-table">
            <thead>
              <tr>
                <th>Fragrance</th>
                <th style="width:18mm;">Size</th>
                <th style="width:10mm;text-align:center;">Qty</th>
              </tr>
            </thead>
            <tbody>
              ${itemsRows}
            </tbody>
          </table>
          ${
            d.giftWrapped || d.giftMessage
              ? `<div class="gift-note"><strong>GIFT ORDER:</strong> ${escapeHtml(d.giftMessage || 'Include signature gift wrap')}</div>`
              : ''
          }
          <div class="pkg-specs">
            <span>WT: <strong>${d.weightGrams}g</strong></span>
            <span>DIM: <strong>10&times;10&times;15 cm</strong></span>
            <span>HSN: <strong>330300</strong></span>
            <span>QTY: <strong>${d.totalQty}</strong></span>
          </div>
        </div>

        <!-- Fragile & Return Footer -->
        <div class="fragile-bar">FRAGILE &bull; GLASS PERFUME BOTTLE &bull; HANDLE WITH CARE</div>
        <div class="footer-box">
          <div><strong>SHIPPED FROM / RETURN TO:</strong> AMRR PERFUMES (Warehouse: ${escapeHtml(d.pickupWarehouse)})</div>
          <div>Concierge WhatsApp: +91 85901 10720 &bull; amrrparfumes@gmail.com</div>
        </div>
      </section>
    `;
  });

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AMRR Perfumes A6 Shipping Label</title>
  <style>
    @page {
      size: A6 portrait;
      margin: 3mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
      color: #000;
      background: #fff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .a6-sheet {
      width: 99mm;
      height: 142mm;
      margin: 0 auto;
      border: 1.5px solid #000;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      overflow: hidden;
      background: #fff;
    }
    .page-break {
      page-break-after: always;
      break-after: page;
    }
    .top-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 2.5mm 3mm;
      border-bottom: 1.5px solid #000;
    }
    .brand-name {
      font-size: 13px;
      font-weight: 900;
      letter-spacing: 1.5px;
      line-height: 1.1;
    }
    .brand-sub {
      font-size: 7.5px;
      font-weight: 700;
      letter-spacing: 1px;
      color: #333;
      margin-top: 1px;
    }
    .courier-col {
      text-align: right;
    }
    .courier-tag {
      font-size: 8.5px;
      font-weight: 800;
      letter-spacing: 0.6px;
      margin-bottom: 2px;
    }
    .pay-badge {
      display: inline-block;
      font-size: 8.5px;
      font-weight: 900;
      padding: 1.5px 5px;
      border-radius: 2px;
      letter-spacing: 0.4px;
    }
    .pay-prepaid {
      background: #000;
      color: #fff;
    }
    .pay-cod {
      background: #fff;
      color: #000;
      border: 1.5px solid #000;
    }
    .barcode-box {
      padding: 2mm 3mm;
      border-bottom: 1.5px solid #000;
      text-align: center;
    }
    .barcode-label {
      font-size: 7.5px;
      font-weight: 800;
      letter-spacing: 0.8px;
      color: #444;
      margin-bottom: 1.5mm;
    }
    .barcode-svg {
      max-width: 82mm;
      margin: 0 auto;
    }
    .barcode-text {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 10.5px;
      font-weight: 800;
      letter-spacing: 1.2px;
      margin-top: 1.5mm;
    }
    .routing-strip {
      display: flex;
      border-bottom: 1.5px solid #000;
      background: #f5f5f5;
    }
    .pin-box {
      width: 36mm;
      padding: 1.8mm 3mm;
      border-right: 1px solid #000;
    }
    .dest-box {
      flex: 1;
      padding: 1.8mm 3mm;
    }
    .meta-label {
      display: block;
      font-size: 7px;
      font-weight: 800;
      color: #444;
      letter-spacing: 0.5px;
    }
    .pin-value {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 14px;
      font-weight: 900;
      line-height: 1.15;
    }
    .dest-value {
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      line-height: 1.2;
      display: block;
      margin-top: 1px;
    }
    .deliver-box {
      padding: 2.5mm 3mm;
      border-bottom: 1.5px solid #000;
    }
    .section-label {
      font-size: 7.5px;
      font-weight: 800;
      letter-spacing: 0.8px;
      color: #444;
      margin-bottom: 1mm;
    }
    .recipient-name {
      font-size: 12px;
      font-weight: 900;
      line-height: 1.2;
      margin-bottom: 1mm;
    }
    .recipient-address {
      font-size: 9.5px;
      line-height: 1.3;
      color: #111;
      word-break: break-word;
    }
    .recipient-city {
      font-size: 9.5px;
      line-height: 1.3;
      margin-top: 1mm;
    }
    .recipient-phone {
      font-size: 9.5px;
      margin-top: 1.2mm;
    }
    .items-box {
      padding: 2mm 3mm;
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .items-head {
      display: flex;
      justify-content: space-between;
      font-size: 8px;
      margin-bottom: 1.5mm;
      color: #222;
    }
    .items-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 8.5px;
    }
    .items-table th {
      text-align: left;
      font-size: 7.5px;
      text-transform: uppercase;
      border-top: 1px solid #000;
      border-bottom: 1px solid #000;
      padding: 1mm 0.8mm;
      background: #f5f5f5;
    }
    .items-table td {
      padding: 1mm 0.8mm;
      border-bottom: 1px solid #e5e7eb;
      vertical-align: top;
    }
    .item-name {
      font-weight: 700;
    }
    .item-qty {
      text-align: center;
      font-weight: 700;
    }
    .gift-note {
      font-size: 7.5px;
      border: 1px dashed #000;
      padding: 1mm 1.5mm;
      margin-top: 1.5mm;
    }
    .pkg-specs {
      display: flex;
      justify-content: space-between;
      font-size: 7.8px;
      border-top: 1px solid #ccc;
      padding-top: 1.5mm;
      margin-top: auto;
    }
    .fragile-bar {
      background: #000;
      color: #fff;
      text-align: center;
      font-size: 8px;
      font-weight: 900;
      letter-spacing: 0.7px;
      padding: 1.3mm 2mm;
    }
    .footer-box {
      padding: 1.8mm 3mm;
      font-size: 7.5px;
      line-height: 1.35;
      color: #222;
      background: #fafafa;
    }
    @media screen {
      body {
        background: #f3f4f6;
        padding: 16px;
      }
      .a6-sheet {
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.12);
        margin-bottom: 16px;
      }
    }
  </style>
</head>
<body>
  ${sheets.join('\n')}
</body>
</html>`;
}

export function printA6ShippingLabels(orders: Order[], fallbackPickupWarehouse = 'amrrparfumes'): void {
  if (!orders.length) return;
  const html = buildA6ShippingLabelHtml(orders, fallbackPickupWarehouse);

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';

  document.body.appendChild(iframe);

  const cleanup = () => {
    setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 1500);
  };

  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      cleanup();
    }
  };

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (doc) {
    doc.open();
    doc.write(html);
    doc.close();
  } else {
    iframe.srcdoc = html;
  }
}

export function downloadA6ShippingLabelsHtml(orders: Order[], fallbackPickupWarehouse = 'amrrparfumes'): void {
  if (!orders.length) return;
  const html = buildA6ShippingLabelHtml(orders, fallbackPickupWarehouse);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const fileName =
    orders.length === 1
      ? `AMRR-A6-Label-${formatOrderId(orders[0].id)}.html`
      : `AMRR-A6-Labels-${orders.length}-Orders.html`;

  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
