import React from 'react';
import { motion } from 'framer-motion';
import { X, Printer, Download } from 'lucide-react';
import { Order } from '../types';
import {
  buildA6LabelData,
  printA6ShippingLabels,
  downloadA6ShippingLabelsHtml
} from '../utils/shippingLabel';

interface ShippingLabelModalProps {
  orders: Order[];
  pickupWarehouse?: string;
  onClose: () => void;
}

export const ShippingLabelModal: React.FC<ShippingLabelModalProps> = ({
  orders,
  pickupWarehouse = 'amrrparfumes',
  onClose
}) => {
  if (!orders || orders.length === 0) return null;

  const isBatch = orders.length > 1;

  return (
    <div className="fixed inset-0 z-70 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        className="relative w-full max-w-2xl bg-gray-100 text-black rounded-2xl shadow-2xl border border-gray-300 flex flex-col max-h-[92vh] overflow-hidden"
      >
        {/* Top Controls Header */}
        <div className="bg-white border-b border-gray-200 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="font-bold text-sm sm:text-base text-black flex items-center gap-2">
              <Printer className="w-4 h-4" />
              A6 Shipping Label (105 &times; 148 mm)
            </h4>
            <p className="text-[11px] text-gray-500">
              {isBatch
                ? `${orders.length} thermal A6 labels ready (one per page)`
                : `Ready for 4x6 / A6 thermal printer or Save as PDF`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => downloadA6ShippingLabelsHtml(orders, pickupWarehouse)}
              className="px-3 py-1.5 bg-white text-black border border-gray-300 hover:bg-gray-50 text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Download A6
            </button>
            <button
              onClick={() => printA6ShippingLabels(orders, pickupWarehouse)}
              className="px-3.5 py-1.5 bg-black text-white hover:bg-gray-800 text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              Print A6 {isBatch ? `(${orders.length})` : 'Label'}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-gray-100 text-gray-600 cursor-pointer"
              aria-label="Close A6 shipping label preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live A6 Label Preview Scroll Area */}
        <div className="overflow-y-auto p-4 sm:p-6 space-y-6">
          {orders.map((order) => {
            const d = buildA6LabelData(order, pickupWarehouse);
            return (
              <div
                key={order.id}
                className="mx-auto w-full max-w-[396px] bg-white border-2 border-black shadow-lg flex flex-col justify-between text-black"
                style={{ minHeight: '536px' }}
              >
                {/* Header */}
                <div className="flex items-center justify-between px-3 py-2.5 border-b-2 border-black">
                  <div>
                    <div className="text-sm font-black tracking-widest leading-tight">AMRR PERFUMES</div>
                    <div className="text-[9px] font-bold tracking-wider text-gray-600">EXTRAIT DE PARFUM</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] font-extrabold tracking-wide">DELHIVERY EXPRESS</div>
                    <span
                      className={`inline-block mt-0.5 px-1.5 py-0.5 text-[9px] font-black rounded-sm ${
                        d.isCod ? 'bg-white text-black border border-black' : 'bg-black text-white'
                      }`}
                    >
                      {d.isCod ? `COD • COLLECT ₹${(Number(order.totalAmount) || 0).toLocaleString('en-IN')}` : 'PREPAID'}
                    </span>
                  </div>
                </div>

                {/* Barcode */}
                <div className="px-3 py-2 border-b-2 border-black text-center">
                  <div className="text-[9px] font-extrabold tracking-wider text-gray-500 mb-1">
                    {d.hasRealAwb ? 'DELHIVERY AWB' : 'ORDER REFERENCE (AWB PENDING)'}
                  </div>
                  <div
                    className="max-w-[310px] mx-auto"
                    dangerouslySetInnerHTML={{ __html: d.barcodeSvg }}
                  />
                  <div className="font-mono text-xs font-extrabold tracking-widest mt-1">
                    {d.awbOrRef}
                  </div>
                </div>

                {/* Routing Strip */}
                <div className="flex border-b-2 border-black bg-gray-50">
                  <div className="w-[38%] px-3 py-1.5 border-r border-black">
                    <span className="block text-[8px] font-extrabold text-gray-500 tracking-wider">DEST PINCODE</span>
                    <span className="font-mono text-base font-black leading-tight">{d.pincode || '—'}</span>
                  </div>
                  <div className="flex-1 px-3 py-1.5">
                    <span className="block text-[8px] font-extrabold text-gray-500 tracking-wider">ROUTING CITY / STATE</span>
                    <span className="text-xs font-extrabold uppercase leading-tight block mt-0.5">
                      {[d.city, d.state].filter(Boolean).join(', ') || 'India'}
                    </span>
                  </div>
                </div>

                {/* Deliver To */}
                <div className="px-3 py-2.5 border-b-2 border-black space-y-0.5">
                  <div className="text-[9px] font-extrabold tracking-wider text-gray-500">DELIVER TO:</div>
                  <div className="text-sm font-black leading-snug">{d.customerName}</div>
                  <div className="text-xs text-gray-900 leading-snug break-words">{d.address}</div>
                  <div className="text-xs leading-snug">
                    {[d.city, d.state].filter(Boolean).join(', ')}
                    {d.pincode ? (
                      <>
                        {' - '}
                        <strong>{d.pincode}</strong>
                      </>
                    ) : null}
                  </div>
                  <div className="text-xs pt-0.5">
                    Phone: <strong>{d.phone || '—'}</strong>
                  </div>
                </div>

                {/* Items & Package Details */}
                <div className="px-3 py-2 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <div className="flex items-center justify-between text-[10px] text-gray-700 mb-1.5">
                      <span>
                        ORDER: <strong className="font-mono text-black">{d.orderIdFormatted}</strong>
                      </span>
                      <span>DATE: {d.createdDate}</span>
                    </div>

                    <table className="w-full text-left border-collapse text-[11px]">
                      <thead>
                        <tr className="bg-gray-100 border-y border-black text-[9px] uppercase">
                          <th className="py-1 px-1">Fragrance</th>
                          <th className="py-1 px-1 w-16">Size</th>
                          <th className="py-1 px-1 w-10 text-center">Qty</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {d.items.map((item, idx) => (
                          <tr key={idx}>
                            <td className="py-1 px-1 font-bold">{item.name}</td>
                            <td className="py-1 px-1">{item.size}</td>
                            <td className="py-1 px-1 text-center font-bold">{item.qty}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    {(d.giftWrapped || d.giftMessage) && (
                      <div className="mt-2 p-1.5 border border-dashed border-black text-[10px]">
                        <strong>GIFT ORDER:</strong> {d.giftMessage || 'Include signature gift wrap'}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-[10px] border-t border-gray-300 pt-1.5 mt-auto">
                    <span>WT: <strong>{d.weightGrams}g</strong></span>
                    <span>DIM: <strong>10&times;10&times;15 cm</strong></span>
                    <span>HSN: <strong>330300</strong></span>
                    <span>QTY: <strong>{d.totalQty}</strong></span>
                  </div>
                </div>

                {/* Fragile & Return Footer */}
                <div>
                  <div className="bg-black text-white text-center text-[9px] font-black tracking-wider py-1 px-2">
                    FRAGILE &bull; GLASS PERFUME BOTTLE &bull; HANDLE WITH CARE
                  </div>
                  <div className="bg-gray-50 px-3 py-1.5 text-[9.5px] leading-snug text-gray-800">
                    <div>
                      <strong>SHIPPED FROM / RETURN TO:</strong> AMRR PERFUMES (Warehouse: {d.pickupWarehouse})
                    </div>
                    <div>Concierge WhatsApp: +91 85901 10720 &bull; amrrparfumes@gmail.com</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
};
