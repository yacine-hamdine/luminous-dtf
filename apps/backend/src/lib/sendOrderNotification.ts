import { Prisma } from '../generated/prisma/client.js';
import { getTransporter } from './mailer.js';

export const orderNotificationInclude = {
  items: {
    include: {
      garmentColorVariant: { include: { garment: true } },
      dtfRoll: true,
    },
  },
} satisfies Prisma.OrderInclude;

export type OrderWithRelations = Prisma.OrderGetPayload<{ include: typeof orderNotificationInclude }>;

/**
 * Customer-supplied fields (name, address, notes...) were interpolated straight
 * into the notification's HTML body, letting an order inject arbitrary markup
 * into the admin's inbox. Everything variable is escaped before templating.
 */
function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatItemLines(order: OrderWithRelations): { text: string[]; html: string[] } {
  const text: string[] = [];
  const html: string[] = [];

  for (const item of order.items) {
    if (item.type === 'garment' && item.garmentColorVariant) {
      const { garment, colorName } = item.garmentColorVariant;
      const line = `${garment.name} (${colorName}) — size ${item.size} × ${item.quantity} = ${item.unitPrice * item.quantity} DZD`;
      text.push(`- ${line}`);
      html.push(`<li>${escapeHtml(line)}</li>`);
    } else if (item.type === 'dtf_roll' && item.dtfRoll) {
      const meters = item.meters ?? 0;
      const line = `${item.dtfRoll.name} — ${meters} m = ${Math.round(meters * item.unitPrice)} DZD`;
      text.push(`- ${line}`);
      html.push(`<li>${escapeHtml(line)}</li>`);
    }
  }

  return { text, html };
}

export async function sendOrderNotification(order: OrderWithRelations): Promise<void> {
  const transporter = getTransporter();
  if (!transporter || !process.env.ADMIN_NOTIFY_EMAIL) {
    return;
  }

  const reference = order.id.slice(-6);
  const subject = `New order #${reference}`;
  const { text, html } = formatItemLines(order);

  const textBody = [
    `New order #${reference}`,
    '',
    `Customer: ${order.customerName}`,
    `Phone: ${order.phone}`,
    `Wilaya: ${order.wilaya}`,
    `Commune: ${order.commune}`,
    `Address: ${order.address}`,
    order.notes ? `Notes: ${order.notes}` : null,
    '',
    'Items:',
    ...text,
    '',
    `Total: ${order.totalPrice} DZD`,
  ]
    .filter((line) => line !== null)
    .join('\n');

  const row = (label: string, value: unknown): string =>
    `<tr><td><strong>${escapeHtml(label)}</strong></td><td>${escapeHtml(value)}</td></tr>`;

  const htmlBody = `
    <h2>New order #${escapeHtml(reference)}</h2>
    <table>
      ${row('Customer', order.customerName)}
      ${row('Phone', order.phone)}
      ${row('Wilaya', order.wilaya)}
      ${row('Commune', order.commune)}
      ${row('Address', order.address)}
      ${order.notes ? row('Notes', order.notes) : ''}
    </table>
    <ul>${html.join('')}</ul>
    <p><strong>Total: ${escapeHtml(order.totalPrice)} DZD</strong></p>
  `;

  await transporter.sendMail({
    from: process.env.SMTP_USER,
    to: process.env.ADMIN_NOTIFY_EMAIL,
    subject,
    text: textBody,
    html: htmlBody,
  });
}
