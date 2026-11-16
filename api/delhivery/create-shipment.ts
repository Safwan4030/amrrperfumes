import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getDelhiveryToken, getDelhiveryPickupLocation, getDelhiveryPickupCandidates, getDelhiveryBaseUrl } from './config.js';

const isWarehouseMissingError = (msg: string, data: any): boolean => {
  const combined = `${msg || ''} ${data?.rmk || ''} ${data?.error || ''} ${JSON.stringify(data?.packages?.[0]?.remarks || '')}`.toLowerCase();
  return (
    combined.includes('clientwarehouse') ||
    combined.includes('matching query does not exist') ||
    combined.includes('pickup location')
  );
};

const isInsufficientBalanceError = (msg: string, data: any): boolean => {
  const combined = `${msg || ''} ${data?.rmk || ''} ${data?.error || ''} ${JSON.stringify(data?.packages?.[0]?.remarks || '')}`.toLowerCase();
  return (
    combined.includes('insufficient balance') ||
    combined.includes('prepaid client manifest charge') ||
    combined.includes('wallet balance')
  );
};

const buildInsufficientBalanceMessage = (pickupName: string): string =>
  `Pickup warehouse "${pickupName}" is verified, but Delhivery declined shipment creation because your Delhivery One prepaid wallet balance is insufficient. Please recharge your wallet in Delhivery One (Billing → Recharge Wallet) and retry Dispatch.`;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed. Use POST.' });
  }

  try {
    const { order, isTestMode = false, pickupLocation: requestedPickupLocation } = req.body || {};

    if (!order || !order.id || !order.shippingDetails) {
      return res.status(400).json({
        success: false,
        error: 'Invalid order payload. Missing order ID or shipping details.'
      });
    }

    const { shippingDetails, items = [], totalAmount, paymentMethod = 'Prepaid' } = order;
    const cleanPin = String(shippingDetails.pincode || '').replace(/\D/g, '').trim();

    if (!cleanPin || cleanPin.length !== 6) {
      return res.status(400).json({
        success: false,
        error: 'Invalid shipping pincode. A 6-digit valid postal pincode is required for Delhivery shipment creation.'
      });
    }

    const token = getDelhiveryToken();
    const preferredPickup = typeof requestedPickupLocation === 'string' && requestedPickupLocation.trim()
      ? requestedPickupLocation.trim()
      : getDelhiveryPickupLocation();
    const isCod = paymentMethod.toLowerCase().includes('cod');
    const totalQty = items.reduce((sum: number, item: any) => sum + (item.quantity || 1), 0);
    const productsDescription = items.map((i: any) => `${i.product?.name || 'AMRR Fragrance'} 50ml (Qty: ${i.quantity || 1})`).join(', ');

    // Handle Safe Test / Dry-run Mode or Missing Token
    if (isTestMode || !token) {
      const simulatedAwb = `AMRR-DELH-${Math.floor(100000000000 + Math.random() * 900000000000)}`;
      console.log(`[Delhivery Integration] Generated ${isTestMode ? 'Test Mode' : 'Fallback Simulation'} AWB: ${simulatedAwb} for pickup location: "${preferredPickup}"`);

      return res.status(200).json({
        success: true,
        isSimulation: true,
        awbNumber: simulatedAwb,
        orderId: order.id,
        pickupLocation: preferredPickup,
        status: 'Manifested',
        trackingUrl: `https://www.delhivery.com/track/package/${simulatedAwb}`,
        message: !token
          ? `Simulated Delhivery shipment generated. Configure DELHIVERY_API_TOKEN in environment variables for live carrier dispatch.`
          : `Test Mode: Simulated Delhivery shipment successfully created without live carrier dispatch.`,
        raw: {
          simulated: true,
          pickup_location: preferredPickup,
          awb: simulatedAwb,
          created_at: new Date().toISOString()
        }
      });
    }

    // Prepare Official Delhivery B2C Shipment Manifest Payload
    const shipmentData = {
      name: shippingDetails.fullName,
      add: shippingDetails.address,
      pin: cleanPin,
      city: shippingDetails.city,
      state: shippingDetails.state,
      country: 'India',
      phone: String(shippingDetails.phone).replace(/\D/g, '').slice(-10),
      order: order.id,
      payment_mode: isCod ? 'COD' : 'Prepaid',
      return_pin: '',
      return_city: '',
      return_phone: '',
      return_add: '',
      return_state: '',
      return_country: '',
      products_desc: productsDescription.substring(0, 250),
      hsn_code: '330300', // HSN code for perfumes & toilet waters
      cod_amount: isCod ? String(totalAmount || 0) : '0',
      order_date: new Date().toISOString().replace('T', ' ').slice(0, 19),
      total_amount: Number(totalAmount || 0),
      seller_add: 'AMRR Perfumes Logistics Hub',
      seller_name: 'AMRR Perfumes',
      seller_inv: order.id,
      quantity: totalQty || 1,
      waybill: '', // Auto-assigned by Delhivery
      shipment_width: 10,
      shipment_height: 15,
      shipment_length: 10,
      weight: Math.max(500, totalQty * 450), // Standard 450-500g per packaged bottle
      seller_gst_tin: '',
      shipping_mode: 'Express',
      address_type: 'home'
    };

    const baseUrl = getDelhiveryBaseUrl();
    const endpoint = `${baseUrl}/api/cmu/create.json`;
    const pickupCandidates = getDelhiveryPickupCandidates(preferredPickup);
    const attemptedLocations: string[] = [];

    let lastResponseData: any = null;
    let lastErrorMsg = 'Delhivery could not allocate a waybill for this destination or pickup location.';
    let matchedWarehouseMissing = false;

    for (const candidatePickup of pickupCandidates) {
      attemptedLocations.push(candidatePickup);

      const delhiveryPayload = {
        shipments: [shipmentData],
        pickup_location: {
          name: candidatePickup
        }
      };

      // Delhivery expects url-encoded string: format=json&data=<json_string>
      const formBody = new URLSearchParams();
      formBody.append('format', 'json');
      formBody.append('data', JSON.stringify(delhiveryPayload));

      const delhiveryRes = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Authorization': `Token ${token}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: formBody.toString()
      });

      const responseText = await delhiveryRes.text();
      let responseData: any;
      try {
        responseData = JSON.parse(responseText);
      } catch {
        responseData = { rawResponse: responseText };
      }
      lastResponseData = responseData;

      if (!delhiveryRes.ok) {
        const httpErrMsg = responseData?.rmk || responseData?.error || `Delhivery server returned HTTP ${delhiveryRes.status}.`;
        lastErrorMsg = httpErrMsg;
        if (isWarehouseMissingError(httpErrMsg, responseData)) {
          matchedWarehouseMissing = true;
          continue;
        }
        if (isInsufficientBalanceError(httpErrMsg, responseData)) {
          console.log(`[Delhivery] Warehouse "${candidatePickup}" verified; awaiting Delhivery One prepaid wallet recharge.`);
          return res.status(200).json({
            success: false,
            insufficientBalance: true,
            warehouseVerified: true,
            pickupLocation: candidatePickup,
            error: buildInsufficientBalanceMessage(candidatePickup),
            raw: responseData
          });
        }
        console.log(`[Delhivery] Manifest declined for "${candidatePickup}" (HTTP ${delhiveryRes.status}).`);
        return res.status(200).json({
          success: false,
          error: httpErrMsg,
          pickupLocation: candidatePickup,
          raw: responseData
        });
      }

      const packages = responseData?.packages || [];
      const firstPkg = packages[0];
      const waybill = firstPkg?.waybill || responseData?.upload_wbn || '';
      const pkgStatus = firstPkg?.status || (responseData?.success ? 'Success' : 'Failed');

      if (waybill && pkgStatus.toLowerCase() !== 'fail' && pkgStatus.toLowerCase() !== 'failed') {
        console.log(`[Delhivery Integration] Shipment successfully manifested with AWB: ${waybill} for Order: ${order.id} (Pickup: "${candidatePickup}")`);
        return res.status(200).json({
          success: true,
          awbNumber: waybill,
          orderId: order.id,
          pickupLocation: candidatePickup,
          status: 'Manifested',
          trackingUrl: `https://www.delhivery.com/track/package/${waybill}`,
          message: `Delhivery shipment created successfully. Waybill: ${waybill}`,
          packagesCount: responseData?.package_count || 1,
          raw: responseData
        });
      }

      const errorMsg = firstPkg?.remarks?.join(', ') || responseData?.rmk || responseData?.error || 'Delhivery could not allocate a waybill for this destination or pickup location.';
      lastErrorMsg = errorMsg;

      if (isWarehouseMissingError(errorMsg, responseData)) {
        matchedWarehouseMissing = true;
        continue;
      }

      matchedWarehouseMissing = false;

      if (isInsufficientBalanceError(errorMsg, responseData)) {
        console.log(`[Delhivery] Warehouse "${candidatePickup}" verified; awaiting Delhivery One prepaid wallet recharge.`);
        return res.status(200).json({
          success: false,
          insufficientBalance: true,
          warehouseVerified: true,
          pickupLocation: candidatePickup,
          error: buildInsufficientBalanceMessage(candidatePickup),
          raw: responseData
        });
      }

      console.log(`[Delhivery] Manifest declined for "${candidatePickup}".`);
      return res.status(200).json({
        success: false,
        warehouseVerified: true,
        error: errorMsg,
        pickupLocation: candidatePickup,
        raw: responseData
      });
    }

    const friendlyWarehouseMsg = `Pickup warehouse "${preferredPickup}" was not found in your Delhivery One account. Please check Settings -> Warehouses in Delhivery One for your exact case-sensitive warehouse name and update DELHIVERY_PICKUP_LOCATION (or enter it in Admin Dispatch).`;
    console.log(`[Delhivery] Warehouse lookup miss after trying [${attemptedLocations.join(', ')}].`);

    return res.status(200).json({
      success: false,
      warehouseMissing: matchedWarehouseMissing,
      attemptedLocations,
      pickupLocation: preferredPickup,
      error: matchedWarehouseMissing ? friendlyWarehouseMsg : lastErrorMsg,
      raw: lastResponseData
    });
  } catch (error: any) {
    console.log('[Delhivery] Shipment route fallback:', error?.message || 'Network unavailable');
    return res.status(200).json({
      success: false,
      error: error?.message || 'Unable to reach Delhivery shipment creation API right now.'
    });
  }
}
