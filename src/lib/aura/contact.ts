/** Sales contact used by the site and the viewer (one place for the numbers). */
export const PHONE_E164 = "+381612030600";
export const PHONE_TEL = `tel:${PHONE_E164}`;
export const WHATSAPP_URL = "https://wa.me/381612030600";

/** WhatsApp link with a prefilled message. */
export function whatsappUrl(text?: string): string {
  return text ? `${WHATSAPP_URL}?text=${encodeURIComponent(text)}` : WHATSAPP_URL;
}
