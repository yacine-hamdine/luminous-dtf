import { Prisma } from '../generated/prisma/client.js';
import { transporter } from './mailer.js';

export const orderNotificationInclude = {
  items: {
    include: {
      garmentColorVariant: { include: { garment: true } },
      dtfRoll: true,
    },
  },
} satisfies Prisma.OrderInclude;

export type OrderWithRelations = Prisma.OrderGetPayload<{ include: typeof orderNotificationInclude }>;

function formatItemLines(order: OrderWithRelations): { text: string[]; html: string[] } {
  const text: string[] = [];
  const html: string[] = [];

  for (const item of order.items) {
    if (item.type === 'garment' && item.garmentColorVariant) {
      const { garment, colorName } = item.garmentColorVariant;
      text.push(`- ${garment.name} (${colorName}) — size ${item.size} × ${item.quantity} = ${item.unitPrice * item.quantity} DZD`);
      html.push(`<li>${garment.name} (${colorName}) — size ${item.size} × ${item.quantity} = ${item.unitPrice * item.quantity} DZD</li>`);
    } else if (item.type === 'dtf_roll' && item.dtfRoll) {
      text.push(`- ${item.dtfRoll.name} — ${item.meters} m = ${Math.round(item.meters! * item.unitPrice)} DZD`);
      html.push(`<li>${item.dtfRoll.name} — ${item.meters} m = ${Math.round(item.meters! * item.unitPrice)} DZD</li>`);
    }
  }

  return { text, html };
}

export async function sendOrderNotification(order: OrderWithRelations): Promise<void> {
  if (!process.env.SMTP_HOST || !process.env.ADMIN_NOTIFY_EMAIL) {
    return;
  }

  const subject = `New order #${order.id.slice(-6)}`;
  const { text, html } = formatItemLines(order);

  const textBody = [
    `New order #${order.id.slice(-6)}`,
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

  const htmlBody = `
    <h2>New order #${order.id.slice(-6)}</h2>
    <table>
      <tr><td><strong>Customer</strong></td><td>${order.customerName}</td></tr>
      <tr><td><strong>Phone</strong></td><td>${order.phone}</td></tr>
      <tr><td><strong>Wilaya</strong></td><td>${order.wilaya}</td></tr>
      <tr><td><strong>Commune</strong></td><td>${order.commune}</td></tr>
      <tr><td><strong>Address</strong></td><td>${order.address}</td></tr>
      ${order.notes ? `<tr><td><strong>Notes</strong></td><td>${order.notes}</td></tr>` : ''}
    </table>
    <ul>${html.join('')}</ul>
    <p><strong>Total: ${order.totalPrice} DZD</strong></p>
  `;

  await transporter.sendMail({
    from: process.env.SMTP_USER,
    to: process.env.ADMIN_NOTIFY_EMAIL,
    subject,
    text: textBody,
    html: htmlBody,
  });
}