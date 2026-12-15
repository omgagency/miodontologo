import "server-only";

/**
 * Envío de mensajes por WhatsApp Business Cloud API (Meta).
 * Si no hay credenciales configuradas, se registra en consola (modo desarrollo).
 * Las plantillas deben estar aprobadas en Meta (ver README).
 */
export function whatsappConfigured() {
  return Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
}

async function sendTemplate(to: string, template: string, params: string[], buttonParam?: string) {
  if (!whatsappConfigured()) {
    console.log(`[whatsapp:dev] a ${to} plantilla=${template} params=${JSON.stringify(params)}`);
    return { ok: true, dev: true };
  }
  const components: unknown[] = [
    { type: "body", parameters: params.map((text) => ({ type: "text", text })) },
  ];
  // Las plantillas de autenticación de Meta requieren el código también en el botón "copiar código"
  if (buttonParam) {
    components.push({
      type: "button",
      sub_type: "url",
      index: "0",
      parameters: [{ type: "text", text: buttonParam }],
    });
  }
  const res = await fetch(
    `https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: to.replace("+", ""),
        type: "template",
        template: {
          name: template,
          language: { code: process.env.WHATSAPP_TEMPLATE_LANG || "es" },
          components,
        },
      }),
    },
  );
  if (!res.ok) {
    const body = await res.text();
    console.error("[whatsapp] error", res.status, body);
    return { ok: false, dev: false };
  }
  return { ok: true, dev: false };
}

export function sendOtp(phone: string, code: string) {
  return sendTemplate(phone, process.env.WHATSAPP_OTP_TEMPLATE || "codigo_verificacion", [code], code);
}

export function sendReminder(phone: string, params: { patient: string; provider: string; when: string; address: string }) {
  return sendTemplate(phone, process.env.WHATSAPP_REMINDER_TEMPLATE || "recordatorio_cita", [
    params.patient,
    params.provider,
    params.when,
    params.address,
  ]);
}
