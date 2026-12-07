import React from 'react';
import { Reorder, useDragControls } from 'framer-motion';
import { Edit, Trash2 } from 'lucide-react';
import { Product } from '../types';
import { Currency, formatPrice } from '../utils/helpers';
import { isProductSignatureScent } from '../lib/firebase';

interface SortableProductRowProps {
  product: Product;
  positionIndex: number;
  currency: Currency;
  isDragging: boolean;
  isConfirmingDelete: boolean;
  onPrepareDrag: () => void;
  onDragStart: (productId: string) => void;
  onDragEnd: () => void;
  onTogglePublish: (product: Product) => void;
  onToggleSignatureScent: (product: Product) => void;
  onEdit: (product: Product) => void;
  onRequestDelete: (productId: string) => void;
  onConfirmDelete: (productId: string) => void;
  onCancelDelete: () => void;
}

export const SortableProductRow: React.FC<SortableProductRowProps> = ({
  product,
  positionIndex,
  currency,
  isDragging,
  isConfirmingDelete,
  onPrepareDrag,
  onDragStart,
  onDragEnd,
  onTogglePublish,
  onToggleSignatureScent,
  onEdit,
  onRequestDelete,
  onConfirmDelete,
  onCancelDelete,
}) => {
  const dragControls = useDragControls();
  const isSignature = isProductSignatureScent(product);

  return (
    <Reorder.Item
      as="div"
      value={product}
      dragListener={false}
      dragControls={dragControls}
      onDragStart={() => onDragStart(product.id)}
      onDragEnd={onDragEnd}
      whileDrag={{
        scale: 1.015,
        boxShadow: '0 14px 32px -8px rgba(0, 0, 0, 0.18)',
        zIndex: 50,
      }}
      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
      layout="position"
      className={`relative bg-white border-b border-gray-200 last:border-b-0 transition-colors select-none ${
        isDragging
          ? 'bg-neutral-50 ring-2 ring-black/20 rounded-xl shadow-lg z-40'
          : 'hover:bg-gray-50/80'
      }`}
    >
      <div className="p-3 flex flex-col lg:grid lg:grid-cols-[80px_minmax(175px,2fr)_minmax(115px,1fr)_85px_115px_112px_78px_112px] lg:items-center gap-2.5">
        {/* Top / Left Group on Mobile: Drag Handle + Order # + Photo + Name */}
        <div className="flex items-center gap-2.5 lg:contents">
          {/* Drag Handle (☰) + Position Badge */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              aria-label={`Drag ${product.name} to reorder`}
              title="Drag to reorder"
              onPointerDown={(e) => {
                e.preventDefault();
                onPrepareDrag();
                dragControls.start(e);
              }}
              className="touch-none select-none cursor-grab active:cursor-grabbing w-9 h-9 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 hover:border-gray-300 active:bg-black active:text-white active:border-black text-gray-600 flex items-center justify-center text-base leading-none font-bold transition-colors flex-shrink-0"
            >
              <span aria-hidden="true">☰</span>
            </button>
            <span className="w-7 text-center font-mono text-[11px] font-bold text-gray-500 bg-gray-100 border border-gray-200 rounded px-1 py-0.5">
              #{positionIndex + 1}
            </span>
          </div>

          {/* Photo + Product Name & Badges */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-12 h-12 rounded-lg bg-gray-50 border border-gray-200 overflow-hidden flex-shrink-0 flex items-center justify-center p-1">
              <img
                src={product.image}
                alt={product.name}
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-contain pointer-events-none"
              />
            </div>
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-bold text-black text-sm">{product.name}</span>
                {isSignature && (
                  <span className="px-1.5 py-0.2 text-[9px] bg-black text-white font-bold rounded">
                    Signature
                  </span>
                )}
                {product.isBestSeller && (
                  <span className="px-1.5 py-0.2 text-[9px] bg-amber-100 text-amber-900 font-bold rounded">
                    Bestseller
                  </span>
                )}
                {product.isNewArrival && (
                  <span className="px-1.5 py-0.2 text-[9px] bg-blue-100 text-blue-900 font-bold rounded">
                    New
                  </span>
                )}
                {product.isLimitedEdition && (
                  <span className="px-1.5 py-0.2 text-[9px] bg-purple-100 text-purple-900 font-bold rounded">
                    Limited
                  </span>
                )}
              </div>
              <span className="text-[11px] text-gray-500 block font-normal truncate">
                {product.subtitle}
              </span>
            </div>
          </div>
        </div>

        {/* Category & Accord */}
        <div className="flex items-center justify-between lg:block pl-11 lg:pl-0">
          <div className="flex flex-wrap items-center gap-1.5 lg:block">
            <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-gray-100 text-gray-800 border border-gray-200 inline-block">
              {product.category}
            </span>
            {product.family && (
              <span className="text-[10px] text-gray-500 lg:block lg:mt-1 font-medium">
                {product.family}
              </span>
            )}
          </div>

          {/* Mobile-only compact price */}
          <div className="lg:hidden text-right">
            <div className="font-bold text-black text-sm">
              {formatPrice(product.price50ml, currency)}
            </div>
            {Boolean(product.originalPrice50ml && product.originalPrice50ml > product.price50ml) && (
              <span className="text-[10px] text-gray-400 line-through block">
                {formatPrice(product.originalPrice50ml!, currency)}
              </span>
            )}
          </div>
        </div>

        {/* Desktop 50ml Price */}
        <div className="hidden lg:block">
          <div className="font-bold text-black text-sm">
            {formatPrice(product.price50ml, currency)}
          </div>
          {Boolean(product.originalPrice50ml && product.originalPrice50ml > product.price50ml) && (
            <span className="text-[10px] text-gray-400 line-through block">
              {formatPrice(product.originalPrice50ml!, currency)}
            </span>
          )}
        </div>

        {/* Inventory Stock, Visibility & Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pl-11 lg:pl-0 lg:contents">
          <div className="flex items-center gap-2 lg:contents">
            {/* Stock */}
            <div>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 ${
                  product.stockQuantity <= 0
                    ? 'bg-red-50 text-red-700 border border-red-200'
                    : product.stockQuantity < 10
                      ? 'bg-amber-50 text-amber-800 border border-amber-200'
                      : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    product.stockQuantity <= 0
                      ? 'bg-red-600'
                      : product.stockQuantity < 10
                        ? 'bg-amber-600'
                        : 'bg-emerald-600'
                  }`}
                />
                {product.stockQuantity > 0 ? `${product.stockQuantity} in stock` : 'Out of Stock'}
              </span>
            </div>

            {/* Signature Scents On/Off Toggle */}
            <div>
              <button
                type="button"
                role="switch"
                aria-checked={isSignature}
                aria-label={`${isSignature ? 'Remove' : 'Add'} ${product.name} ${isSignature ? 'from' : 'to'} Signature Scents`}
                onClick={() => onToggleSignatureScent(product)}
                title={
                  isSignature
                    ? 'In Signature Scents — click to remove from Signature Scents'
                    : 'Not in Signature Scents — click to add to Signature Scents'
                }
                className={`inline-flex items-center gap-2 px-2 py-1 rounded-full border text-[11px] font-bold transition-colors cursor-pointer ${
                  isSignature
                    ? 'bg-black/5 border-black/30 text-black hover:bg-black/10'
                    : 'bg-gray-100 border-gray-300 text-gray-500 hover:bg-gray-200'
                }`}
              >
                <span className="lg:hidden text-[10px] font-semibold">Signature</span>
                <span
                  className={`relative inline-flex h-4 w-7 flex-shrink-0 items-center rounded-full transition-colors ${
                    isSignature ? 'bg-black' : 'bg-gray-300'
                  }`}
                >
                  <span
                    className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform ${
                      isSignature ? 'translate-x-3.5' : 'translate-x-0.5'
                    }`}
                  />
                </span>
                <span className={`text-[10px] font-bold uppercase tracking-wide ${isSignature ? 'text-black' : 'text-gray-500'}`}>
                  {isSignature ? 'ON' : 'OFF'}
                </span>
              </button>
            </div>

            {/* Visibility */}
            <div>
              <button
                type="button"
                onClick={() => onTogglePublish(product)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  product.isPublished === false
                    ? 'bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-300'
                    : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                }`}
                title={
                  product.isPublished === false
                    ? 'Currently hidden. Click to publish on public storefront'
                    : 'Currently published. Click to hide from public storefront'
                }
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    product.isPublished === false ? 'bg-gray-400' : 'bg-emerald-600'
                  }`}
                />
                {product.isPublished === false ? 'Hidden' : 'Live'}
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onEdit(product)}
              className="px-3 py-1.5 bg-black text-white rounded-lg text-xs font-bold hover:bg-gray-800 transition-colors flex items-center gap-1 cursor-pointer shadow-sm"
            >
              <Edit className="w-3.5 h-3.5" /> Edit
            </button>

            {isConfirmingDelete ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onConfirmDelete(product.id)}
                  className="px-2 py-1 bg-red-600 text-white rounded text-[10px] font-bold hover:bg-red-700 cursor-pointer"
                >
                  Delete
                </button>
                <button
                  type="button"
                  onClick={onCancelDelete}
                  className="px-2 py-1 bg-gray-200 text-gray-800 rounded text-[10px] font-bold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onRequestDelete(product.id)}
                title="Delete perfume from catalog"
                className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </Reorder.Item>
  );
};
