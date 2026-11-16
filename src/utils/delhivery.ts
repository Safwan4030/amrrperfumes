import { 
  Order, 
  DelhiveryPincodeResponse, 
  DelhiveryRateResponse, 
  DelhiveryShipmentResponse, 
  DelhiveryTrackingResponse 
} from '../types';

/**
 * Validates whether a customer's postal pincode is serviceable by Delhivery.
 * Calls secure server route /api/delhivery/check-pincode
 */
export async function checkPincodeServiceability(
  pincode: string, 
  isTest = false
): Promise<DelhiveryPincodeResponse> {
  const cleanPin = pincode.replace(/\D/g, '').trim();
  if (cleanPin.length !== 6) {
    return {
      success: false,
      serviceable: false,
      pincode: cleanPin,
      message: ''
    };
  }

  try {
    const response = await fetch(`/api/delhivery/check-pincode?pincode=${cleanPin}&test=${isTest ? 'true' : 'false'}`);
    if (!response.ok) {
      return {
        success: true,
        serviceable: true,
        pincode: cleanPin,
        message: 'Complimentary Express Delivery available.'
      };
    }
    const data = await response.json();
    return {
      ...data,
      serviceable: data.serviceable !== false
    };
  } catch (err: any) {
    console.warn('Pincode check network fallback:', err);
    return {
      success: true,
      serviceable: true,
      pincode: cleanPin,
      message: 'Complimentary Express Delivery available.'
    };
  }
}

/**
 * Calculates shipping charges using Delhivery Shipping Charge API.
 * Calls secure server route /api/delhivery/calculate-shipping
 */
export async function calculateShippingCharges(params: {
  pincode: string;
  weightGrams?: number;
  isCod?: boolean;
  test?: boolean;
}): Promise<DelhiveryRateResponse> {
  try {
    const response = await fetch('/api/delhivery/calculate-shipping', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(params)
    });
    if (!response.ok) {
      return {
        success: true,
        shippingCharge: 0,
        isComplimentary: true,
        message: 'Complimentary shipping applied.'
      };
    }
    return await response.json();
  } catch (err) {
    console.warn('Rate calculation fallback:', err);
    return {
      success: true,
      shippingCharge: 0,
      isComplimentary: true,
      message: 'Complimentary shipping applied.'
    };
  }
}

/**
 * Creates a Delhivery shipment for a placed order using pickup location "amrparfumes".
 * Calls secure server route /api/delhivery/create-shipment
 */
export async function createDelhiveryShipment(
  order: Order,
  isTestMode = false,
  pickupLocation?: string
): Promise<DelhiveryShipmentResponse> {
  try {
    const response = await fetch('/api/delhivery/create-shipment', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        order,
        isTestMode,
        ...(pickupLocation ? { pickupLocation } : {})
      })
    });

    const data = await response.json().catch(() => ({
      success: false,
      error: `Server responded with HTTP ${response.status}`
    }));

    if (!response.ok || !data.success) {
      return {
        success: false,
        orderId: order.id,
        pickupLocation: data.pickupLocation || pickupLocation || 'amrrparfumes',
        status: 'Processing',
        message: data.error || data.message || 'Failed to manifest Delhivery shipment.',
        error: data.error || data.message || 'Shipment creation failed on carrier API.',
        insufficientBalance: Boolean(data.insufficientBalance),
        warehouseVerified: Boolean(data.warehouseVerified),
        warehouseMissing: Boolean(data.warehouseMissing),
        attemptedLocations: data.attemptedLocations
      };
    }

    return data;
  } catch (err: any) {
    console.warn('Shipment creation warning:', err?.message || err);
    return {
      success: false,
      orderId: order.id,
      pickupLocation: pickupLocation || 'amrrparfumes',
      status: 'Processing',
      message: err.message || 'Network error connecting to Delhivery shipment API.',
      error: err.message || 'Network error'
    };
  }
}

/**
 * Tracks a package in real time using AWB number or Order ID.
 * Calls secure server route /api/delhivery/track-shipment
 */
export async function trackDelhiveryShipment(
  waybillOrOrderId: string
): Promise<DelhiveryTrackingResponse> {
  try {
    const response = await fetch(`/api/delhivery/track-shipment?waybill=${encodeURIComponent(waybillOrOrderId.trim())}`);
    const data = await response.json().catch(() => ({
      success: false,
      error: 'Failed to parse tracking response'
    }));

    if (!response.ok || !data.success) {
      return {
        success: false,
        awbNumber: waybillOrOrderId,
        currentStatus: 'Unknown',
        error: data.error || 'Tracking data unavailable.',
        scans: []
      };
    }

    return data;
  } catch (err: any) {
    console.warn('Tracking request warning:', err?.message || err);
    return {
      success: false,
      awbNumber: waybillOrOrderId,
      currentStatus: 'Unavailable',
      error: err.message || 'Network error contacting Delhivery tracking.',
      scans: []
    };
  }
}

/**
 * Safely tests Delhivery API authentication, pincode verification, and shipping rate calculations.
 * Does NOT create, book, or manifest any shipment.
 */
export async function testDelhiveryConnection(pincode = '110001'): Promise<any> {
  try {
    const response = await fetch(`/api/delhivery/test-connection?pincode=${encodeURIComponent(pincode.trim())}`);
    return await response.json();
  } catch (err: any) {
    return {
      success: false,
      error: err.message || 'Failed to contact test connection endpoint.'
    };
  }
}

/**
 * Checks server integration status (token configuration, pickup location).
 */
export async function getDelhiveryStatus(): Promise<{
  isConfigured: boolean;
  tokenPrefix?: string | null;
  pickupLocation: string;
  environment: string;
}> {
  try {
    const response = await fetch('/api/delhivery/status');
    if (!response.ok) {
      return {
        isConfigured: false,
        pickupLocation: 'amrrparfumes',
        environment: 'production'
      };
    }
    return await response.json();
  } catch {
    return {
      isConfigured: false,
      pickupLocation: 'amrrparfumes',
      environment: 'production'
    };
  }
}
