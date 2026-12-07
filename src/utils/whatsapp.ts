export interface WhatsAppMessageParams {
  shopName: string;
  whatsappNumber: string;
  orderNumber?: string;
  customerName: string;
  customerPhone?: string;
  customerAddress: string;
  itemsText: string;
  parcelType?: string;
  specialInstructions?: string;
}

export function cleanPhoneNumber(phone: string): string {
  // Remove non-digits
  let cleaned = phone.replace(/\D/g, '');
  // Default to India country code 91 if 10 digits provided
  if (cleaned.length === 10) {
    cleaned = '91' + cleaned;
  }
  return cleaned;
}

export function generateWhatsAppMessage(params: WhatsAppMessageParams): string {
  const {
    shopName,
    orderNumber,
    customerName,
    customerPhone,
    customerAddress,
    itemsText,
    parcelType,
    specialInstructions
  } = params;

  const orderRef = orderNumber ? ` [Ref: ${orderNumber}]` : '';

  let message = `*👋 Hello ${shopName}!*${orderRef}\n`;
  message += `I found your store on *PickIt App* and would like to place an order / check availability.\n\n`;
  
  message += `*📦 NEEDED ITEMS / REQUIREMENT:*\n`;
  message += `${itemsText.trim()}\n\n`;

  if (parcelType) {
    message += `*🏷️ Category / Parcel Type:* ${parcelType}\n`;
  }

  message += `*📍 MY DELIVERY LOCATION:*\n`;
  message += `${customerAddress.trim()}\n\n`;

  if (customerName) {
    message += `*👤 Customer Name:* ${customerName}\n`;
  }
  if (customerPhone) {
    message += `*📞 Contact:* ${customerPhone}\n`;
  }
  if (specialInstructions && specialInstructions.trim()) {
    message += `*📝 Note:* ${specialInstructions.trim()}\n`;
  }

  message += `\n_Please confirm availability, price, and when it can be packed for delivery partner pickup!_`;

  return message;
}

export function openWhatsAppChat(params: WhatsAppMessageParams): void {
  const cleanNumber = cleanPhoneNumber(params.whatsappNumber);
  const text = generateWhatsAppMessage(params);
  const encodedText = encodeURIComponent(text);

  // Universal WhatsApp deep link: works on Android, iOS, and Web browser
  const waUrl = `https://wa.me/${cleanNumber}?text=${encodedText}`;

  // Attempt to open in a new tab / WhatsApp app on mobile
  window.open(waUrl, '_blank', 'noopener,noreferrer');
}

